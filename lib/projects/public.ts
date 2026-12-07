import "server-only";
import { cache } from "react";
import type { Locale } from "../../i18n/routing";
import { resolvePublicSources } from "../rag/manifest";
import { localizeProject } from "./parse";

export const getPublicProjects = cache(async () =>
  (await resolvePublicSources(process.cwd())).flatMap(({ entry, document }) =>
    entry.source_type === "project" &&
    "claims" in document.meta &&
    "sections" in document
      ? [document as Parameters<typeof localizeProject>[0]]
      : [],
  ),
);

export async function getLocalizedProjects(locale: Locale) {
  return (await getPublicProjects()).map((document) =>
    localizeProject(document, locale),
  );
}
