import { approvedCv, readBundle } from "./translation-files.ts";
import { validateBundle } from "./localize.ts";
import { printTemplateVersion } from "./print-template.ts";
import { pdfInputHash, pdfLocales, type PdfManifest } from "./pdf.ts";

/** Shared publication/review gate. No inspector or browser is imported by pages. */
export async function currentPdfBundles(root: string) {
  const cv = await approvedCv(root);
  if (printTemplateVersion !== 5)
    throw new Error(
      "Review generator configuration before changing the approved print template",
    );
  return Promise.all(
    pdfLocales.map(async (locale) => {
      const bundle = validateBundle(cv, await readBundle(locale));
      if (bundle.locale !== locale)
        throw new Error("PDF bundle locale mismatch");
      return {
        input: {
          sourceHash: cv.contentHash,
          locale,
          translationHash: bundle.translationHash,
          printTemplateVersion,
        },
        content: bundle.content,
      };
    }),
  );
}

export async function assertCurrentPdfManifest(
  root: string,
  manifest: PdfManifest,
) {
  for (const { input } of await currentPdfBundles(root))
    if (manifest.locales[input.locale].inputHash !== pdfInputHash(input))
      throw new Error("PDF manifest does not match current approved inputs");
}
