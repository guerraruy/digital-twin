import { lstat, readFile } from "node:fs/promises";
import { resolve, relative, sep } from "node:path";
import { createHash } from "node:crypto";
import {
  ownedPdfName,
  parsePdfManifest,
  type PdfEntry,
  type PdfManifest,
} from "./pdf.ts";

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
  return (await readPdfArtifact(root, "public/cv", entry)).path;
}

export async function readPdfArtifact(
  root: string,
  directory: string,
  entry: PdfEntry,
) {
  if (!ownedPdfName.test(entry.filename))
    throw new Error("Unsafe PDF filename");
  const path = await safePdfPath(root, `${directory}/${entry.filename}`);
  const info = await lstat(path);
  if (
    !info.isFile() ||
    info.size !== entry.byteLength ||
    info.size > 20 * 1024 * 1024
  )
    throw new Error("Missing or invalid PDF artifact size");
  const bytes = await readFile(path);
  if (
    bytes.length !== entry.byteLength ||
    artifactDigest(bytes) !== entry.artifactSha256
  )
    throw new Error("Corrupt PDF artifact");
  return { path, bytes };
}
