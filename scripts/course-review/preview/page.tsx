import { notFound } from "next/navigation";
import { CourseListing } from "../../../components/courses/CoursePages";
import { isLocale } from "../../../i18n/routing";
import { getCourseLabels } from "../../../lib/courses/labels";
import { readCoursePreview } from "../../../scripts/cv-review/view";

export default async function ReviewCourseListing({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [{ courses }, labels] = await Promise.all([
    readCoursePreview(),
    getCourseLabels(locale),
  ]);
  return <CourseListing courses={courses} locale={locale} labels={labels} />;
}
