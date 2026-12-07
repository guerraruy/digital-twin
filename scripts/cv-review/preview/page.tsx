import { notFound } from "next/navigation";
import CvDocument from "../../../components/cv/CvDocument";
import { isLocale } from "../../../i18n/routing";
import { getPageLabels } from "../../../lib/cv/page-labels";
import { readPreview } from "../../../scripts/cv-review/view";

const messages = {
  "en-US": {
    draft: "Private CV draft",
    synthetic: "Synthetic example. Approval is disabled.",
    complete: "All three locale versions are ready for visual review.",
    incomplete: "Translations are incomplete. Approval is unavailable.",
    fallback: "Source-language fallback fields",
  },
  "it-IT": {
    draft: "Bozza privata del CV",
    synthetic: "Esempio sintetico. L’approvazione è disabilitata.",
    complete:
      "Le tre versioni linguistiche sono pronte per la revisione visiva.",
    incomplete:
      "Le traduzioni sono incomplete. L’approvazione non è disponibile.",
    fallback: "Campi mostrati nella lingua originale",
  },
  "pt-BR": {
    draft: "Rascunho privado do currículo",
    synthetic: "Exemplo sintético. A aprovação está desabilitada.",
    complete: "As três versões estão prontas para revisão visual.",
    incomplete:
      "As traduções estão incompletas. A aprovação está indisponível.",
    fallback: "Campos exibidos no idioma de origem",
  },
};

export default async function ReviewCvPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [{ cv, fallback, complete, synthetic, identity, pdf }, labels] =
    await Promise.all([readPreview(locale), getPageLabels(locale)]);
  const text = messages[locale];
  return (
    <>
      <aside
        className="site-container"
        aria-label={text.draft}
        data-cv-editorial-review={identity}
      >
        <p>
          <strong>{text.draft}.</strong> {synthetic && <>{text.synthetic} </>}
          {complete ? text.complete : text.incomplete}
        </p>
        {fallback.length > 0 && (
          <p>
            {text.fallback} ({cv.meta.sourceLocale}){" "}
            <code>{fallback.join(", ")}</code>
          </p>
        )}
      </aside>
      <CvDocument
        cv={cv}
        locale={locale}
        labels={labels}
        download={
          pdf && {
            url: `/${locale}/cv/download/${identity}`,
            filename: pdf.filename,
          }
        }
      />
    </>
  );
}
