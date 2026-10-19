import { mkdir, writeFile } from "node:fs/promises";
import { format } from "prettier";
import { approvedCv, readAllBundles } from "../lib/cv/translation-files.ts";
import { validateBundle } from "../lib/cv/localize.ts";
import { translationReview } from "../lib/cv/translation-review.ts";

try {
  if (process.argv.length !== 2) throw new Error("Invalid arguments");
  const cv = await approvedCv();
  const reviews = (await readAllBundles()).map(({ locale, input }) => {
    const bundle = validateBundle(cv, input, false);
    if (bundle.locale !== locale) throw new Error("Locale mismatch");
    return { locale, text: translationReview(bundle) };
  });
  await mkdir("docs/review", { recursive: true });
  for (const { locale, text } of reviews)
    await writeFile(
      `docs/review/cv.${locale}.md`,
      await format(text, { parser: "markdown" }),
    );
  console.log(
    "Wrote three derived editorial review copies; no approval granted",
  );
} catch {
  console.error("Unable to prepare review copies; check draft validation");
  process.exitCode = 1;
}
