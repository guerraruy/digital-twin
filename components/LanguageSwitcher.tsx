"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, type MouseEvent } from "react";
import { languageHref } from "../i18n/switch-language";
import { locales, type Locale } from "../i18n/routing";
import Icon from "./Icon";
import HeaderDisclosure from "./HeaderDisclosure";
import styles from "./LanguageSwitcher.module.css";

const languageNames = {
  "en-US": "English (US)",
  "it-IT": "Italiano",
  "pt-BR": "Português (Brasil)",
};

type ReadingPosition = {
  y: number;
  section?: { id: string; top: number };
};

type LanguageNavigation = {
  href: string;
  mobile: boolean;
  keyboard: boolean;
  expires: number;
  position: ReadingPosition;
};

const readingPositionKey = "digital-twin-language-navigation";

function saveReadingPosition(href: string, mobile: boolean, keyboard: boolean) {
  const change: LanguageNavigation = {
    href,
    mobile,
    keyboard,
    expires: Date.now() + 30_000,
    position: getReadingPosition(),
  };
  sessionStorage.setItem(readingPositionKey, JSON.stringify(change));
}

function getReadingPosition(): ReadingPosition {
  const y = window.scrollY;
  if (y === 0) return { y };

  const headerBottom =
    document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 0;
  const readingLine = headerBottom + 32;
  const sections = Array.from(
    document.querySelectorAll<HTMLElement>(
      "main section[id], main article[id]",
    ),
  );
  const target = document.getElementById(window.location.hash.slice(1));
  const targetTop = target?.getBoundingClientRect().top;
  const section =
    target &&
    targetTop !== undefined &&
    targetTop >= headerBottom - 1 &&
    targetTop <= Math.max(readingLine, window.innerHeight * 0.4)
      ? target
      : sections.findLast((candidate) => {
          const { top, bottom } = candidate.getBoundingClientRect();
          return top <= readingLine + 24 && bottom > readingLine;
        });

  return {
    y,
    section: section && {
      id: section.id,
      top: section.getBoundingClientRect().top,
    },
  };
}

function Flag({ locale }: { locale: Locale }) {
  return (
    <span className={styles.flag} aria-hidden="true">
      <svg viewBox="0 0 30 20" width="24" height="16">
        {locale === "en-US" ? (
          <>
            <path fill="#fff" d="M0 0h30v20H0z" />
            <path
              fill="#b31942"
              d="M0 0h30v1.54H0zM0 3.08h30v1.54H0zM0 6.15h30v1.54H0zM0 9.23h30v1.54H0zM0 12.31h30v1.54H0zM0 15.38h30v1.54H0zM0 18.46h30V20H0z"
            />
            <path fill="#22376b" d="M0 0h13v10.77H0z" />
            <path
              fill="#fff"
              d="M1.5 2h1v1h-1zm3 0h1v1h-1zm3 0h1v1h-1zm3 0h1v1h-1zM3 4.3h1v1H3zm3 0h1v1H6zm3 0h1v1H9zM1.5 6.6h1v1h-1zm3 0h1v1h-1zm3 0h1v1h-1zm3 0h1v1h-1zM3 8.9h1v1H3zm3 0h1v1H6zm3 0h1v1H9z"
            />
          </>
        ) : locale === "it-IT" ? (
          <>
            <path fill="#008c45" d="M0 0h10v20H0z" />
            <path fill="#fff" d="M10 0h10v20H10z" />
            <path fill="#cd212a" d="M20 0h10v20H20z" />
          </>
        ) : (
          <>
            <path fill="#009739" d="M0 0h30v20H0z" />
            <path fill="#ffdf00" d="m15 2.2 12.6 7.8L15 17.8 2.4 10z" />
            <path
              fill="#002776"
              d="M19.6 10a4.6 4.6 0 1 1-9.2 0 4.6 4.6 0 0 1 9.2 0Z"
            />
            <path
              fill="#fff"
              d="M10.5 8.6c3-.6 6.9.4 9 2.3l-.2.9c-2-2-6.1-3-8.9-2.2Z"
            />
          </>
        )}
      </svg>
    </span>
  );
}

export default function LanguageSwitcher({
  locale,
  label,
  mobile = false,
}: {
  locale: Locale;
  label: string;
  mobile?: boolean;
}) {
  const pathname = usePathname();
  const navigation = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    let change: LanguageNavigation;
    try {
      const saved = sessionStorage.getItem(readingPositionKey);
      if (!saved) return;
      change = JSON.parse(saved);
      if (change.mobile !== mobile) return;
      sessionStorage.removeItem(readingPositionKey);
      if (
        Date.now() > change.expires ||
        window.location.hash ||
        change.href.split("#")[0] !== pathname + window.location.search
      )
        return;
      history.replaceState(history.state, "", change.href);
    } catch {
      return;
    }

    const { y, section } = change.position;
    const destination = section && document.getElementById(section.id);
    window.scrollTo({
      top:
        destination && section
          ? window.scrollY +
            destination.getBoundingClientRect().top -
            section.top
          : y,
      behavior: "instant",
    });

    if (change.keyboard) {
      const current = mobile
        ? navigation.current?.closest("details")?.querySelector("summary")
        : navigation.current?.querySelector<HTMLAnchorElement>(
            "[aria-current]",
          );
      current?.focus({ preventScroll: true });
    }
  }, [pathname, mobile]);

  function switchLanguage(
    event: MouseEvent<HTMLAnchorElement>,
    target: Locale,
  ) {
    const href = languageHref(window.location, target);
    event.currentTarget.href = href;
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;

    if (target === locale) {
      event.preventDefault();
      return;
    }

    // Same-tab document navigation retains the server's locale preference.
    // Restore the fragment after loading so it cannot override the reading position.
    try {
      saveReadingPosition(href, mobile, event.detail === 0);
      event.currentTarget.href = href.split("#")[0];
    } catch {
      // Let the original link preserve the destination if storage is unavailable.
    }
  }

  const nav = (
    <nav
      aria-label={label}
      className={mobile ? styles.mobile : styles.switcher}
      ref={navigation}
    >
      <ul>
        {locales.map((target) => (
          <li key={target}>
            <a
              href={languageHref({ pathname, search: "", hash: "" }, target)}
              hrefLang={target}
              lang={target}
              aria-label={languageNames[target]}
              title={languageNames[target]}
              aria-current={target === locale ? "true" : undefined}
              onClick={(event) => switchLanguage(event, target)}
              onAuxClick={(event) => {
                event.currentTarget.href = languageHref(
                  window.location,
                  target,
                );
              }}
            >
              <Flag locale={target} />
              {mobile && <span>{languageNames[target]}</span>}
              {mobile && target === locale && (
                <span className={styles.current}>
                  <Icon name="check" />
                </span>
              )}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
  return mobile ? (
    <HeaderDisclosure
      label={`${label}: ${languageNames[locale]}`}
      trigger={<Flag locale={locale} />}
      indicator
    >
      {nav}
    </HeaderDisclosure>
  ) : (
    nav
  );
}
