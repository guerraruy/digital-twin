import { getLocale, getTranslations } from "next-intl/server";
import { isLocale } from "../../i18n/routing";

export default async function NotFound() {
  const current = await getLocale();
  const locale = isLocale(current) ? current : "en-US";
  const t = await getTranslations({ locale, namespace: "Fallback" });
  return (
    <main id="main" tabIndex={-1} className="site-container cv-intro">
      <h1>{t("notFoundTitle")}</h1>
      <p className="course-lead">{t("notFound")}</p>
      <div className="hero-actions flex flex-wrap gap-3">
        <a className="button-secondary" href={`/${locale}`}>
          {t("home")}
        </a>
      </div>
    </main>
  );
}
