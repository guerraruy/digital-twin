import { lstat, readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { z } from "zod";
import { canonicalJson } from "../../lib/cv/normalize.ts";
import { pdfLocales, type PdfManifest } from "../../lib/cv/pdf.ts";
import { profilePhotoPath } from "../../lib/cv/profile-photo.ts";
import {
  currentDownloadManifest,
  pdfHeaders,
} from "../../lib/cv/pdf-download.ts";
import {
  artifactDigest,
  manifestPath,
  safePdfPath,
} from "../../lib/cv/pdf-files.ts";
import { inputSnapshot } from "../verify-pdfs.ts";

export const deliveryRecordSchema = z.strictObject({
  schemaVersion: z.literal(1),
  mode: z.literal("final"),
  state: z.string().regex(/^[a-f0-9]{64}$/),
  buildId: z.string().min(1).max(200),
});

/** Relevant preparation inputs, current manifest and artifacts; never a new PDF fingerprint. */
export async function deliveryState(root: string) {
  const files = [
    "package.json",
    "package-lock.json",
    "next.config.ts",
    manifestPath,
    profilePhotoPath,
  ];
  async function walk(directory: string) {
    for (const entry of await readdir(resolve(root, directory), {
      withFileTypes: true,
    })) {
      const path = `${directory}/${entry.name}`;
      if (entry.isSymbolicLink()) throw new Error("Symlinked build input");
      if (entry.isDirectory()) await walk(path);
      else files.push(path);
    }
  }
  for (const directory of [
    "app",
    "components",
    "styles",
    "i18n",
    "lib",
    "scripts",
  ])
    await walk(directory);
  const manifest = await currentDownloadManifest(root);
  for (const entry of Object.values(manifest.locales))
    files.push(`public/cv/${entry.filename}`);
  return artifactDigest(
    Buffer.from(
      canonicalJson({
        inputs: await inputSnapshot(root),
        files: await Promise.all(
          files
            .sort()
            .map(async (path) => [
              path,
              artifactDigest(await readFile(await safePdfPath(root, path))),
            ]),
        ),
      }),
    ),
  );
}

export function assertDownloadHtml(
  html: string,
  entry: PdfManifest["locales"]["en-US"],
  label: string,
) {
  const anchors = html.match(/<a\b[^>]*>[\s\S]*?<\/a>/g) ?? [];
  const downloads = anchors.filter((tag) => /\sdownload(?:=|\s|>)/.test(tag));
  const pdfLinks = anchors.filter((tag) =>
    /href="[^"]*\.pdf(?:[?#][^"]*)?"/.test(tag),
  );
  if (
    downloads.length !== 1 ||
    pdfLinks.length !== 1 ||
    downloads[0] !== pdfLinks[0]
  )
    throw new Error("Public page must contain exactly one PDF download");
  const link = downloads[0];
  if (
    !link.includes(`href="${entry.url}"`) ||
    !link.includes(`download="${entry.filename}"`) ||
    !link.includes('type="application/pdf"') ||
    !link.endsWith(`>${label}</a>`)
  )
    throw new Error("Public page download does not match current manifest");
}

export async function verifyDeliveryOutput(
  root: string,
  manifest: PdfManifest,
  directory = ".next",
) {
  if (directory !== ".next")
    throw new Error("Preparation output cannot be published or started");
  for (const locale of pdfLocales) {
    const messages = JSON.parse(
      await readFile(resolve(root, `messages/${locale}.json`), "utf8"),
    );
    for (const suffix of ["", "/cv"]) {
      assertDownloadHtml(
        await readFile(
          await safePdfPath(root, `.next/server/app/${locale}${suffix}.html`),
          "utf8",
        ),
        manifest.locales[locale],
        messages.Portfolio.downloadPdf,
      );
    }
    const printHtml = await readFile(
      await safePdfPath(root, `.next/server/app/${locale}/cv/print.html`),
      "utf8",
    );
    if (/\sdownload(?:=|\s|>)/.test(printHtml))
      throw new Error("Unexpected print download");
  }
  const routes = JSON.parse(
    await readFile(
      await safePdfPath(root, ".next/routes-manifest.json"),
      "utf8",
    ),
  );
  const immutable = routes.headers.filter(
    (rule: { headers: { key: string; value: string }[] }) =>
      rule.headers.some(
        (header) =>
          header.key.toLowerCase() === "cache-control" &&
          header.value.includes("immutable"),
      ),
  );
  if (
    canonicalJson(
      immutable.map((rule: { source: string; headers: unknown }) => ({
        source: rule.source,
        headers: rule.headers,
      })),
    ) !== canonicalJson(pdfHeaders(manifest))
  )
    throw new Error("Final PDF cache rules do not match manifest");
}

export async function verifyFinalBuild(root = process.cwd()) {
  const validationOnly = await safePdfPath(root, ".next/validation-only");
  if (
    await lstat(validationOnly).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== "ENOENT") throw error;
    })
  )
    throw new Error("Validation-only output is not publishable");
  const path = await safePdfPath(root, ".next/pdf-delivery.json");
  if (!(await lstat(path)).isFile())
    throw new Error("Final build completion record required");
  const record = deliveryRecordSchema.parse(
    JSON.parse(await readFile(path, "utf8")),
  );
  const state = await deliveryState(root);
  if (
    record.state !== state ||
    record.buildId !==
      (await readFile(await safePdfPath(root, ".next/BUILD_ID"), "utf8")).trim()
  )
    throw new Error("Final build is stale or incomplete");
  await verifyDeliveryOutput(root, await currentDownloadManifest(root));
  if (state !== (await deliveryState(root)))
    throw new Error("Final delivery inputs changed during verification");
}
