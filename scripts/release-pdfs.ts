import { lstat, readFile, readdir, writeFile } from "node:fs/promises";
import { pdfInputHash, parsePdfManifest } from "../lib/cv/pdf.ts";
import {
  manifestPath,
  readPdfArtifact,
  safePdfPath,
} from "../lib/cv/pdf-files.ts";
import { ensurePdfDirectory } from "./lib/pdf-files.ts";
import { inspectPdf } from "./lib/pdf-inspection.ts";
import { currentPdfInputs } from "./lib/pdf-inputs.ts";

async function installPdfs(root: string) {
  const bundle = "release/pdfs";
  const path = await safePdfPath(root, `${bundle}/pdf-manifest.json`);
  let raw: Buffer;
  try {
    raw = await readFile(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      console.log("render");
      return;
    }
    throw error;
  }
  if (!(await lstat(path)).isFile()) throw new Error("Invalid PDF handoff.");
  const manifest = parsePdfManifest(JSON.parse(raw.toString("utf8")));
  const allowed = new Set([
    "pdf-manifest.json",
    ...Object.values(manifest.locales).map(({ filename }) => filename),
  ]);
  if ((await readdir(`${root}/${bundle}`)).some((name) => !allowed.has(name)))
    throw new Error("Unexpected PDF handoff members.");

  const inputs = await currentPdfInputs(root);
  const copies = [];
  for (const { input, evidence } of inputs) {
    const entry = manifest.locales[input.locale];
    if (entry.inputHash !== pdfInputHash(input)) continue;
    try {
      const file = await readPdfArtifact(root, bundle, entry);
      if (
        (await inspectPdf(root, file.path, evidence)).pageCount !==
        entry.pageCount
      )
        throw new Error("Retained PDF pagination mismatch.");
      copies.push({ entry, bytes: file.bytes });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }

  await ensurePdfDirectory(root, "public/cv");
  for (const { entry, bytes } of copies)
    await writeFile(
      await safePdfPath(root, `public/cv/${entry.filename}`),
      bytes,
      { flag: "wx" },
    );
  await writeFile(await safePdfPath(root, manifestPath), raw, { flag: "wx" });
  console.log(copies.length === 3 ? "reuse" : "render");
}

try {
  if (process.argv.length !== 2) throw new Error("Unexpected arguments.");
  await installPdfs(process.cwd());
} catch {
  console.error("Release PDF handoff failed validation.");
  process.exitCode = 1;
}
