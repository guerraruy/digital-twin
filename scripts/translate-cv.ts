import { readFile } from "node:fs/promises";
import { z } from "zod";
import {
  approvedCv,
  readAllBundles,
  writeBundles,
} from "../lib/cv/translation-files.ts";
import { editBundle, generateBundle } from "../lib/cv/localize.ts";
import { cvLocales } from "../lib/cv/translation-schema.ts";

try {
  const args = process.argv.slice(2);
  if (!(args.length === 0 || (args.length === 2 && args[0] === "--edits")))
    throw new Error("Invalid arguments");
  const edits = args.length
    ? z
        .strictObject({
          locale: z.enum(cvLocales),
          fields: z.record(z.string(), z.string().min(1)),
        })
        .parse(JSON.parse(await readFile(args[1], "utf8")))
    : undefined;
  const cv = await approvedCv();
  const bundles = (await readAllBundles()).map(({ locale, input }) => {
    const bundle = generateBundle(cv, locale, input);
    return edits?.locale === locale
      ? editBundle(cv, bundle, edits.fields)
      : bundle;
  });
  await writeBundles(bundles);
  console.log(
    "Synchronized three CV bundles locally; no translation approval granted",
  );
} catch {
  console.error(
    "CV bundle generation failed; check approved source, bundle fingerprints and optional --edits JSON. No approval was granted",
  );
  process.exitCode = 1;
}
