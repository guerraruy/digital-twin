import { getTranslations } from "next-intl/server";
import type { Locale } from "../../i18n/routing";
import type en from "../../messages/en-US.json";
export type CourseLabels = {
  [K in Exclude<keyof typeof en.Courses, "progressCount" | "original">]: string;
} & {
  original: (sourceLocale: Locale) => string;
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
  const languages = new Intl.DisplayNames(locale, { type: "language" });
  return {
    ...(Object.fromEntries(keys.map((key) => [key, t(key)])) as Omit<
      CourseLabels,
      "newTab" | "progressSummary" | "original"
    >),
    original: (sourceLocale) =>
      t("original", { language: languages.of(sourceLocale.split("-")[0])! }),
    newTab: shell("newTab"),
    progressSummary: (completed, total) =>
      t("progressCount", { completed, total }),
  };
}
