import { getTranslations } from "next-intl/server";
import type { Locale } from "../../i18n/routing";
import type { PageLabels } from "../../components/portfolio/Portfolio";

export async function getPageLabels(
  locale: Locale,
): Promise<PageLabels & { certificate: string }> {
  const [t, courses] = await Promise.all([
    getTranslations({ locale, namespace: "Portfolio" }),
    getTranslations({ locale, namespace: "Courses" }),
  ]);
  return {
    certificate: courses("certificate"),
    home: t("home"),
    cv: t("cv"),
    viewCv: t("viewCv"),
    selectedExperience: t("selectedExperience"),
    contact: t("contact"),
    onThisPage: t("onThisPage"),
    present: t("present"),
    backHome: t("backHome"),
    newTab: t("newTab"),
    downloadPdf: t("downloadPdf"),
    enlargePhoto: t("enlargePhoto"),
    closePhoto: t("closePhoto"),
  };
}
