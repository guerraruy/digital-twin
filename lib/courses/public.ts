import { cache } from "react";
import { resolvePublicSources } from "../rag/manifest";
import { stableIdSchema } from "../cv/schema";
import type { CourseDocument } from "./schema";

/** Manifest-only discovery. Route input is never used as a filesystem path. */
export async function readPublicCourses(
  root: string,
): Promise<CourseDocument[]> {
  return (await resolvePublicSources(root)).flatMap((source) =>
    source.entry.source_type === "course"
      ? [source.document as CourseDocument]
      : [],
  );
}
export const getPublicCourses = cache(() => readPublicCourses(process.cwd()));
export async function getPublicCourse(slug: string) {
  if (!stableIdSchema.safeParse(slug).success) return undefined;
  return (await getPublicCourses()).find((course) => course.meta.slug === slug);
}
