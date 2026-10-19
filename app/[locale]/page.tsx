import { notFound } from "next/navigation";
import { isLocale } from "../../i18n/routing";
import { getPublicCv } from "../../lib/cv/public";
import { getPageLabels } from "../../lib/cv/page-labels";
import { cvMetadata } from "../../lib/cv/metadata";
import Portfolio from "../../components/portfolio/Portfolio";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return cvMetadata(await getPublicCv(locale), locale, "");
}
export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [cv, labels] = await Promise.all([
    getPublicCv(locale),
    getPageLabels(locale),
  ]);
  return <Portfolio cv={cv} locale={locale} labels={labels} />;
}
