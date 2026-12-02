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
describe("responsive language link semantics", () => {
  for (const locale of locales) {
    it(`${locale}: preserves accessible native links on desktop and in the mobile disclosure`, () => {
      route.pathname = `/${locale}/cv`;
      for (const mobile of [false, true]) {
        const html = renderToStaticMarkup(
          createElement(LanguageSwitcher, {
            locale,
            label: "Language",
            mobile,
          }),
        );
        const links = [...html.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/g)].map(
          (match) => match[0],
        );
        expect(links).toHaveLength(3);
        expect(html).toContain('<nav aria-label="Language"');
        expect(html.includes("<details")).toBe(mobile);
        if (mobile)
          expect(html).toContain(
            `<summary aria-label="Language: ${names[locale]}"`,
          );
        for (const [index, target] of locales.entries()) {
          const link = links[index];
          expect(link).toContain(`href="/${target}/cv"`);
          expect(link).toContain(`hrefLang="${target}"`);
          expect(link).toContain(`lang="${target}"`);
          expect(link).toContain(`aria-label="${names[target]}"`);
          expect(link.includes(`>${names[target]}</span>`)).toBe(mobile);
          expect(link).toContain('aria-hidden="true"');
          expect(link.includes('aria-current="true"')).toBe(target === locale);
          expect(link).not.toContain("target=");
        }
        expect(html).not.toContain("<button");
      }
    });
  }
});
