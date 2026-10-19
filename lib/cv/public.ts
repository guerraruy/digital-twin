import { cache } from "react";
import { isLocale, type Locale } from "../../i18n/routing";
import { validateBundle, TranslationValidationError } from "./localize";
import { approvedCv, readBundle } from "./translation-files";

/** Server-only call sites: publication and exact editorial revision checks precede rendering. */
export const getPublicCv = cache(async (locale: Locale) => {
  if (!isLocale(locale))
    throw new TranslationValidationError("Unsupported CV locale");
  const [source, input] = await Promise.all([approvedCv(), readBundle(locale)]);
  const bundle = validateBundle(source, input);
  if (bundle.locale !== locale)
    throw new TranslationValidationError("CV bundle locale mismatch");
  // Review records and source provenance never become client component props.
  return bundle.content;
});
