"use client";

import { useEffect, type ReactNode } from "react";
import { ThemeProvider as NextThemeProvider, useTheme } from "next-themes";
import {
  defaultTheme,
  normalizeTheme,
  themeBootstrapScript,
  themeStorageKey,
} from "../lib/theme/bootstrap";

function PreferenceSafety() {
  const { theme, setTheme } = useTheme();
  useEffect(() => {
    if (theme !== undefined && theme !== normalizeTheme(theme))
      setTheme(defaultTheme);
  }, [theme, setTheme]);
  useEffect(() => {
    const cleared = (event: StorageEvent) => {
      if (event.key !== null) return;
      try {
        if (!event.storageArea || event.storageArea === window.localStorage)
          setTheme(defaultTheme);
      } catch {
        /* Denied storage must not affect the current in-memory choice. */
      }
    };
    window.addEventListener("storage", cleared);
    return () => window.removeEventListener("storage", cleared);
  }, [setTheme]);
  return null;
}

export default function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <>
      <script
        id="theme-bootstrap"
        dangerouslySetInnerHTML={{ __html: themeBootstrapScript }}
      />
      <NextThemeProvider
        attribute="data-theme"
        defaultTheme={defaultTheme}
        enableSystem
        enableColorScheme
        storageKey={themeStorageKey}
        disableTransitionOnChange
        scriptProps={{ id: "theme-init" }}
      >
        <PreferenceSafety />
        {children}
      </NextThemeProvider>
    </>
  );
}
