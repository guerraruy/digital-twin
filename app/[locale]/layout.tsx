import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import LocaleShell from "../../components/LocaleShell";
import { isLocale, locales } from "../../i18n/routing";
import { getPublicProjects } from "../../lib/projects/public";
import { projectLabels } from "../../lib/projects/labels";
import { getPublicCv } from "../../lib/cv/public";

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [cv, projects] = await Promise.all([
    getPublicCv(locale),
    getPublicProjects(),
  ]);
  return (
    <LocaleShell
      locale={locale}
      meta={cv.meta}
      projectsLabel={
        projects.length ? projectLabels(locale).projects : undefined
      }
    >
      {children}
    </LocaleShell>
  );
}
