"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import {
  defaultTheme,
  normalizeTheme,
  themePreferences,
} from "../lib/theme/bootstrap";
import HeaderDisclosure from "./HeaderDisclosure";
import Icon from "./Icon";
import styles from "./ThemeSwitcher.module.css";

const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;
export type ThemeLabels = {
  label: string;
  system: string;
  light: string;
  dark: string;
};

const icons = { system: "system", light: "sun", dark: "moon" } as const;

export default function ThemeSwitcher({
  labels,
  mobile = false,
}: {
  labels: ThemeLabels;
  mobile?: boolean;
}) {
  const mounted = useSyncExternalStore(
    subscribe,
    clientSnapshot,
    serverSnapshot,
  );
  const { theme, setTheme } = useTheme();
  // The mobile trigger's label and icon must agree with the server until hydration.
  const preference = mounted ? normalizeTheme(theme) : defaultTheme;
  const options = (
    <fieldset
      id={mobile ? "theme-choice-mobile" : "theme-choice"}
      className={mobile ? styles.mobile : styles.switcher}
      disabled={!mounted}
      aria-label={labels.label}
    >
      {themePreferences.map((option) => (
        <label key={option} title={labels[option]}>
          <input
            className="sr-only"
            type="radio"
            name={mobile ? "mobile-theme" : "theme"}
            value={option}
            aria-label={labels[option]}
            checked={mounted && preference === option}
            onChange={() => setTheme(option)}
          />
          <span>
            <Icon name={icons[option]} />
            {mobile && labels[option]}
            {mobile && mounted && preference === option && (
              <span className={styles.current}>
                <Icon name="check" />
              </span>
            )}
          </span>
        </label>
      ))}
    </fieldset>
  );
  return mobile ? (
    <HeaderDisclosure
      label={`${labels.label}: ${labels[preference]}`}
      trigger={<Icon name={icons[preference]} />}
      indicator
    >
      {options}
    </HeaderDisclosure>
  ) : (
    options
  );
}
