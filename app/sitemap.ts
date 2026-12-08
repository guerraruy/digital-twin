import type { MetadataRoute } from "next";
import { locales, routing } from "../i18n/routing";
import { resolvePublicSources } from "../lib/rag/manifest";
import { siteUrl } from "../lib/site-url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const paths = ["/courses"];
  for (const { entry, document } of await resolvePublicSources(process.cwd())) {
    if (entry.source_type === "cv") {
      paths.push("", "/cv");
    } else {
      const section = entry.source_type === "course" ? "courses" : "projects";
      paths.push(`/${section}/${document.meta.slug}`);
    }
  }

  return paths.flatMap((path) => {
    const languages: Record<string, string> = {
      ...Object.fromEntries(
        locales.map((locale) => [locale, siteUrl(`/${locale}${path}`)]),
      ),
      "x-default": siteUrl(`/${routing.defaultLocale}${path}`),
    };
    return locales.map((locale) => ({
      url: languages[locale],
      alternates: { languages },
    }));
  });
}
