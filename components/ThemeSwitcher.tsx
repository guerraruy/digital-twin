"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { normalizeTheme, themePreferences } from "../lib/theme/bootstrap";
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

export default function ThemeSwitcher({ labels }: { labels: ThemeLabels }) {
  const mounted = useSyncExternalStore(
    subscribe,
    clientSnapshot,
    serverSnapshot,
  );
  const { theme, setTheme } = useTheme();
  return (
    <div className={styles.switcher}>
      <label htmlFor="theme-choice">{labels.label}</label>
      <select
        id="theme-choice"
        value={mounted ? normalizeTheme(theme) : ""}
        disabled={!mounted}
        onChange={(event) => setTheme(normalizeTheme(event.target.value))}
      >
        <option value="" disabled hidden>
          …
        </option>
        {themePreferences.map((preference) => (
          <option key={preference} value={preference}>
            {labels[preference]}
          </option>
        ))}
      </select>
    </div>
  );
}
