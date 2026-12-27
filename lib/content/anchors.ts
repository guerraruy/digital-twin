import type { CvContent } from "../cv/schema";
import type { CourseDocument } from "../courses/schema";

/** The CV layout's rendered root sections, in navigation order. */
export const cvSectionOrder = [
  "summary",
  "experience",
  "skills",
  "education",
  "languages",
] as const;

export function cvAnchorIds(cv: CvContent): string[] {
  const rendered = new Set<string>([
    ...cvSectionOrder,
    ...(cv.meta.selectedCourses ? ["certifications"] : []),
    ...cv.experiences.map((item) => item.id),
    ...cv.skills.map((item) => item.id),
    ...cv.sections
      .filter((item) => item.id.startsWith("education-"))
      .map((item) => item.id),
  ]);
  return cv.sections
    .filter((item) => rendered.has(item.id))
    .map((item) => item.id);
}

/** Omitted empty sections must not become citation or Markdown-link targets. */
export function courseAnchorIds(course: CourseDocument): string[] {
  return course.sections
    .filter(
      (section) =>
        (section.id !== "notes" || section.markdown.trim()) &&
        (section.id !== "exercises" || course.exercises.length > 0),
    )
    .map((section) => section.id);
}
