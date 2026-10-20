import {
  lstat,
  mkdir,
  open,
  readFile,
  readdir,
  rename,
  unlink,
} from "node:fs/promises";
import { resolve, relative, sep } from "node:path";
import { createHash, randomUUID } from "node:crypto";
import {
  ownedPdfName,
  parsePdfManifest,
  type PdfEntry,
  type PdfManifest,
} from "../../lib/cv/pdf.ts";

export const manifestPath = "content/generated/pdf-manifest.json";

/** Only internally constructed paths reach this function. Reject every symlink boundary. */
export async function safePdfPath(root: string, path: string): Promise<string> {
  const base = resolve(root);
  const absolute = resolve(base, path);
  const rel = relative(base, absolute);
  if (!rel || rel.startsWith(`..${sep}`) || rel === ".." || rel.startsWith(sep))
    throw new Error("Unsafe PDF artifact path");
  let current = base;
  for (const part of rel.split(sep)) {
    current = resolve(current, part);
    try {
      if ((await lstat(current)).isSymbolicLink())
        throw new Error("Symlinked PDF path prohibited");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  return absolute;
}

export async function ensurePdfDirectory(root: string, path: string) {
  const absolute = await safePdfPath(root, path);
  await mkdir(absolute, { recursive: true });
  await safePdfPath(root, path);
  if (!(await lstat(absolute)).isDirectory())
    throw new Error("Expected PDF directory");
  return absolute;
}

export function artifactDigest(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export async function readPdfManifest(
  root: string,
): Promise<PdfManifest | undefined> {
  const path = await safePdfPath(root, manifestPath);
  try {
    if (!(await lstat(path)).isFile())
      throw new Error("Expected regular PDF manifest");
    return parsePdfManifest(JSON.parse(await readFile(path, "utf8")));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw new Error("Invalid PDF manifest; preserve it for operator review");
  }
}

export async function checkArtifactBytes(
  root: string,
  entry: PdfEntry,
): Promise<string> {
  if (!ownedPdfName.test(entry.filename))
    throw new Error("Unsafe PDF filename");
  const path = await safePdfPath(root, `public/cv/${entry.filename}`);
  const info = await lstat(path);
  if (
    !info.isFile() ||
    info.size !== entry.byteLength ||
    info.size > 20 * 1024 * 1024
  )
    throw new Error("Missing or invalid PDF artifact size");
  const bytes = await readFile(path);
  if (artifactDigest(bytes) !== entry.artifactSha256)
    throw new Error("Corrupt PDF artifact");
  return path;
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
