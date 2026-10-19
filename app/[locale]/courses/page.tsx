import { notFound } from "next/navigation";
import { isLocale } from "../../../i18n/routing";
import { getPublicCourses } from "../../../lib/courses/public";
import { getCourseLabels } from "../../../lib/courses/labels";
import { courseMetadata } from "../../../lib/courses/metadata";
import { CourseListing } from "../../../components/courses/CoursePages";
type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const labels = await getCourseLabels(locale);
  return courseMetadata(locale, labels.title, labels.intro);
}
export default async function CoursesPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [courses, labels] = await Promise.all([
    getPublicCourses(),
    getCourseLabels(locale),
  ]);
  return <CourseListing courses={courses} locale={locale} labels={labels} />;
}
