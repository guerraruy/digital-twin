import { notFound } from "next/navigation";
import { isLocale } from "../../../../i18n/routing";
import {
  getPublicCourse,
  getPublicCourses,
} from "../../../../lib/courses/public";
import { getCourseLabels } from "../../../../lib/courses/labels";
import { courseMetadata } from "../../../../lib/courses/metadata";
import { CourseDetail } from "../../../../components/courses/CoursePages";
type Props = { params: Promise<{ locale: string; slug: string }> };
export const dynamicParams = false;
export async function generateStaticParams() {
  return (await getPublicCourses()).map((course) => ({
    slug: course.meta.slug,
  }));
}
async function resolve({ params }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const course = await getPublicCourse(slug);
  if (!course) notFound();
  return { locale, course };
}
export async function generateMetadata(props: Props) {
  const { locale, course } = await resolve(props);
  return courseMetadata(
    locale,
    course.meta.title,
    course.sections.find((s) => s.id === "overview")!.plainText.split("\n")[0],
    course.meta.slug,
  );
}
export default async function CoursePage(props: Props) {
  const { locale, course } = await resolve(props);
  const labels = await getCourseLabels(locale);
  return <CourseDetail course={course} locale={locale} labels={labels} />;
}
