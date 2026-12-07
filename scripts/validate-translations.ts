import { approvedCv, readAllBundles } from "../lib/cv/translation-files.ts";
import { pdfInputHash } from "../lib/cv/pdf.ts";
import { cvPrintTemplateVersion } from "../lib/cv/print-template.ts";
import {
  validateBundle,
  TranslationValidationError,
} from "../lib/cv/localize.ts";

try {
  const args = process.argv.slice(2);
  if (
    args.length &&
    !(args.length === 1 && ["--draft", "--release-inputs"].includes(args[0]))
  )
    throw new Error("Invalid arguments");
  const draft = args[0] === "--draft";
  const releaseInputs = args[0] === "--release-inputs";
  const cv = await approvedCv();
  const printTemplateVersion = cvPrintTemplateVersion(cv);
  const identities = [];
  for (const { locale, input } of await readAllBundles()) {
    try {
      const bundle = validateBundle(cv, input, !draft);
      if (bundle.locale !== locale)
        throw new TranslationValidationError(
          "Bundle locale does not match filename",
        );
      if (releaseInputs) {
        const { sourceHash, translationHash } = bundle;
        identities.push({
          locale,
          translationHash,
          pdfFingerprint: pdfInputHash({
            sourceHash,
            locale,
            translationHash,
            printTemplateVersion,
          }),
        });
      } else {
        console.log(
          `${locale}: ${draft ? "draft structure valid; not a release approval" : "release validation passed"}`,
        );
      }
    } catch (error) {
      console.error(
        `${locale}: ${error instanceof TranslationValidationError ? error.message : "Translation validation failed"}`,
      );
      process.exitCode = 1;
    }
  }
  if (releaseInputs && !process.exitCode)
    console.log(JSON.stringify({ printTemplateVersion, locales: identities }));
} catch {
  console.error(
    "Translation validation failed: check approved canonical source and bundle files",
  );
  process.exitCode = 1;
}
