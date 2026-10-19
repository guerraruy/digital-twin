import { approvedCv, readAllBundles } from "../lib/cv/translation-files.ts";
import {
  validateBundle,
  TranslationValidationError,
} from "../lib/cv/localize.ts";

try {
  const args = process.argv.slice(2);
  if (args.length && !(args.length === 1 && args[0] === "--draft"))
    throw new Error("Invalid arguments");
  const draft = args[0] === "--draft";
  const cv = await approvedCv();
  for (const { locale, input } of await readAllBundles()) {
    try {
      const bundle = validateBundle(cv, input, !draft);
      if (bundle.locale !== locale)
        throw new TranslationValidationError(
          "Bundle locale does not match filename",
        );
      console.log(
        `${locale}: ${draft ? "draft structure valid; not a release approval" : "release validation passed"}`,
      );
    } catch (error) {
      console.error(
        `${locale}: ${error instanceof TranslationValidationError ? error.message : "Translation validation failed"}`,
      );
      process.exitCode = 1;
    }
  }
} catch {
  console.error(
    "Translation validation failed: check approved canonical source and bundle files",
  );
  process.exitCode = 1;
}
