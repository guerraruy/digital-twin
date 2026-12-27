import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { it, expect } from "vitest";
import { stringify } from "yaml";
import { parseCv } from "../../lib/cv/parse";
import { cvPrintTemplateVersion } from "../../lib/cv/print-template";
import { parseCourse } from "../../lib/courses/parse";
import {
  assertCvCourseSelection,
  type SourceEntry,
} from "../../lib/rag/manifest";
import { localizedPdfEvidence } from "../../scripts/lib/pdf-inputs";
import { pdfInputHash } from "../../lib/cv/pdf";
import { generateBundle, validateBundle } from "../../lib/cv/localize";
import CvDocument from "../../components/cv/CvDocument";
import en from "../../messages/en-US.json";
import itMessages from "../../messages/it-IT.json";
import pt from "../../messages/pt-BR.json";

const raw =
  readFileSync("tests/fixtures/cv/valid.md", "utf8") +
  "\n## Languages {#languages}\n\nExample\n";
const course = parseCourse(
  readFileSync("tests/fixtures/courses/valid.md", "utf8"),
);
const { id, title, provider, slug } = course.meta;
const pin = {
  id,
  title,
  provider,
  completedAt: "2026-01-10",
  certificateUrl: "https://example.test/completed",
};
const selected = (items = [pin]) =>
  parseCv(
    raw.replace(
      "schemaVersion:",
      stringify({ selectedCourses: items }) + "schemaVersion:",
    ) + "\n## Professional Development {#certifications}\n",
  );
const entry: SourceEntry = {
  source_type: "course",
  id,
  path: `content/courses/${slug}.md`,
  visibility: "public",
  status: "approved",
};
const complete = {
  ...course,
  meta: {
    ...course.meta,
    ...pin,
    learningStatus: "completed" as const,
    completionConfirmed: true as const,
    completionEvidence: "Synthetic confirmation",
  },
};

it("requires selection, authority, confirmed completion and the exact certificate projection", () => {
  expect(() =>
    assertCvCourseSelection(selected(), [entry], [complete]),
  ).not.toThrow();
  expect(() =>
    assertCvCourseSelection(selected(), [entry], [course]),
  ).toThrow();
  expect(() => assertCvCourseSelection(selected(), [entry], [])).toThrow();
  for (const patch of [
    { status: "revoked" },
    { visibility: "private" },
    { status: "draft" },
    { id: "another" },
  ] as const)
    expect(() =>
      assertCvCourseSelection(selected(), [{ ...entry, ...patch }], [complete]),
    ).toThrow();
  for (const patch of [
    { completionConfirmed: undefined },
    { certificateUrl: null },
    { certificateUrl: "https://example.test/other" },
    { title: "Another title" },
    { completedAt: "2026-01-11" },
    { provider: "Another" },
  ])
    expect(() =>
      assertCvCourseSelection(
        selected(),
        [entry],
        [
          {
            ...complete,
            meta: { ...complete.meta, ...patch },
          } as typeof course,
        ],
      ),
    ).toThrow();
});

it("rejects duplicate IDs, unsafe links, stale translations and reversed chronology", () => {
  const newer = {
    ...pin,
    id: "another",
    completedAt: "2026-02-01",
    certificateUrl: "https://example.test/newer",
  };
  expect(() => selected([newer, pin])).not.toThrow();
  expect(() => selected([pin, newer])).toThrow();
  expect(() => selected([pin, { ...newer, id: pin.id }])).toThrow();
  expect(() =>
    selected([{ ...pin, certificateUrl: "javascript:void(0)" }]),
  ).toThrow();
  const draft = generateBundle(selected(), "en-US");
  draft.content.meta.selectedCourses![0].title = "Invented title";
  expect(() => validateBundle(selected(), draft)).toThrow();
});

it("binds changed links to new PDF inputs without changing unselected CVs", () => {
  const fingerprint = (cv: ReturnType<typeof parseCv>) =>
    pdfInputHash({
      sourceHash: cv.contentHash,
      translationHash: generateBundle(cv, "en-US").translationHash,
      locale: "en-US",
      printTemplateVersion: cvPrintTemplateVersion(cv),
    });
  expect(cvPrintTemplateVersion(parseCv(raw))).toBe(9);
  expect(cvPrintTemplateVersion(selected())).toBe(11);
  expect(fingerprint(selected())).not.toBe(
    fingerprint(
      selected([
        { ...pin, certificateUrl: "https://example.test/replacement" },
      ]),
    ),
  );
});

it.each([
  ["en-US", en],
  ["pt-BR", pt],
  ["it-IT", itMessages],
] as const)(
  "%s links in both views and requires the precise annotation",
  (locale, messages) => {
    const labels = {
      ...messages.Portfolio,
      certificate: messages.Courses.certificate,
    };
    const cv = selected();
    for (const variant of ["screen", "print"] as const) {
      const html = renderToStaticMarkup(
        createElement(CvDocument, { cv, labels, variant, locale }),
      );
      expect(html.indexOf('id="education"')).toBeLessThan(
        html.indexOf('id="certifications"'),
      );
      expect(html.indexOf('id="certifications"')).toBeLessThan(
        html.indexOf('id="languages"'),
      );
      expect(html).toContain(
        `href="${pin.certificateUrl}" aria-label="${labels.certificate} — ${title}"`,
      );
      expect(html).toContain("2026");
      expect(html).toContain(provider);
      if (variant === "screen")
        expect(html).toContain('href="#certifications"');
      expect(
        renderToStaticMarkup(
          createElement(CvDocument, {
            cv: parseCv(raw),
            labels,
            variant,
            locale,
          }),
        ),
      ).not.toContain(pin.certificateUrl);
    }
    const evidence = localizedPdfEvidence(
      cv,
      locale,
      labels.present,
      labels.certificate,
    );
    expect(evidence.allowedUris).toContain(pin.certificateUrl);
    expect(evidence.requiredUris).toContain(pin.certificateUrl);
    expect(evidence.expectedText).toContain(title);
    expect(evidence.expectedText).toContain(
      `${provider} · 2026 · ${labels.certificate}`,
    );
  },
);
