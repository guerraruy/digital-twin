import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import LanguageSwitcher from "../../components/LanguageSwitcher";
import { isLocale, locales } from "../../i18n/routing";

export const metadata: Metadata = {
  title: "Digital Twin CV/Portfolio",
};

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
  const t = await getTranslations({ locale, namespace: "Shell" });
  return (
    <html lang={locale}>
      <body>
        <header>
          <LanguageSwitcher locale={locale} label={t("language")} />
        </header>
        {children}
      </body>
    </html>
  );
}
