import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import LocaleShell from "../../components/LocaleShell";
import { isLocale, locales } from "../../i18n/routing";
import { readPreview } from "../../scripts/cv-review/view";

const courseNotices = {
  "en-US": [
    "Private course review",
    "Synthetic example. Approval is disabled.",
  ],
  "it-IT": [
    "Revisione privata del corso",
    "Esempio sintetico. L’approvazione è disabilitata.",
  ],
  "pt-BR": [
    "Revisão privada do curso",
    "Exemplo sintético. A aprovação está desabilitada.",
  ],
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function ReviewLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { cv, identity, courseReview, synthetic } = await readPreview(locale);
  const [notice, example] = courseNotices[locale];
  return (
    <LocaleShell locale={locale} meta={cv.meta}>
      {courseReview && (
        <aside
          className="site-container"
          aria-label={notice}
          data-course-editorial-review={identity}
        >
          <p>
            <strong>{notice}.</strong> {synthetic && example}
          </p>
        </aside>
      )}
      {children}
    </LocaleShell>
  );
}
