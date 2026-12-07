import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import LocaleShell from "../../components/LocaleShell";
import { isLocale, locales } from "../../i18n/routing";
import { readPreview, readProjectPreview } from "../../scripts/cv-review/view";

const courseNotices = {
  "en-US": [
    "Private course review",
    "Synthetic example. Approval is disabled.",
  ],
  "it-IT": [
    "Revisione privata del corso",
    "Esempio sintetico. L’approvazione è disabilitata.",
  ],
  "pt-BR": [
    "Revisão privada do curso",
    "Exemplo sintético. A aprovação está desabilitada.",
  ],
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function ReviewLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { cv, identity, courseReview, projectReview, synthetic } =
    await readPreview(locale);
  const [notice, example] = courseNotices[locale];
  const projectNotice = {
    "en-US": ["Private project review", "Projects"],
    "it-IT": ["Revisione privata del progetto", "Progetti"],
    "pt-BR": ["Revisão privada do projeto", "Projetos"],
  }[locale];
  const projects = projectReview
    ? (await readProjectPreview(locale)).projects
    : [];
  return (
    <LocaleShell
      locale={locale}
      meta={cv.meta}
      projectsLabel={projects.length ? projectNotice[1] : undefined}
    >
      {projectReview && (
        <aside
          className="site-container"
          data-project-editorial-review={identity}
        >
          <strong>{projectNotice[0]}.</strong> {synthetic && example}
        </aside>
      )}
      {courseReview && (
        <aside
          className="site-container"
          aria-label={notice}
          data-course-editorial-review={identity}
        >
          <p>
            <strong>{notice}.</strong> {synthetic && example}
          </p>
        </aside>
      )}
      {children}
    </LocaleShell>
  );
}
