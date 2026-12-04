import "server-only";
import { readFile } from "node:fs/promises";
import { cache } from "react";
import type { Locale } from "../../i18n/routing";
import type { CvContent } from "../../lib/cv/schema";

type Preview = {
  identity: string;
  synthetic: boolean;
  complete: boolean;
  locales: Record<Locale, { cv: CvContent; fallback: string[] }>;
};

// The launcher validates the snapshot and writes these render-only props before
// starting Next.js. The server never reads the owner's working editorial files.
export const readPreview = cache(async (locale: Locale) => {
  const data = JSON.parse(
    await readFile("scripts/cv-review/render-input.json", "utf8"),
  ) as Preview;
  return {
    identity: data.identity,
    synthetic: data.synthetic,
    complete: data.complete,
    ...data.locales[locale],
  };
});
