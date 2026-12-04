import { notFound } from "next/navigation";
import CvDocument from "../../../../components/cv/CvDocument";
import { isLocale } from "../../../../i18n/routing";
import { getPageLabels } from "../../../../lib/cv/page-labels";
import { readPreview } from "../../../../scripts/cv-review/view";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [{ cv }, labels] = await Promise.all([
    readPreview(locale),
    getPageLabels(locale),
  ]);
  return { title: `${cv.meta.name} — ${labels.cv}` };
}

export default async function ReviewPrintPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [{ cv, complete, identity }, labels] = await Promise.all([
    readPreview(locale),
    getPageLabels(locale),
  ]);
  if (!complete) notFound();
  return (
    <>
      <span hidden data-cv-editorial-review={identity} />
      <CvDocument cv={cv} locale={locale} labels={labels} variant="print" />
    </>
  );
}
