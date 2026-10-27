import NotFound from "../not-found";
import { getTranslations } from "next-intl/server";
import { isLocale } from "../../../i18n/routing";
import { notFound } from "next/navigation";

// The locale proxy supplies HTTP 404 while serving this finalized static page.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getTranslations({ locale, namespace: "Fallback" });
  return { title: t("notFoundTitle"), robots: { index: false, follow: true } };
}
export default NotFound;
