import { createElement } from "react";
import { execFileSync } from "node:child_process";
import { createTranslator } from "next-intl";
import { CourseDetail } from "../../components/courses/CoursePages";
import { getCourseLabels } from "../../lib/courses/labels";
import { parseCourse } from "../../lib/courses/parse";
import { renderToStaticMarkup } from "react-dom/server";
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import * as manifest from "../../lib/rag/manifest";
import { getPublicCourses } from "../../lib/courses/public";
import { locales } from "../../i18n/routing";
import Listing from "../../app/[locale]/courses/page";
import Detail, {
  generateStaticParams,
  generateMetadata,
} from "../../app/[locale]/courses/[slug]/page";
import Markdown from "../../components/cv/Markdown";
import en from "../../messages/en-US.json";
import itMessages from "../../messages/it-IT.json";
import pt from "../../messages/pt-BR.json";
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw Error("NEXT_NOT_FOUND");
  },
}));
vi.mock("next-intl/server", () => ({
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
    return createTranslator({ locale, messages: messages[locale][namespace] });
  },
}));
const roots: string[] = [];
afterEach(async () => {
  vi.restoreAllMocks();
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
  );
});
const slug = "ai-engineer-core-track-llm-engineering";
const acceptedCourseRevision = "121720cbfd2b1b79956f2b3fc641b5ef26565518";

async function useAcceptedCourse() {
  const root = await mkdtemp(join(tmpdir(), "digital-twin-course-baseline-"));
  roots.push(root);
  await mkdir(join(root, "content/courses"), { recursive: true });
  for (const path of [
    "content/sources.yaml",
    "content/cv.md",
    `content/courses/${slug}.md`,
  ])
    await writeFile(
      join(root, path),
      execFileSync("git", ["show", `${acceptedCourseRevision}:${path}`]),
    );
  const resolve = manifest.resolvePublicSources;
  vi.spyOn(manifest, "resolvePublicSources").mockImplementation(() =>
    resolve(root),
  );
}

for (const locale of locales)
  it(`${locale}: approved listing/detail, eight ordered stable anchors, source facts and honest empty states`, async () => {
    await useAcceptedCourse();
    const [course] = await getPublicCourses();
    const list = renderToStaticMarkup(
      await Listing({ params: Promise.resolve({ locale }) }),
    );
    const detail = renderToStaticMarkup(
      await Detail({ params: Promise.resolve({ locale, slug }) }),
    );
    expect(list).toContain(course.meta.title);
    expect(list).toContain(`href="/${locale}/courses/${slug}"`);
    expect(list).toContain(course.meta.certificateUrl);
    expect(list).toContain(
      new Intl.NumberFormat(locale, {
        style: "unit",
        unit: "hour",
        unitDisplay: "short",
      }).format(33.5),
    );
    expect(list).toContain(
      (await getCourseLabels(locale)).progressSummary(8, 8),
    );
    expect(detail.match(/<h1[ >]/g)).toHaveLength(1);
    expect(detail).toContain('dateTime="2026-10-08"');
    const labels = { "en-US": en, "it-IT": itMessages, "pt-BR": pt }[locale];
    expect(detail).not.toContain('id="exercises"');
    expect(detail).not.toContain('href="#exercises"');
    expect(detail).not.toContain(labels.Courses.exercises);
    expect(detail).not.toContain("as confirmed by the owner");
    expect(detail).toContain(
      "Completed on October 8, 2026. Udemy completion certificate: 33.5 hours.",
    );
    expect(detail.split(labels.Courses.progressNote)).toHaveLength(2);
    expect(detail).toContain(
      (await getCourseLabels(locale)).progressSummary(8, 8),
    );
    expect(detail).toContain(labels.Courses.progressNote);
    expect(
      detail.match(new RegExp(labels.Courses.completed, "g"))!.length,
    ).toBeGreaterThanOrEqual(8);
    expect(detail).not.toContain('id="notes"');
    expect(detail).toContain('lang="en-US"');
    expect(course.modules).toHaveLength(8);
    let previous = -1;
    for (const item of course.modules) {
      const pos = detail.indexOf(`id="${item.id}"`);
      expect(pos).toBeGreaterThan(previous);
      previous = pos;
      expect(detail).toContain(`href="#${item.id}"`);
      expect(detail).toContain(item.markdown.replace(/^[- ]+/, "").trim());
      expect(list).not.toContain(`#${item.id}`);
    }
    for (const html of [detail, list]) {
      const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
      expect(new Set(ids).size).toBe(ids.length);
      for (const match of html.matchAll(/href="#([^"]+)"/g))
        expect(ids).toContain(match[1]);
    }
    const certificate = detail.match(
      /<a[^>]+href="https:\/\/ude.my\/[^>]+>/,
    )?.[0];
    expect(certificate).toContain(course.meta.certificateUrl);
    expect(certificate).toContain('target="_blank"');
    expect(certificate).toContain('rel="noopener noreferrer"');
    expect(
      (await generateMetadata({ params: Promise.resolve({ locale, slug }) }))
        .alternates?.canonical,
    ).toBe(`/${locale}/courses/${slug}`);
    expect(await generateStaticParams()).toEqual([{ slug }]);
  });
it("the current static route inventory matches every approved course", async () => {
  expect(await generateStaticParams()).toEqual(
    (await getPublicCourses()).map(({ meta }) => ({ slug: meta.slug })),
  );
});
for (const slug of [
  "missing",
  "_template",
  "../cv",
  "%2e%2e",
  "Invalid",
  "synthetic-course",
])
  it(`404 for unauthorized slug ${slug}`, async () => {
    await expect(
      Detail({ params: Promise.resolve({ locale: "en-US", slug }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
  });
it("404 for unsupported locale", async () => {
  await expect(
    Listing({ params: Promise.resolve({ locale: "fr-FR" }) }),
  ).rejects.toThrow("NEXT_NOT_FOUND");
  await expect(
    Detail({ params: Promise.resolve({ locale: "fr-FR", slug }) }),
  ).rejects.toThrow("NEXT_NOT_FOUND");
});
for (const [visibility, status] of [
  ["public", "draft"],
  ["private", "approved"],
  ["public", "revoked"],
  ["private", "draft"],
  ["private", "revoked"],
  ["public", "approved"],
])
  it(`routes/static params respect synthetic manifest ${visibility}/${status}`, async () => {
    const root = await mkdtemp(join(tmpdir(), "digital-twin-m008-"));
    roots.push(root);
    await mkdir(join(root, "content/courses"), { recursive: true });
    await writeFile(
      join(root, "content/courses/synthetic-course.md"),
      (await readFile("tests/fixtures/courses/valid.md", "utf8"))
        .replace("learningStatus: planned", "learningStatus: in_progress")
        .replace("status: not_started", "status: in_progress")
        .replace(
          "[]",
          "- id: synthetic-exercise\n  moduleId: module-example\n  description: SYNTHETIC APPROVED PRACTICE\n  completionConfirmed: true\n  evidenceUrl: https://example.com/evidence",
        ),
    );
    await writeFile(
      join(root, "content/courses/_template.md"),
      "DO NOT LEAK TEMPLATE",
    );
    await writeFile(
      join(root, "content/courses/unregistered.md"),
      "DO NOT LEAK UNREGISTERED",
    );
    await writeFile(
      join(root, "content/sources.yaml"),
      JSON.stringify({
        sources: [
          {
            id: "course-synthetic",
            source_type: "course",
            path: "content/courses/synthetic-course.md",
            visibility,
            status,
          },
        ],
      }),
    );
    const resolve = manifest.resolvePublicSources;
    vi.spyOn(manifest, "resolvePublicSources").mockImplementation(() =>
      resolve(root),
    );
    const approved = visibility === "public" && status === "approved";
    expect(await generateStaticParams()).toEqual(
      approved ? [{ slug: "synthetic-course" }] : [],
    );
    const html = renderToStaticMarkup(
      await Listing({ params: Promise.resolve({ locale: "en-US" }) }),
    );
    expect(html.includes("Synthetic course fixture")).toBe(approved);
    expect(html).not.toContain("DO NOT LEAK");
    if (approved)
      expect(
        renderToStaticMarkup(
          await Detail({
            params: Promise.resolve({
              locale: "en-US",
              slug: "synthetic-course",
            }),
          }),
        ),
      ).toContain("SYNTHETIC APPROVED PRACTICE");
    else
      await expect(
        Detail({
          params: Promise.resolve({
            locale: "en-US",
            slug: "synthetic-course",
          }),
        }),
      ).rejects.toThrow("NEXT_NOT_FOUND");
    for (const denied of ["unregistered", "_template"])
      await expect(
        Detail({ params: Promise.resolve({ locale: "en-US", slug: denied }) }),
      ).rejects.toThrow("NEXT_NOT_FOUND");
  });
it("missing registered document fails closed before routes or output", async () => {
  vi.spyOn(manifest, "resolvePublicSources").mockRejectedValue(
    Error("Missing registered source"),
  );
  await expect(generateStaticParams()).rejects.toThrow(
    "Missing registered source",
  );
  await expect(
    Listing({ params: Promise.resolve({ locale: "en-US" }) }),
  ).rejects.toThrow("Missing registered source");
});
it.each([
  "<script>alert(1)</script>",
  "<img src=x onerror=alert(1)>",
  "[bad](javascript:alert%281%29)",
  "[bad](data:text/html,boom)",
  "[bad](tel:+15555550100)",
  "[bad][x]\n\n[x]: javascript:alert",
  "[bad](https://user:pass@example.com)",
])("never emits executable markup or unsafe href: %s", (text) => {
  const html = renderToStaticMarkup(createElement(Markdown, { text }));
  expect(html).not.toMatch(
    /<script|<img|<[^>]+\sonerror=|href="(?:javascript|data|tel):|href="https:\/\/user:/,
  );
});
it("preserves supported formatting, reference links and only existing local anchors", () => {
  const html = renderToStaticMarkup(
    createElement(Markdown, {
      text: "**Bold** *emphasis* `code`\n\n> Quote\n\n1. Item\n\n```js\n<safe>\n```\n\n[good](#module-example) [missing](#unknown) [reference][x]\n\n[x]: https://example.com",
      anchorIds: ["module-example"],
      newTabLabel: "Opens in a new tab",
    }),
  );
  for (const fragment of [
    "<strong>",
    "<em>",
    "<code>",
    "<blockquote>",
    "<ol",
    "<pre>",
    "&lt;safe&gt;",
    'href="#module-example"',
    'href="https://example.com"',
    'target="_blank"',
  ])
    expect(html).toContain(fragment);
  expect(html).not.toContain('href="#unknown"');
});

for (const locale of locales) {
  for (const state of ["planned", "in_progress"] as const) {
    it(`${locale}: derives incomplete module counts from validated ${state} data`, async () => {
      let input = await readFile("tests/fixtures/courses/valid.md", "utf8");
      input = input
        .replace(
          "## Progress {#progress}",
          "### Second synthetic module {#second-module}\n\n- Synthetic topic.\n\n## Progress {#progress}",
        )
        .replace(
          "  startedAt: null\n  completedAt: null\n```",
          "  startedAt: null\n  completedAt: null\n- moduleId: second-module\n  status: not_started\n```",
        );
      if (state === "in_progress")
        input = input
          .replace("learningStatus: planned", "learningStatus: in_progress")
          .replace(
            "status: not_started",
            "status: completed\n  completionConfirmed: true\n  completionEvidence: Synthetic completion confirmation",
          );
      input = input.replace(
        "# Overview {#overview}",
        "# Overview {#overview}\n\n[Unavailable evidence](#exercises)",
      );
      const course = parseCourse(input);
      const labels = await getCourseLabels(locale);
      const html = renderToStaticMarkup(
        createElement(CourseDetail, { course, locale, labels }),
      );
      expect(html).toContain(
        labels.progressSummary(state === "planned" ? 0 : 1, 2),
      );
      expect(html).toContain(labels[state]);
      expect(html).not.toContain(labels.progressSummary(2, 2));
      expect(html).not.toContain('id="exercises"');
      expect(html).not.toContain('href="#exercises"');
    });
  }
}
