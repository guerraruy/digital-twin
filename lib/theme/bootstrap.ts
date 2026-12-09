export const themeStorageKey = "digital-twin-theme";
export const themePreferences = ["system", "light", "dark"] as const;
export type ThemePreference = (typeof themePreferences)[number];
export const defaultTheme = "dark";
export function normalizeTheme(value: unknown): ThemePreference {
  return value === "system" || value === "light" || value === "dark"
    ? value
    : defaultTheme;
}

/** Runs synchronously before next-themes and professional content. No visitor
 * value is interpolated into source. This script must remain self-contained. */
export const themeBootstrapScript = String.raw`(function initializeTheme() {
  const root = document.documentElement;
  let apiAvailable = false;
  try {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    apiAvailable =
      typeof media.matches === "boolean" &&
      typeof media.addListener === "function" &&
      typeof media.removeListener === "function";
  } catch {
    /* Unavailable browser preference API. */
  }
  if (!apiAvailable) {
    // next-themes requires the legacy listener methods. Only replace an unusable
    // API; native working matchMedia is never wrapped or changed.
    window.matchMedia = (query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent() {
        return true;
      },
    });
  }
  root.setAttribute(
    "data-theme-api",
    apiAvailable ? "available" : "unavailable",
  );
  let preference = "${defaultTheme}";
  try {
    const stored = window.localStorage.getItem("${themeStorageKey}");
    if (stored === "light" || stored === "dark" || stored === "system")
      preference = stored;
    else if (stored !== null)
      window.localStorage.setItem("${themeStorageKey}", preference);
  } catch {
    /* Selection still works in provider memory when storage is denied. */
  }
  const resolved =
    preference === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : preference;
  root.setAttribute("data-theme", resolved);
  root.style.colorScheme = resolved;
})()`;
