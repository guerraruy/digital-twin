import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import LocaleShell from "../../components/LocaleShell";
import { isLocale, locales } from "../../i18n/routing";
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
  const cv = await getPublicCv(locale);
  return (
    <LocaleShell locale={locale} meta={cv.meta}>
      {children}
    </LocaleShell>
  );
}
