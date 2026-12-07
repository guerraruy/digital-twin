import { notFound } from "next/navigation";
import { isLocale } from "../../i18n/routing";
import { getPublicCv } from "../../lib/cv/public";
import { getPageLabels } from "../../lib/cv/page-labels";
import { getPdfDownload } from "../../lib/cv/pdf-download";
import { getPublicCourses } from "../../lib/courses/public";
import type { HomeLabels } from "../../components/portfolio/Portfolio";
import { cvMetadata } from "../../lib/cv/metadata";
import { getLocalizedProjects } from "../../lib/projects/public";
import Portfolio from "../../components/portfolio/Portfolio";
import { getMessages } from "next-intl/server";
import type { ChatLabels } from "../../components/chat/ChatPanel";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return cvMetadata(await getPublicCv(locale), locale, "");
}
export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [cv, labels, messages, download, courses, projects] = await Promise.all(
    [
      getPublicCv(locale),
      getPageLabels(locale),
      getMessages({ locale }),
      getPdfDownload(locale),
      getPublicCourses(),
      getLocalizedProjects(locale),
    ],
  );
  return (
    <Portfolio
      cv={cv}
      locale={locale}
      labels={labels}
      chatLabels={messages.Chat as ChatLabels}
      home={messages.Home as HomeLabels}
      download={download}
      courses={courses}
      projects={projects}
    />
  );
}
