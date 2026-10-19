import { defineRouting } from "next-intl/routing";

export const locales = ["en-US", "it-IT", "pt-BR"] as const;
export type Locale = (typeof locales)[number];
export const languageCookieMaxAge = 180 * 24 * 60 * 60;
export const languageCookie = {
  name: "NEXT_LOCALE",
  maxAge: languageCookieMaxAge,
  path: "/",
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
};

export function isLocale(value: string): value is Locale {
  return locales.some((locale) => locale === value);
}

export const routing = defineRouting({
  locales,
  defaultLocale: "en-US",
  localePrefix: "always",
  localeDetection: true,
  localeCookie: languageCookie,
});
