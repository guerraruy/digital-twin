import type { ReactNode } from "react";
import SiteNavigation from "../../components/SiteNavigation";
import Contacts from "../../components/cv/Contacts";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import ThemeProvider from "../../components/ThemeProvider";
import ThemeSwitcher from "../../components/ThemeSwitcher";
import LanguageSwitcher from "../../components/LanguageSwitcher";
import { isLocale, locales } from "../../i18n/routing";
import { getPublicCv } from "../../lib/cv/public";
import "../../styles/globals.css";

const inter = localFont({
  src: "../fonts/inter-latin.woff2",
  weight: "400 800",
  variable: "--inter",
  display: "swap",
});
const manrope = localFont({
  src: "../fonts/manrope-latin.woff2",
  weight: "400 800",
  variable: "--manrope",
  display: "swap",
});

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
  const [t, cv, portfolio] = await Promise.all([
    getTranslations({ locale, namespace: "Shell" }),
    getPublicCv(locale),
    getTranslations({ locale, namespace: "Portfolio" }),
  ]);
  const navigation = {
    home: t("home"),
    cv: t("cv"),
    courses: t("courses"),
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
                aria-label={`${cv.meta.name} — ${t("home")}`}
              >
                <span className="brand-monogram" aria-hidden="true">
                  RG
                </span>
                <span className="brand-name">{cv.meta.name}</span>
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
              <strong>{cv.meta.name}</strong>
              <p>{cv.meta.headline}</p>
            </div>
            <nav aria-label={t("footerNavigation")} className="footer-links">
              <a href={`/${locale}/cv`}>{t("cv")}</a>
              <a href={`/${locale}/courses`}>{t("courses")}</a>
              <a href={`/${locale}#chat-privacy`}>{t("privacy")}</a>
            </nav>
            <Contacts
              meta={cv.meta}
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
