import "server-only";
import { readFile } from "node:fs/promises";
import { cache } from "react";
import type { Locale } from "../../i18n/routing";
import type { CourseDocument } from "../../lib/courses/schema";
import type { PdfEntry } from "../../lib/cv/pdf";
import type { CvContent } from "../../lib/cv/schema";

import type { LocalizedProject } from "../../lib/projects/parse";

type Preview = {
  identity: string;
  synthetic: boolean;
  complete: boolean;
  locales: Record<
    Locale,
    { cv: CvContent; fallback: string[]; pdf?: PdfEntry }
  >;
  courses?: CourseDocument[];
  projects?: Record<Locale, LocalizedProject[]>;
  projectCourses?: CourseDocument[];
};

// The launcher validates the snapshot and writes these render-only props before
// starting Next.js. The server never reads the owner's working editorial files.
const readRenderInput = cache(
  async () =>
    JSON.parse(
      await readFile("scripts/cv-review/render-input.json", "utf8"),
    ) as Preview,
);

export async function readPreview(locale: Locale) {
  const data = await readRenderInput();
  return {
    identity: data.identity,
    synthetic: data.synthetic,
    complete: data.complete,
    courseReview: data.courses !== undefined,
    projectReview: data.projects !== undefined,
    ...data.locales[locale],
  };
}

export async function readCoursePreview() {
  const { identity, synthetic, courses } = await readRenderInput();
  if (!courses) throw new Error("Missing course preview inputs.");
  return { identity, synthetic, courses };
}

export async function readProjectPreview(locale: Locale) {
  const { projects, projectCourses } = await readRenderInput();
  return { projects: projects?.[locale] ?? [], courses: projectCourses ?? [] };
}
