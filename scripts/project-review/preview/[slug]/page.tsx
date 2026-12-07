import { notFound } from "next/navigation";
import { isLocale } from "../../../../i18n/routing";
import { ProjectDetail } from "../../../../components/projects/Projects";
import { readProjectPreview } from "../../../../scripts/cv-review/view";

export default async function ProjectReviewDetail({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const { projects } = await readProjectPreview(locale);
  const project = projects.find(({ meta }) => meta.slug === slug);
  if (!project) notFound();
  return <ProjectDetail project={project} locale={locale} />;
}
