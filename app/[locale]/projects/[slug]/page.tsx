import { notFound } from "next/navigation";
import { isLocale } from "../../../../i18n/routing";
import { courseMetadata } from "../../../../lib/courses/metadata";
import { plain, safeMarkdown } from "../../../../lib/content/validation";
import {
  getLocalizedProjects,
  getPublicProjects,
} from "../../../../lib/projects/public";
import { ProjectDetail } from "../../../../components/projects/Projects";

type Props = { params: Promise<{ locale: string; slug: string }> };
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getPublicProjects()).map(({ meta }) => ({ slug: meta.slug }));
}
async function resolve({ params }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const project = (await getLocalizedProjects(locale)).find(
    ({ meta }) => meta.slug === slug,
  );
  if (!project) notFound();
  return { locale, project };
}

export async function generateMetadata(props: Props) {
  const { locale, project } = await resolve(props);
  return courseMetadata(
    locale,
    project.meta.title,
    plain(safeMarkdown(project.sections[0].markdown, 0)),
    project.meta.slug,
    "projects",
  );
}

export default async function ProjectPage(props: Props) {
  const { locale, project } = await resolve(props);
  return <ProjectDetail project={project} locale={locale} />;
}
