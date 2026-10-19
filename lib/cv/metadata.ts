import type { Metadata } from "next";
import { locales, type Locale } from "../../i18n/routing";
import type { CvContent } from "./schema";

export function cvMetadata(
  cv: CvContent,
  locale: Locale,
  path: "" | "/cv",
  label?: string,
): Metadata {
  const title = label ? `${cv.meta.name} — ${label}` : cv.meta.seo.title;
  return {
    // Preview fallback only; set SITE_URL to the eventual approved deployment origin.
    metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
    title,
    description: cv.meta.seo.description,
    alternates: {
      canonical: `/${locale}${path}`,
      languages: {
        ...Object.fromEntries(locales.map((item) => [item, `/${item}${path}`])),
        "x-default": `/en-US${path}`,
      },
    },
    openGraph: {
      title,
      description: cv.meta.seo.description,
      type: "profile",
      locale: locale.replace("-", "_"),
      alternateLocale: locales
        .filter((item) => item !== locale)
        .map((item) => item.replace("-", "_")),
      url: `/${locale}${path}`,
    },
  };
}
