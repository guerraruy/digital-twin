import { pdfLocaleSchema, type PdfLocale } from "./pdf.ts";
import { assertCurrentPdfManifest } from "./pdf-current.ts";
import { checkArtifactBytes, readPdfManifest } from "./pdf-files.ts";

/** Server/build-only reader; production readiness additionally requires offline inspection. */
export async function currentDownloadManifest(root = process.cwd()) {
  const manifest = await readPdfManifest(root);
  if (!manifest) throw new Error("Current PDF manifest required");
  await assertCurrentPdfManifest(root, manifest);
  await Promise.all(
    Object.values(manifest.locales).map((entry) =>
      checkArtifactBytes(root, entry),
    ),
  );
  return manifest;
}

export async function getPdfDownload(locale: PdfLocale) {
  pdfLocaleSchema.parse(locale);
  if (process.env.DIGITAL_TWIN_BUILD_MODE === "pdf-preparation")
    return undefined;
  try {
    const entry = (await currentDownloadManifest()).locales[locale];
    return { url: entry.url, filename: entry.filename };
  } catch {
    if (process.env.NODE_ENV === "production")
      throw new Error("Current approved PDF downloads unavailable");
    return undefined;
  }
}

export const pdfCacheControl = "public, max-age=31536000, immutable";
export function pdfHeaders(
  manifest: Awaited<ReturnType<typeof currentDownloadManifest>>,
) {
  return Object.values(manifest.locales).map((entry) => ({
    source: entry.url,
    headers: [{ key: "Cache-Control", value: pdfCacheControl }],
  }));
}
