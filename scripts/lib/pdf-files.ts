import {
  lstat,
  mkdir,
  open,
  readFile,
  readdir,
  rename,
  unlink,
} from "node:fs/promises";
import { randomUUID } from "node:crypto";
import {
  ownedPdfName,
  parsePdfManifest,
  type PdfManifest,
} from "../../lib/cv/pdf.ts";

export {
  manifestPath,
  safePdfPath,
  artifactDigest,
  readPdfManifest,
  checkArtifactBytes,
} from "../../lib/cv/pdf-files.ts";
import {
  manifestPath,
  safePdfPath,
  artifactDigest,
  checkArtifactBytes,
} from "../../lib/cv/pdf-files.ts";

export async function ensurePdfDirectory(root: string, path: string) {
  const absolute = await safePdfPath(root, path);
  await mkdir(absolute, { recursive: true });
  await safePdfPath(root, path);
  if (!(await lstat(absolute)).isDirectory())
    throw new Error("Expected PDF directory");
  return absolute;
}

export async function acquirePdfLock(root: string) {
  await ensurePdfDirectory(root, ".cache");
  const path = await safePdfPath(root, ".cache/pdf-generation.lock");
  const handle = await open(path, "wx", 0o600);
  await handle.writeFile(`${process.pid}\n`);
  return async () => {
    await handle.close();
    await unlink(path);
  };
}

/** Manifest replacement is the commit point, not a filesystem-wide transaction.
 * The exclusive generation lock must be held; final files are never overwritten.
 */
export async function publishPdfs(
  root: string,
  manifest: PdfManifest,
  staged: ReadonlyMap<string, string>,
  beforeCommit: () => Promise<void> = async () => {},
) {
  const valid = parsePdfManifest(manifest);
  await ensurePdfDirectory(root, "public/cv");
  await ensurePdfDirectory(root, "content/generated");
  const destination = await safePdfPath(root, manifestPath);
  const temporary = await safePdfPath(
    root,
    `${manifestPath}.${randomUUID()}.tmp`,
  );
  const created: string[] = [];
  let committed = false;
  try {
    for (const entry of Object.values(valid.locales)) {
      const source = staged.get(entry.filename);
      const target = await safePdfPath(root, `public/cv/${entry.filename}`);
      if (source) {
        const bytes = await readFile(source);
        if (
          bytes.length !== entry.byteLength ||
          artifactDigest(bytes) !== entry.artifactSha256
        )
          throw new Error("Staged PDF integrity mismatch");
        const output = await open(target, "wx", 0o600);
        created.push(target);
        try {
          await output.writeFile(bytes);
          await output.sync();
        } finally {
          await output.close();
        }
      }
      await checkArtifactBytes(root, entry);
    }
    const handle = await open(temporary, "wx", 0o600);
    try {
      await handle.writeFile(JSON.stringify(valid, null, 2) + "\n");
      await handle.sync();
    } finally {
      await handle.close();
    }
    await beforeCommit();
    await safePdfPath(root, manifestPath);
    await rename(temporary, destination);
    committed = true;
  } finally {
    if (!committed) for (const path of created) await unlink(path);
    try {
      await unlink(temporary);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  // Post-commit cleanup cannot invalidate the new manifest. Report leftovers honestly.
  const active = new Set(
    Object.values(valid.locales).map((entry) => entry.filename),
  );
  const warnings: string[] = [];
  for (const file of await readdir(await safePdfPath(root, "public/cv"), {
    withFileTypes: true,
  })) {
    if (!ownedPdfName.test(file.name) || active.has(file.name)) continue;
    if (!file.isFile() || file.isSymbolicLink()) {
      warnings.push("Skipped nonregular owned PDF name");
      continue;
    }
    try {
      await unlink(await safePdfPath(root, `public/cv/${file.name}`));
    } catch {
      warnings.push("Unable to clean obsolete generated PDF");
    }
  }
  return warnings;
}
