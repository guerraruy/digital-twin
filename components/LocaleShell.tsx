import type { ReactNode } from "react";
import SiteNavigation from "./SiteNavigation";
import Contacts from "./cv/Contacts";
import localFont from "next/font/local";
import { getTranslations } from "next-intl/server";
import ThemeProvider from "./ThemeProvider";
import ThemeSwitcher from "./ThemeSwitcher";
import LanguageSwitcher from "./LanguageSwitcher";
import type { Locale } from "../i18n/routing";
import type { CvContent } from "../lib/cv/schema";
import "../styles/globals.css";

const inter = localFont({
  src: "../app/fonts/inter-latin.woff2",
  weight: "400 800",
  variable: "--inter",
  display: "swap",
});
const manrope = localFont({
  src: "../app/fonts/manrope-latin.woff2",
  weight: "400 800",
  variable: "--manrope",
  display: "swap",
});

export default async function LocaleShell({
  children,
  locale,
  meta,
  projectsLabel,
}: {
  children: ReactNode;
  locale: Locale;
  meta: CvContent["meta"];
  projectsLabel?: string;
}) {
  const [t, portfolio] = await Promise.all([
    getTranslations({ locale, namespace: "Shell" }),
    getTranslations({ locale, namespace: "Portfolio" }),
  ]);
  const navigation = {
    home: t("home"),
    cv: t("cv"),
    courses: t("courses"),
    projects: projectsLabel,
    navigation: t("navigation"),
  };
  const theme = {
    label: t("theme"),
    system: t("themeSystem"),
    light: t("themeLight"),
    dark: t("themeDark"),
  };
  return (
    <html
      lang={locale}
      className={`${inter.variable} ${manrope.variable}`}
      suppressHydrationWarning
    >
      <body className="bg-background text-foreground">
        <ThemeProvider>
          <a className="skip-link" href="#main">
            {t("skip")}
          </a>
          <header className="site-header">
            <div className="site-container header-inner">
              <a
                className="wordmark"
                href={`/${locale}`}
                aria-label={`${meta.name} — ${t("home")}`}
              >
                <span className="brand-monogram" aria-hidden="true">
                  RG
                </span>
                <span className="brand-name">{meta.name}</span>
              </a>
              <SiteNavigation locale={locale} labels={navigation} />
              <div className="header-preferences desktop-preferences">
                <LanguageSwitcher locale={locale} label={t("language")} />
                <ThemeSwitcher labels={theme} />
              </div>
              <div className="header-preferences mobile-preferences">
                <LanguageSwitcher
                  locale={locale}
                  label={t("language")}
                  mobile
                />
                <ThemeSwitcher labels={theme} mobile />
                <SiteNavigation locale={locale} labels={navigation} mobile />
              </div>
            </div>
          </header>
          {children}
          <footer className="site-container site-footer">
            <div className="footer-identity">
              <strong>{meta.name}</strong>
              <p>{meta.headline}</p>
            </div>
            <nav aria-label={t("footerNavigation")} className="footer-links">
              <a href={`/${locale}/cv`}>{t("cv")}</a>
              {projectsLabel && (
                <a href={`/${locale}#projects`}>{projectsLabel}</a>
              )}
              <a href={`/${locale}/courses`}>{t("courses")}</a>
              <a href={`/${locale}#chat-privacy`}>{t("privacy")}</a>
            </nav>
            <Contacts
              meta={meta}
              label={portfolio("contact")}
              newTabLabel={portfolio("newTab")}
              showLocation={false}
            />
          </footer>
        </ThemeProvider>
      </body>
    </html>
  );
}
