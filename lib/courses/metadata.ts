import type { Metadata } from "next";
import { locales, type Locale } from "../../i18n/routing";
export function courseMetadata(
  locale: Locale,
  title: string,
  description: string,
  slug?: string,
  section: "courses" | "projects" = "courses",
): Metadata {
  const path = `/${section}${slug ? `/${slug}` : ""}`;
  return {
    metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
    title,
    description,
    alternates: {
      canonical: `/${locale}${path}`,
      languages: {
        ...Object.fromEntries(locales.map((item) => [item, `/${item}${path}`])),
        "x-default": `/en-US${path}`,
      },
    },
  };
}
