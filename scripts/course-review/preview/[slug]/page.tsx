import { notFound } from "next/navigation";
import { CourseDetail } from "../../../../components/courses/CoursePages";
import { isLocale } from "../../../../i18n/routing";
import { getCourseLabels } from "../../../../lib/courses/labels";
import { readCoursePreview } from "../../../../scripts/cv-review/view";

export default async function ReviewCourseDetail({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const [{ courses }, labels] = await Promise.all([
    readCoursePreview(),
    getCourseLabels(locale),
  ]);
  const course = courses.find((course) => course.meta.slug === slug);
  if (!course) notFound();
  return <CourseDetail course={course} locale={locale} labels={labels} />;
}
