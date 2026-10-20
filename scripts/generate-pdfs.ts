import {
  lstat,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { canonicalJson } from "../lib/cv/normalize.ts";
import { approvedCv, readBundle } from "../lib/cv/translation-files.ts";
import { validateBundle } from "../lib/cv/localize.ts";
import { printTemplateVersion } from "../lib/cv/print-template.ts";
import {
  makePdfManifest,
  pdfFilename,
  pdfInputHash,
  pdfLocales,
  type PdfEntry,
  type PdfInput,
} from "../lib/cv/pdf.ts";
import {
  acquirePdfLock,
  artifactDigest,
  checkArtifactBytes,
  ensurePdfDirectory,
  publishPdfs,
  readPdfManifest,
  safePdfPath,
} from "./lib/pdf-files.ts";
import { inspectPdf, pdfEvidence } from "./lib/pdf-inspection.ts";
import {
  launchPdfBrowser,
  preparePrintServer,
  renderPdf,
} from "./lib/pdf-browser.ts";

async function currentInputs(root: string) {
  const cv = await approvedCv(root);
  if (printTemplateVersion !== 4)
    throw new Error(
      "Review generator configuration before changing the approved print template",
    );
  return Promise.all(
    pdfLocales.map(async (locale) => {
      const bundle = validateBundle(cv, await readBundle(locale));
      if (bundle.locale !== locale)
        throw new Error("PDF bundle locale mismatch");
      const input: PdfInput = {
        sourceHash: cv.contentHash,
        locale,
        translationHash: bundle.translationHash,
        printTemplateVersion,
      };
      const evidence = pdfEvidence(bundle.content);
      const messages = JSON.parse(
        await readFile(resolve(root, `messages/${locale}.json`), "utf8"),
      );
      if (typeof messages.Portfolio?.present !== "string")
        throw new Error("Invalid print date label");
      // Independent evidence expectations, not an alternate renderer or layout.
      const date = new Intl.DateTimeFormat(locale, {
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      });
      const format = (month: string) =>
        date.format(new Date(`${month}-01T00:00:00Z`));
      evidence.expectedText.push(
        ...[bundle.content.meta.location, bundle.content.meta.email].filter(
          (value): value is string => !!value,
        ),
        ...bundle.content.meta.links.flatMap((link) => [link.label, link.url]),
        ...bundle.content.experiences.flatMap((job) => [
          format(job.start),
          job.end === "Present" ? messages.Portfolio.present : format(job.end),
          ...(job.location ? [job.location] : []),
        ]),
      );
      return { input, evidence };
    }),
  );
}

/** Guard preparation against source/build races without adding repository state to PDF identity. */
async function preparationSnapshot(root: string) {
  const files = [
    "content/cv.md",
    "content/sources.yaml",
    "package.json",
    "package-lock.json",
    "next.config.ts",
    ...pdfLocales.map((locale) => `content/generated/cv.${locale}.json`),
  ];
  async function walk(directory: string) {
    for (const entry of await readdir(resolve(root, directory), {
      withFileTypes: true,
    })) {
      const path = `${directory}/${entry.name}`;
      if (entry.isSymbolicLink())
        throw new Error("Symlinked render input prohibited");
      if (entry.isDirectory()) await walk(path);
      else files.push(path);
    }
  }
  for (const directory of [
    "app",
    "components",
    "styles",
    "i18n",
    "messages",
    "lib",
    "scripts",
  ])
    await walk(directory);
  return artifactDigest(
    Buffer.from(
      canonicalJson(
        await Promise.all(
          files
            .sort()
            .map(async (file) => [
              file,
              artifactDigest(await readFile(resolve(root, file))),
            ]),
        ),
      ),
    ),
  );
}

export async function generatePdfs(
  root = process.cwd(),
  options: { verifyRender?: boolean } = {},
) {
  if (resolve(root) !== process.cwd())
    throw new Error("PDF generation must run at the project root");
  const releaseLock = await acquirePdfLock(root);
  let stage: string | undefined;
  try {
    const inputs = await currentInputs(root);
    const snapshot = await preparationSnapshot(root);
    const previous = await readPdfManifest(root);
    const entries: PdfEntry[] = [];
    const pending: typeof inputs = [];
    for (const item of inputs) {
      const entry = previous?.locales[item.input.locale];
      if (
        entry?.filename === pdfFilename(item.input) &&
        entry.inputHash !== pdfInputHash(item.input)
      )
        throw new Error("PDF filename prefix collision");
      if (entry?.inputHash === pdfInputHash(item.input)) {
        try {
          const path = await checkArtifactBytes(root, entry);
          const checked = await inspectPdf(root, path, item.evidence);
          if (checked.pageCount !== entry.pageCount)
            throw new Error("PDF page count mismatch");
          entries.push(entry);
          if (options.verifyRender) pending.push(item);
          console.log(
            `${item.input.locale}: reused ${entry.filename} (${entry.pageCount} pages, ${entry.byteLength} bytes)`,
          );
          continue;
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
          // Missing output can be regenerated. Corrupt existing files fail closed.
        }
      }
      pending.push(item);
    }
    const assertUnchanged = async () => {
      if (
        (await preparationSnapshot(root)) !== snapshot ||
        canonicalJson(await currentInputs(root)) !== canonicalJson(inputs)
      )
        throw new Error("Approved print inputs changed during preparation");
    };
    if (options.verifyRender && entries.length !== 3)
      throw new Error(
        "PDF render verification requires three valid current artifacts",
      );
    if (!pending.length) {
      await assertUnchanged();
      console.log("PDF manifest current; all three artifacts reused");
      return makePdfManifest(entries);
    }
    await ensurePdfDirectory(root, ".cache");
    stage = await mkdtemp(resolve(root, ".cache/pdf-stage-"));
    const staged = new Map<string, string>();
    const server = await preparePrintServer(root);
    try {
      const {
        browser,
        renderer,
        close,
        process: browserProcess,
      } = await launchPdfBrowser(root);
      console.log(
        `Owned PDF browser PID: ${browserProcess.pid}; print server PID: ${server.process.pid}`,
      );
      try {
        for (const item of pending) {
          const filename = pdfFilename(item.input);
          const bytes = await renderPdf(
            browser,
            server.origin,
            item.input,
            item.evidence,
          );
          const path = resolve(stage, filename);
          await writeFile(path, bytes, { flag: "wx", mode: 0o600 });
          const checked = await inspectPdf(root, path, item.evidence);
          const entry: PdfEntry = {
            ...item.input,
            inputHash: pdfInputHash(item.input),
            filename,
            url: `/cv/${filename}`,
            artifactSha256: artifactDigest(bytes),
            byteLength: bytes.length,
            pageCount: checked.pageCount,
            renderer,
          };
          if (!options.verifyRender) entries.push(entry);
          staged.set(filename, path);
          console.log(
            `${item.input.locale}: staged ${filename} (${checked.pageCount} pages, ${bytes.length} bytes); fonts: ${checked.fontNames.join(", ")}; SHA-256: ${entry.artifactSha256}`,
          );
          if (checked.pageCount !== 3)
            console.warn(
              `${item.input.locale}: pagination differs from the three-page M1-01 baseline; owner review required`,
            );
        }
      } finally {
        await close();
      }
    } finally {
      await server.close();
    }
    await assertUnchanged();
    const manifest = makePdfManifest(entries);
    if (options.verifyRender) {
      console.log(
        "Verified fresh three-locale rendering; published manifest and artifacts unchanged",
      );
      return manifest;
    }
    const warnings = await publishPdfs(root, manifest, staged, assertUnchanged);
    for (const warning of warnings) console.warn(warning);
    console.log("Published complete three-locale PDF manifest");
    return manifest;
  } finally {
    try {
      if (stage) {
        const path = await safePdfPath(root, stage);
        if (!(await lstat(path)).isDirectory())
          throw new Error("Unsafe PDF staging cleanup");
        await rm(path, { recursive: true });
      }
    } finally {
      await releaseLock();
    }
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  try {
    const args = process.argv.slice(2);
    if (args.length && !(args.length === 1 && args[0] === "--verify-render"))
      throw new Error("Usage: npm run pdf:generate [--verify-render]");
    await generatePdfs(process.cwd(), {
      verifyRender: args[0] === "--verify-render",
    });
  } catch (error) {
    if (
      error instanceof Error &&
      /^(PDF|Print|Owned|Local|Unsupported|Approved|Expected|Unapproved|Finalized|Missing|Corrupt|Staged|Symlinked|Invalid|Unsafe|Unable)/.test(
        error.message,
      )
    )
      console.error(error.message);
    console.error(
      "PDF generation failed; inspect the manifest and diagnostics before retrying. A post-commit cleanup failure does not roll back publication.",
    );
    process.exitCode = 1;
  }
}
