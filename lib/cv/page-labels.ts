import { getTranslations } from "next-intl/server";
import type { Locale } from "../../i18n/routing";
import type { PageLabels } from "../../components/portfolio/Portfolio";

export async function getPageLabels(locale: Locale): Promise<PageLabels> {
  const t = await getTranslations({ locale, namespace: "Portfolio" });
  return {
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
