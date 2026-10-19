import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import ThemeProvider from "../../components/ThemeProvider";
import ThemeSwitcher from "../../components/ThemeSwitcher";
import LanguageSwitcher from "../../components/LanguageSwitcher";
import { isLocale, locales } from "../../i18n/routing";
import { getPublicCv } from "../../lib/cv/public";
import "../../styles/globals.css";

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
  const [t, cv] = await Promise.all([
    getTranslations({ locale, namespace: "Shell" }),
    getPublicCv(locale),
  ]);
  return (
    <html lang={locale} suppressHydrationWarning>
      <body className="bg-background text-foreground">
        <ThemeProvider>
          <a className="skip-link" href="#main">
            {t("skip")}
          </a>
          <header className="site-header">
            <div className="site-container header-inner flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
              <a
                className="wordmark"
                href={`/${locale}`}
                aria-label={`${cv.meta.name} — ${t("home")}`}
              >
                {cv.meta.name}
              </a>
              <nav
                aria-label={t("navigation")}
                className="primary-nav flex gap-5"
              >
                <Link href={`/${locale}`}>{t("home")}</Link>
                <Link href={`/${locale}/cv`}>{t("cv")}</Link>
                <Link href={`/${locale}/courses`}>{t("courses")}</Link>
              </nav>
              <div className="header-preferences">
                <LanguageSwitcher locale={locale} label={t("language")} />
                <ThemeSwitcher
                  labels={{
                    label: t("theme"),
                    system: t("themeSystem"),
                    light: t("themeLight"),
                    dark: t("themeDark"),
                  }}
                />
              </div>
            </div>
          </header>
          {children}
          <footer className="site-container site-footer flex flex-wrap items-center justify-between gap-4">
            <p>{cv.meta.name}</p>
            <a href={`/${locale}/cv`}>
              {t("cv")} <span aria-hidden="true">↗</span>
            </a>
          </footer>
        </ThemeProvider>
      </body>
    </html>
  );
}
