import { createHash } from "node:crypto";
import { lstat, readFile, realpath } from "node:fs/promises";
import { join } from "node:path";
import { stableIdSchema } from "../cv/schema.ts";
import { projectMediaFile } from "./schema.ts";

export function mediaPath(slug: string, filename: string) {
  return `content/projects/${stableIdSchema.parse(slug)}/${projectMediaFile.parse(filename)}`;
}

export async function readProjectMedia(
  root: string,
  slug: string,
  media: { file: string; sha256: string },
) {
  const path = mediaPath(slug, media.file);
  let file = await realpath(root);
  for (const segment of path.split("/")) {
    file = join(file, segment);
    if ((await lstat(file)).isSymbolicLink())
      throw new Error("Symlinked project media is not allowed.");
  }
  const stat = await lstat(file);
  if (!stat.isFile() || stat.size > 8 * 1024 * 1024)
    throw new Error("Expected a regular project image up to 8 MiB.");
  const bytes = await readFile(file);
  const type = media.file.endsWith(".png")
    ? "png"
    : media.file.endsWith(".jpg")
      ? "jpeg"
      : "webp";
  const valid =
    type === "png"
      ? bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a"
      : type === "jpeg"
        ? bytes.subarray(0, 3).toString("hex") === "ffd8ff"
        : bytes.toString("ascii", 0, 4) === "RIFF" &&
          bytes.toString("ascii", 8, 12) === "WEBP";
  if (
    !valid ||
    createHash("sha256").update(bytes).digest("hex") !== media.sha256
  )
    throw new Error("Project image differs from the reviewed image.");
  return { bytes, contentType: `image/${type}` };
}
