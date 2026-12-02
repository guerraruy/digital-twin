import { getTranslations } from "next-intl/server";
import type { Locale } from "../../i18n/routing";
import type en from "../../messages/en-US.json";
export type CourseLabels = {
  [K in Exclude<keyof typeof en.Courses, "progressCount">]: string;
} & {
  progressSummary: (completed: number, total: number) => string;
  newTab: string;
};
export async function getCourseLabels(locale: Locale): Promise<CourseLabels> {
  const [t, shell] = await Promise.all([
    getTranslations({ locale, namespace: "Courses" }),
    getTranslations({ locale, namespace: "Portfolio" }),
  ]);
  const keys = [
    "title",
    "intro",
    "details",
    "provider",
    "instructor",
    "completed",
    "in_progress",
    "planned",
    "not_started",
    "completedOn",
    "original",
    "overview",
    "syllabus",
    "progress",
    "progressNote",
    "exercises",
    "notes",
    "official",
    "certificate",
    "back",
    "modules",
    "empty",
    "duration",
    "moduleCount",
    "syllabusNav",
  ] as const;
  return {
    ...(Object.fromEntries(keys.map((key) => [key, t(key)])) as Omit<
      CourseLabels,
      "newTab" | "progressSummary"
    >),
    newTab: shell("newTab"),
    progressSummary: (completed, total) =>
      t("progressCount", { completed, total }),
  };
}
