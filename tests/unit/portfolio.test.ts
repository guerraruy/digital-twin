import { createElement } from "react";
import { execFileSync } from "node:child_process";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fromMarkdown } from "mdast-util-from-markdown";
import { locales } from "../../i18n/routing";
import { getPublicCv } from "../../lib/cv/public";
import * as files from "../../lib/cv/translation-files";
import { cvMetadata } from "../../lib/cv/metadata";
import Markdown from "../../components/cv/Markdown";
import Contacts from "../../components/cv/Contacts";
import { validateBundle } from "../../lib/cv/localize";
import { normalizeCv } from "../../lib/cv/normalize";
import { parseCv } from "../../lib/cv/parse";
import {
  formatPrintContactUrl,
  cvPrintTemplateVersion,
} from "../../lib/cv/print-template";
import HomePage from "../../app/[locale]/page";
import CvPage from "../../app/[locale]/cv/page";
import CvPrintPage, {
  generateMetadata as printMetadata,
} from "../../app/[locale]/cv/print/page";
import en from "../../messages/en-US.json";
import itMessages from "../../messages/it-IT.json";
import pt from "../../messages/pt-BR.json";

vi.mock("next-intl/server", () => ({
  getMessages: async ({ locale }: { locale: string }) =>
    ({ "en-US": en, "it-IT": itMessages, "pt-BR": pt })[locale],
  getTranslations: async ({
    locale,
    namespace,
  }: {
    locale: string;
    namespace: string;
  }) => {
    const messages: Record<string, Record<string, Record<string, string>>> = {
      "en-US": en,
      "it-IT": itMessages,
      "pt-BR": pt,
    };
    return (key: string) => messages[locale][namespace][key];
  },
}));
vi.mock("../../lib/cv/pdf-download", async () => {
  const { pdfFilename } = await import("../../lib/cv/pdf.ts");
  return {
    getPdfDownload: async (locale: "en-US" | "it-IT" | "pt-BR") => {
      const filename = pdfFilename({
        sourceHash: "a".repeat(64),
        translationHash: "b".repeat(64),
        locale,
        printTemplateVersion: 4,
      });
      return { url: `/cv/${filename}`, filename };
    },
  };
});
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
afterEach(() => vi.restoreAllMocks());

const normalize = (value: string) => value.replace(/\s+/g, " ").trim();
const acceptedCv = parseCv(
  execFileSync(
    "git",
    ["show", "121720cbfd2b1b79956f2b3fc641b5ef26565518:content/cv.md"],
    { encoding: "utf8" },
  ),
);
const visible = (html: string) =>
  normalize(
    html
      .replace(/<[^>]+>/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&#x27;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">"),
  );

describe("approved localized portfolio routes", () => {
  for (const locale of locales) {
    it(`${locale}: enforces editorial gate; approved pages render full facts, contacts and anchors`, async () => {
      const source = await files.approvedCv();
      const input = await files.readBundle(locale);
      const bundle = validateBundle(source, input, false);
      const props = { params: Promise.resolve({ locale }) };
      if (
        locale !== source.meta.sourceLocale &&
        (!bundle.approval ||
          Object.values(bundle.fields).some(
            (field) => field.status !== "reviewed",
          ))
      ) {
        // Offline draft validation is not permission to render a public route.
        await expect(getPublicCv(locale)).rejects.toThrow(
          /need(?:s)? owner (?:review|approval)/,
        );
        await expect(HomePage(props)).rejects.toThrow(
          /need(?:s)? owner (?:review|approval)/,
        );
        await expect(CvPage(props)).rejects.toThrow(
          /need(?:s)? owner (?:review|approval)/,
        );
        return;
      }
      const cv = await getPublicCv(locale);
      const home = renderToStaticMarkup(await HomePage(props));
      const full = renderToStaticMarkup(await CvPage(props));
      expect(home.match(/download=/g)).toHaveLength(1);
      expect(home.match(/href="[^" ]*\.pdf"/g)).toEqual(
        full.match(/href="[^" ]*\.pdf"/g),
      );
      expect(full.match(/download=/g)).toHaveLength(1);
      expect(full).toContain('type="application/pdf"');
      expect(full).toContain(
        { "en-US": en, "it-IT": itMessages, "pt-BR": pt }[locale].Portfolio
          .downloadPdf,
      );
      for (const html of [home, full]) {
        expect(html).toContain(cv.meta.name);
        expect(visible(html)).toContain(cv.meta.headline);
        if (cv.meta.email) expect(html).toContain(`mailto:${cv.meta.email}`);
        for (const link of cv.meta.links) expect(html).toContain(link.url);
        expect(html).not.toMatch(/tel:/i);
        expect(html.match(/<h1[ >]/g)).toHaveLength(1);
      }
      for (const section of cv.sections) {
        expect(full).toContain(`id="${section.id}"`);
        // Verify all actual Markdown text leaves survive rendering, including responsibilities.
        const tree = fromMarkdown(section.markdown);
        const visit = (node: {
          type: string;
          value?: string;
          children?: unknown[];
        }) => {
          if (node.type === "text" && node.value)
            expect(visible(full)).toContain(normalize(node.value));
          node.children?.forEach((child) => visit(child as typeof node));
        };
        visit(tree);
        expect(visible(full)).toContain(section.title);
      }
      for (const item of cv.experiences) {
        expect(full).toContain(`dateTime="${item.start}"`);
        if (item.end !== "Present")
          expect(full).toContain(`dateTime="${item.end}"`);
        expect(visible(full)).toContain(item.role);
        expect(visible(full)).toContain(item.company);
      }
      const ids = [...full.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
      expect(new Set(ids).size).toBe(ids.length);
      for (const anchor of full.matchAll(/href="#([^"]+)"/g))
        expect(ids).toContain(anchor[1]);
      expect(home).toContain(`href="/${locale}/cv#experience"`);
      for (const html of [home, full]) {
        for (const internal of html.matchAll(/<a[^>]+href="[\/#][^"]*"[^>]*>/g))
          expect(internal[0]).not.toContain("target=");
      }
      const metadata = cvMetadata(cv, locale, "/cv");
      expect(metadata.description).toBe(cv.meta.seo.description);
      expect(metadata.alternates?.canonical).toBe(`/${locale}/cv`);
      expect(metadata.alternates?.languages).toEqual({
        "en-US": "/en-US/cv",
        "it-IT": "/it-IT/cv",
        "pt-BR": "/pt-BR/cv",
        "x-default": "/en-US/cv",
      });
    });
  }
  it("keeps protected employment chronology and contacts identical across locales", async () => {
    const source = await files.approvedCv();
    const all = await Promise.all(
      locales.map(
        async (locale) =>
          validateBundle(source, await files.readBundle(locale), false).content,
      ),
    );
    const facts = (cv: (typeof all)[number]) => ({
      email: cv.meta.email,
      location: cv.meta.location,
      links: cv.meta.links.map((link) => link.url),
      jobs: cv.experiences.map(({ id, company, start, end, location }) => ({
        id,
        company,
        start,
        end,
        location,
      })),
    });
    expect(facts(all[1])).toEqual(facts(all[0]));
    expect(facts(all[2])).toEqual(facts(all[0]));
  });
  it("rejects unsupported locales in both route components", async () => {
    for (const page of [HomePage, CvPage, CvPrintPage, printMetadata])
      await expect(
        page({ params: Promise.resolve({ locale: "fr-FR" }) }),
      ).rejects.toThrow("NEXT_NOT_FOUND");
  });
  it("refuses rendering when publication is unavailable", async () => {
    vi.spyOn(files, "approvedCv").mockRejectedValue(
      new Error("No public approved canonical CV source"),
    );
    await expect(getPublicCv("en-US")).rejects.toThrow("No public approved");
  });
  it("does not bypass exact editorial approval at render time", async () => {
    const input = structuredClone(await files.readBundle("it-IT")) as {
      approval: unknown;
    };
    input.approval = null;
    vi.spyOn(files, "readBundle").mockResolvedValue(input);
    await expect(getPublicCv("it-IT")).rejects.toThrow(
      /need(?:s)? owner (?:review|approval)/,
    );
  });
  it("keeps the authorized software-engineer positioning and deterministic English source copy", async () => {
    const source = await files.approvedCv();
    const cv = await getPublicCv("en-US");
    expect(acceptedCv.meta.headline).toBe("Senior Software Engineer");
    expect(acceptedCv.meta.seo.title).toBe(
      `${acceptedCv.meta.name} — Senior Software Engineer`,
    );
    expect(acceptedCv.meta.seo.description).toContain(
      "Senior Software Engineer",
    );
    expect(
      acceptedCv.sections.find((section) => section.id === "summary")?.markdown,
    ).toMatch(/^Senior Software Engineer/);
    for (const term of [
      "React",
      "TypeScript",
      "Next.js",
      "frontend architecture",
    ])
      expect(acceptedCv.meta.seo.description).toContain(term);
    expect(normalizeCv(cv)).toEqual(source);
  });
  for (const [locale, messages] of [
    ["en-US", en],
    ["it-IT", itMessages],
    ["pt-BR", pt],
  ] as const) {
    it(`${locale}: public contact component announces secure new-tab LinkedIn while email stays same-tab`, async () => {
      // Contacts are unchanged approved facts; no draft professional text is rendered.
      const html = renderToStaticMarkup(
        createElement(Contacts, {
          meta: acceptedCv.meta,
          label: messages.Portfolio.contact,
          newTabLabel: messages.Portfolio.newTab,
        }),
      );
      const link = html.match(
        /<a[^>]+href="https:\/\/www\.linkedin\.com\/in\/guerra-ruy"[^>]*>[\s\S]*?<\/a>/,
      )?.[0];
      expect(link).toBeDefined();
      expect(link).toContain('target="_blank"');
      expect(link).toContain('rel="noopener noreferrer"');
      expect(visible(link!)).toContain(messages.Portfolio.newTab);
      const email = html.match(/<a[^>]+href="mailto:[^"]+"[^>]*>/)?.[0];
      expect(email).not.toContain("target=");
    });
  }
  it("escapes HTML and refuses executable or private-contact Markdown links", () => {
    const html = renderToStaticMarkup(
      createElement(Markdown, {
        text: "<script>alert(1)</script>\n\n[unsafe](javascript:alert) [phone](tel:+15555550100) [safe](https://example.com)",
      }),
    );
    expect(html).not.toContain("<script>");
    expect(html).not.toMatch(/href="(?:javascript|tel):/);
    expect(html).toContain('href="https://example.com"');
    expect(html).toContain('rel="noopener noreferrer"');
  });
});

describe("shared approved print routes", () => {
  for (const locale of locales) {
    it(`${locale}: retains every approved section and fact without compact rendering`, async () => {
      const cv = await getPublicCv(locale);
      const props = { params: Promise.resolve({ locale }) };
      const html = renderToStaticMarkup(await CvPrintPage(props));
      const normal = renderToStaticMarkup(await CvPage(props));
      expect(html).toContain(
        `data-print-template-version="${cvPrintTemplateVersion(cv)}"`,
      );
      expect(normal).not.toContain("data-print-template-version");
      expect(normal).toContain('class="profile-photo-trigger cv-photo"');
      expect(normal).toContain('aria-haspopup="dialog"');
      expect(html).toContain('class="profile-photo ');
      expect(html).not.toContain("cv-sidebar");
      expect(normal).toContain("cv-sidebar");
      for (const section of cv.sections) {
        expect(html).toContain(`id="${section.id}"`);
        expect(visible(html)).toContain(section.title);
        const visit = (node: {
          type: string;
          value?: string;
          children?: unknown[];
        }) => {
          if (node.type === "text" && node.value)
            expect(visible(html)).toContain(normalize(node.value));
          node.children?.forEach((child) => visit(child as typeof node));
        };
        visit(fromMarkdown(section.markdown));
      }
      for (const job of cv.experiences) {
        expect(visible(html)).toContain(job.company);
        expect(visible(html)).toContain(job.role);
        for (const month of [job.start, job.end]) {
          if (month === "Present") {
            expect(visible(html)).toContain(
              { "en-US": en, "it-IT": itMessages, "pt-BR": pt }[locale]
                .Portfolio.present,
            );
            continue;
          }
          expect(html).toContain(`dateTime="${month}"`);
          const date = new Intl.DateTimeFormat(locale, {
            month: "short",
            year: "numeric",
            timeZone: "UTC",
          }).format(new Date(`${month}-01T00:00:00Z`));
          expect(visible(html)).toContain(normalize(date));
        }
      }
      if (cv.meta.email)
        expect(html).toContain(`href="mailto:${cv.meta.email}"`);
      for (const link of cv.meta.links) {
        expect(html).toContain(`<strong>${link.label}:</strong>`);
        expect(visible(html)).toContain(
          `${link.label}: ${formatPrintContactUrl(link.url)}`,
        );
        expect(html).toContain(`href="${link.url}"`);
      }
      expect(html).not.toMatch(
        /tel:|sourceHash|translationHash|reviewer|needs-review|privateContact/,
      );
      const metadata = await printMetadata(props);
      const messages = { "en-US": en, "it-IT": itMessages, "pt-BR": pt }[
        locale
      ];
      expect(metadata.title).toBe(`${cv.meta.name} — ${messages.Portfolio.cv}`);
      expect(metadata.robots).toEqual({ index: false, follow: true });
    });
  }

  it("fails closed for missing publication, stale revisions, unapproved translations and synthetic private fields", async () => {
    const original = structuredClone(await files.readBundle("it-IT")) as Record<
      string,
      unknown
    >;
    const read = vi.spyOn(files, "readBundle");
    for (const mutation of [
      { sourceHash: "0".repeat(64) },
      { approval: null },
      { privateContact: { phone: "+1-202-555-0100" } },
    ]) {
      read.mockResolvedValue({ ...original, ...mutation });
      const props = { params: Promise.resolve({ locale: "it-IT" }) };
      await expect(CvPrintPage(props)).rejects.toThrow();
      await expect(printMetadata(props)).rejects.toThrow();
    }
    vi.spyOn(files, "approvedCv").mockRejectedValue(
      new Error("No public approved canonical CV source"),
    );
    await expect(
      CvPrintPage({ params: Promise.resolve({ locale: "en-US" }) }),
    ).rejects.toThrow("No public approved");
  });
});

import { chatPresentation } from "../../components/portfolio/Portfolio";
describe("RAG-06 built chat disclosures", () => {
  for (const locale of locales) {
    it.each(["gemini", "openai"])(
      "%s matches the " + locale + " privacy notice, link and network detail",
      async (name) => {
        vi.stubEnv("STATIC_CHAT_PROVIDER", name);
        try {
          const chat = { "en-US": en, "pt-BR": pt, "it-IT": itMessages }[locale]
            .Chat;
          const { chatLabels, provider } = chatPresentation(chat);
          const expected = name === "gemini" ? "Gemini" : "OpenAI",
            other = name === "gemini" ? "OpenAI" : "Gemini";
          expect(chatLabels.networkLlmDetail).toContain(expected);
          expect(chatLabels.privacyProviders).toContain(expected);
          expect(JSON.stringify(chatLabels)).not.toContain(other);
          expect(provider.name).toContain(expected);
          expect(provider.href).toContain(
            name === "gemini" ? "ai.google.dev/" : "openai.com/",
          );
          const html = renderToStaticMarkup(
            await HomePage({ params: Promise.resolve({ locale }) }),
          );
          const privacy = html
            .split('id="chat-privacy"')[1]
            .split("</section>")[0];
          expect(privacy).toContain('href="' + provider.href + '"');
          expect(privacy).toContain("Voyage AI");
          expect(privacy).toContain(expected);
          expect(privacy).not.toContain(other);
        } finally {
          vi.unstubAllEnvs();
        }
      },
    );
  }
});
