"use client";

import { usePathname } from "next/navigation";
import { languageHref } from "../i18n/switch-language";
import { locales, type Locale } from "../i18n/routing";
import styles from "./LanguageSwitcher.module.css";

const languageNames = {
  "en-US": "English (US)",
  "it-IT": "Italiano",
  "pt-BR": "Português (Brasil)",
};

export default function LanguageSwitcher({
  locale,
  label,
}: {
  locale: Locale;
  label: string;
}) {
  const pathname = usePathname();
  return (
    <nav aria-label={label} className={styles.switcher}>
      <ul>
        {locales.map((target) => (
          <li key={target}>
            <a
              href={languageHref({ pathname, search: "", hash: "" }, target)}
              hrefLang={target}
              lang={target}
              aria-current={target === locale ? "true" : undefined}
              onClick={(event) => {
                event.currentTarget.href = languageHref(
                  window.location,
                  target,
                );
              }}
              onAuxClick={(event) => {
                event.currentTarget.href = languageHref(
                  window.location,
                  target,
                );
              }}
            >
              {languageNames[target]}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
