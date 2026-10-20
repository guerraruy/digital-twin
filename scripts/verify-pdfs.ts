import { lstat, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { canonicalJson } from "../lib/cv/normalize.ts";
import {
  pdfInputHash,
  pdfLocales,
  type PdfEntry,
  type PdfLocale,
} from "../lib/cv/pdf.ts";
import { currentPdfInputs } from "./lib/pdf-inputs.ts";
import { inspectPdf } from "./lib/pdf-inspection.ts";
import {
  artifactDigest,
  checkArtifactBytes,
  manifestPath,
  readPdfManifest,
  safePdfPath,
} from "./lib/pdf-files.ts";

class PdfVerificationError extends Error {}

/** Only categories selected by this module reach diagnostics, never caught messages. */
async function check<T>(
  category: string,
  work: () => Promise<T>,
  locale?: PdfLocale,
): Promise<T> {
  try {
    return await work();
  } catch {
    throw new PdfVerificationError(
      `PDF verification failed${locale ? ` [${locale}]` : ""}: ${category}`,
    );
  }
}

/** Bytes plus file identity/times detect edits, replacements and ordinary edit/restore races.
 * This is an optimistic consistency check, not a hostile-filesystem transaction.
 */
async function fileIdentity(root: string, relative: string) {
  const path = await safePdfPath(root, relative);
  const before = await lstat(path, { bigint: true });
  if (!before.isFile()) throw new Error("Expected regular verification input");
  const digest = artifactDigest(await readFile(path));
  const after = await lstat(path, { bigint: true });
  const identity = (stat: typeof before) =>
    [stat.dev, stat.ino, stat.size, stat.mtimeNs, stat.ctimeNs].map(String);
  if (canonicalJson(identity(before)) !== canonicalJson(identity(after)))
    throw new Error("Verification input changed while reading");
  return { digest, identity: identity(after) };
}

export async function inputSnapshot(root: string) {
  const files = [
    "content/cv.md",
    "content/sources.yaml",
    ...pdfLocales.map((locale) => `content/generated/cv.${locale}.json`),
    ...pdfLocales.map((locale) => `messages/${locale}.json`),
    "lib/cv/print-template.ts",
    "lib/cv/pdf.ts",
    "lib/cv/pdf-current.ts",
    "contracts/pdf-manifest.schema.json",
    "scripts/lib/pdf-inputs.ts",
    "scripts/lib/pdf-inspection.ts",
    "scripts/inspect-pdf.py",
  ];
  return canonicalJson(
    await Promise.all(
      files.map(async (path) => [path, await fileIdentity(root, path)]),
    ),
  );
}

/** Offline, read-only verification. No generator, browser, server, lock or repair path. */
export async function verifyPdfs(root = process.cwd()) {
  if (resolve(root) !== process.cwd())
    throw new PdfVerificationError(
      "PDF verification failed: use the project root",
    );
  const manifestBefore = await check(
    "manifest missing, unsafe or unreadable",
    () => fileIdentity(root, manifestPath),
  );
  const manifest = await check("invalid manifest schema or identity", () =>
    readPdfManifest(root),
  );
  if (!manifest)
    throw new PdfVerificationError("PDF verification failed: manifest missing");
  const before = await check("approved input snapshot unavailable", () =>
    inputSnapshot(root),
  );
  const inputs = await check(
    "invalid or unapproved current CV or translations",
    () => currentPdfInputs(root),
  );
  const artifacts: {
    entry: PdfEntry;
    identity: Awaited<ReturnType<typeof fileIdentity>>;
  }[] = [];
  for (const { input, evidence } of inputs) {
    const entry = manifest.locales[input.locale];
    for (const [matches, category] of [
      [entry.sourceHash === input.sourceHash, "canonical source mismatch"],
      [entry.translationHash === input.translationHash, "translation mismatch"],
      [
        entry.printTemplateVersion === input.printTemplateVersion,
        "print template mismatch",
      ],
      [entry.inputHash === pdfInputHash(input), "input fingerprint mismatch"],
    ] as const)
      if (!matches)
        throw new PdfVerificationError(
          `PDF verification failed [${input.locale}]: ${category}`,
        );
    const path = await check(
      "missing, unsafe or corrupt artifact (size or SHA-256)",
      () => checkArtifactBytes(root, entry),
      input.locale,
    );
    const identity = await check(
      "artifact changed or unreadable",
      () => fileIdentity(root, `public/cv/${entry.filename}`),
      input.locale,
    );
    if (identity.digest !== entry.artifactSha256)
      throw new PdfVerificationError(
        `PDF verification failed [${input.locale}]: artifact changed`,
      );
    const inspected = await check(
      "PDF inspection failed or unavailable (structure, A4, localized content or contacts)",
      () => inspectPdf(root, path, evidence),
      input.locale,
    );
    if (inspected.pageCount !== entry.pageCount)
      throw new PdfVerificationError(
        `PDF verification failed [${input.locale}]: page count mismatch`,
      );
    artifacts.push({ entry, identity });
  }
  await check(
    "inputs, manifest or artifacts changed during verification",
    async () => {
      if (
        before !== (await inputSnapshot(root)) ||
        canonicalJson(manifestBefore) !==
          canonicalJson(await fileIdentity(root, manifestPath))
      )
        throw new Error("Verification inputs changed");
      // Revalidate publication/review status as well as the raw relevant inputs.
      if (canonicalJson(inputs) !== canonicalJson(await currentPdfInputs(root)))
        throw new Error("Approved inputs changed");
      for (const { entry, identity } of artifacts) {
        await checkArtifactBytes(root, entry);
        if (
          canonicalJson(identity) !==
          canonicalJson(await fileIdentity(root, `public/cv/${entry.filename}`))
        )
          throw new Error("Artifact changed");
      }
    },
  );
  return manifest;
}

export async function runPdfVerification(
  args: string[],
  output = {
    log: (message: string) => console.log(message),
    error: (message: string) => console.error(message),
  },
): Promise<number> {
  try {
    if (args.length)
      throw new PdfVerificationError("Usage: npm run pdf:verify");
    const manifest = await verifyPdfs();
    for (const locale of pdfLocales) {
      const entry = manifest.locales[locale];
      output.log(
        `${locale}: verified ${entry.filename} (${entry.pageCount} pages, ${entry.byteLength} bytes)`,
      );
    }
    output.log("PDF verification passed: all three current approved artifacts");
    return 0;
  } catch (error) {
    output.error(
      error instanceof PdfVerificationError
        ? error.message
        : "PDF verification failed: unable to complete checks",
    );
    return 1;
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
)
  process.exitCode = await runPdfVerification(process.argv.slice(2));
