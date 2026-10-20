import { notFound } from "next/navigation";
import { isLocale } from "../../../i18n/routing";
import { getPublicCv } from "../../../lib/cv/public";
import { getPageLabels } from "../../../lib/cv/page-labels";
import { cvMetadata } from "../../../lib/cv/metadata";
import { getPdfDownload } from "../../../lib/cv/pdf-download";
import CvDocument from "../../../components/cv/CvDocument";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [cv, labels] = await Promise.all([
    getPublicCv(locale),
    getPageLabels(locale),
  ]);
  return cvMetadata(cv, locale, "/cv", labels.cv);
}
export default async function CvPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [cv, labels, download] = await Promise.all([
    getPublicCv(locale),
    getPageLabels(locale),
    getPdfDownload(locale),
  ]);
  return (
    <CvDocument cv={cv} locale={locale} labels={labels} download={download} />
  );
}
