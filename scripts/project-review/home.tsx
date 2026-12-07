import { notFound } from "next/navigation";
import { getMessages } from "next-intl/server";
import { isLocale } from "../../i18n/routing";
import Portfolio, {
  type HomeLabels,
} from "../../components/portfolio/Portfolio";
import type { ChatLabels } from "../../components/chat/ChatPanel";
import { getPageLabels } from "../../lib/cv/page-labels";
import { readPreview, readProjectPreview } from "../../scripts/cv-review/view";

export default async function ProjectReviewHome({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [{ cv }, { projects, courses }, labels, messages] = await Promise.all([
    readPreview(locale),
    readProjectPreview(locale),
    getPageLabels(locale),
    getMessages({ locale }),
  ]);
  return (
    <Portfolio
      locale={locale}
      cv={cv}
      labels={labels}
      home={messages.Home as HomeLabels}
      chatLabels={messages.Chat as ChatLabels}
      courses={courses}
      projects={projects}
      reviewOnly
    />
  );
}
