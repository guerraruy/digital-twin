import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CvDocument from "../../../../components/cv/CvDocument";
import { isLocale } from "../../../../i18n/routing";
import { getPublicCv } from "../../../../lib/cv/public";
import { getPageLabels } from "../../../../lib/cv/page-labels";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [cv, labels] = await Promise.all([
    getPublicCv(locale),
    getPageLabels(locale),
  ]);
  return {
    title: `${cv.meta.name} — ${labels.cv}`,
    robots: { index: false, follow: true },
  };
}

export default async function CvPrintPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [cv, labels] = await Promise.all([
    getPublicCv(locale),
    getPageLabels(locale),
  ]);
  return <CvDocument cv={cv} locale={locale} labels={labels} variant="print" />;
}
