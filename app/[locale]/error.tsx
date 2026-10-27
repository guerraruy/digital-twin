"use client";

import { useParams } from "next/navigation";
import { isLocale } from "../../i18n/routing";
import en from "../../messages/en-US.json";
import it from "../../messages/it-IT.json";
import pt from "../../messages/pt-BR.json";

export default function PageError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const params = useParams();
  const current = params.locale;
  const locale =
    typeof current === "string" && isLocale(current) ? current : "en-US";
  const labels = { "en-US": en, "it-IT": it, "pt-BR": pt }[locale].Fallback;
  return (
    <main id="main" tabIndex={-1} className="site-container cv-intro">
      <h1>{labels.errorTitle}</h1>
      <p role="status">{labels.error}</p>
      <div className="hero-actions flex flex-wrap gap-3">
        <button className="button-primary" type="button" onClick={retry}>
          {labels.retry}
        </button>
        <a className="button-secondary" href={`/${locale}`}>
          {labels.home}
        </a>
      </div>
    </main>
  );
}
