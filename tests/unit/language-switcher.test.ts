import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import LanguageSwitcher from "../../components/LanguageSwitcher";
import { locales } from "../../i18n/routing";

const route = vi.hoisted(() => ({ pathname: "/en-US/cv" }));
vi.mock("next/navigation", () => ({ usePathname: () => route.pathname }));

const names = {
  "en-US": "English (US)",
  "it-IT": "Italiano",
  "pt-BR": "Português (Brasil)",
};
const compact = { "en-US": "EN", "it-IT": "IT", "pt-BR": "PT-BR" };

describe("responsive language link semantics", () => {
  for (const locale of locales) {
    it(`${locale}: preserves full accessible names, native nested-route links and current state with both CSS labels`, () => {
      route.pathname = `/${locale}/cv`;
      const html = renderToStaticMarkup(
        createElement(LanguageSwitcher, { locale, label: "Language" }),
      );
      const links = [...html.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/g)].map(
        (match) => match[0],
      );
      expect(links).toHaveLength(3);
      expect(html).toContain('<nav aria-label="Language"');
      for (const [index, target] of locales.entries()) {
        const link = links[index];
        expect(link).toContain(`href="/${target}/cv"`);
        expect(link).toContain(`hrefLang="${target}"`);
        expect(link).toContain(`lang="${target}"`);
        expect(link).toContain(`aria-label="${names[target]}"`);
        expect(link).toContain(`>${names[target]}</span>`);
        expect(link).toContain(`>${compact[target]}</span>`);
        expect(link.match(/aria-hidden="true"/g)).toHaveLength(2);
        expect(link.includes('aria-current="true"')).toBe(target === locale);
        expect(link).not.toContain("target=");
      }
      expect(html).not.toContain("<button");
    });
  }
});
