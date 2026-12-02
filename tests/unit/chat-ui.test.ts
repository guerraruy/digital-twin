import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import ChatPanel from "../../components/chat/ChatPanel";
import PageError from "../../app/[locale]/error";
import en from "../../messages/en-US.json";
import itMessages from "../../messages/it-IT.json";
import pt from "../../messages/pt-BR.json";
import { locales } from "../../i18n/routing";

const route = vi.hoisted(() => ({ locale: "en-US" }));
vi.mock("next/navigation", () => ({ useParams: () => route }));

describe("localized chat semantics and safe page fallback", () => {
  for (const locale of locales) {
    const labels = { "en-US": en, "it-IT": itMessages, "pt-BR": pt }[locale];
    it(`${locale}: renders labeled form, bounded multiline input and polite status without an initial API call`, () => {
      const html = renderToStaticMarkup(
        createElement(ChatPanel, {
          locale,
          labels: labels.Chat,
          question: "",
          setQuestion: () => {},
          visible: true,
        }),
      );
      expect(html).toContain('for="chat-question"');
      expect(html).toContain('id="chat-question"');
      expect(html).toContain('maxLength="800"');
      expect(html).toContain('aria-describedby="chat-notice chat-help"');
      expect(html).toContain('id="chat-notice"');
      expect(html).toContain(labels.Chat.notice);
      expect(html).toContain(
        `href="#chat-privacy">${labels.Chat.privacyLink}</a>`,
      );
      expect(html).toContain('aria-busy="false"');
      expect(html).toContain('aria-live="polite"');
      expect(html).toContain('type="submit"');
      expect(html).toContain(labels.Chat.suggested);
      expect(html).toContain(labels.Chat.suggestionReact);
      expect(html).not.toContain('role="log"');
      expect(html).not.toContain("apiKey");
    });
    it(`${locale}: localizes page failure and never reflects its exception`, () => {
      route.locale = locale;
      const html = renderToStaticMarkup(
        createElement(PageError, {
          error: Error("SYNTHETIC_SECRET"),
          retry: vi.fn(),
        }),
      );
      expect(html).toContain(labels.Fallback.errorTitle);
      expect(html).toContain(`href="/${locale}"`);
      expect(html).not.toContain("SYNTHETIC_SECRET");
    });
    it(`${locale}: has the same complete nonempty UI message keys`, () => {
      expect(Object.keys(labels.Chat).sort()).toEqual(
        Object.keys(en.Chat).sort(),
      );
      expect(Object.values(labels.Chat).every((value) => !!value.trim())).toBe(
        true,
      );
    });
  }
});
