import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse as yaml, stringify } from "yaml";
import { describe, expect, it } from "vitest";
import { arrangeProjectCards } from "../../lib/projects/featured";
import { cvPrintTemplateVersion } from "../../lib/cv/print-template";
import {
  assertCvProjectSelection,
  parseManifest,
  resolvePublicSources,
} from "../../lib/rag/manifest";
import {
  localizeProject,
  parseProject,
  projectFields,
  projectTextHash,
  readProjectDraft,
} from "../../lib/projects/parse";
import { isPublicPageSuffix } from "../../i18n/public-route";
import { parseCv } from "../../lib/cv/parse";
import { readFile } from "node:fs/promises";

function source() {
  const meta = {
    schemaVersion: 1,
    id: "project-fixture",
    slug: "fixture",
    title: "Synthetic fixture",
    sourceLocale: "en-US",
    stack: ["TypeScript"],
    provenance: "Synthetic evidence.",
    screenshots: [],
    architecture: ["Request", "Worker"],
    claims: { "technical-retry": "implemented" },
    translations: {} as Record<string, unknown>,
  };
  const sections = [
    "overview",
    "problem",
    "functionality",
    "decision",
    "challenge",
    "technical-retry",
  ];
  const body = sections
    .map((id) => `## ${id} {#${id}}\n\nSynthetic ${id} evidence.`)
    .join("\n\n");
  const assemble = () => `---\n${stringify(meta)}---\n\n${body}\n`;
  const fields = projectFields(readProjectDraft(assemble()));
  for (const locale of ["it-IT", "pt-BR"]) {
    meta.translations[locale] = Object.fromEntries(
      Object.entries(fields).map(([field, text]) => [
        field,
        { sourceTextHash: projectTextHash(text), text: `${locale} ${text}` },
      ]),
    );
  }
  return assemble();
}

const registration = {
  id: "project-fixture",
  source_type: "project",
  path: "content/projects/fixture.md",
  visibility: "public",
  status: "approved",
};

describe("homepage feature selection", () => {
  const project = localizeProject(parseProject(source()), "en-US");
  const cards = ["first", "chosen", "last"].map((id) => ({
    ...project,
    meta: { ...project.meta, id },
  }));
  it("features only the selected ID without changing the source order or promoting a later addition", () => {
    const order = cards.map((p) => p.meta.id);
    for (const list of [cards.slice(0, 2), cards]) {
      const arranged = arrangeProjectCards(list, "chosen");
      expect(arranged[0]).toEqual({ project: cards[1], featured: true });
      expect(arranged.slice(1)).toEqual(
        list
          .filter((p) => p !== cards[1])
          .map((project) => ({ project, featured: false })),
      );
    }
    expect(cards.map((p) => p.meta.id)).toEqual(order);
    expect(arrangeProjectCards(cards, "first")[0].project).toBe(cards[0]);
  });
  it("uses the ordinary grid for a cleared or unavailable selection", () => {
    const remaining = [cards[0], cards[2]];
    for (const id of [null, "chosen"]) {
      expect(arrangeProjectCards(remaining, id)).toEqual(
        remaining.map((project) => ({ project, featured: false })),
      );
    }
    expect(arrangeProjectCards([], "chosen")).toEqual([]);
  });
});

describe("curated project boundaries", () => {
  it("binds translated fields to their canonical technical section", () => {
    const original = source();
    expect(
      localizeProject(parseProject(original), "it-IT").sections.at(-1),
    ).toMatchObject({
      id: "technical-retry",
      markdown: "it-IT Synthetic technical-retry evidence.",
    });
    const changed = original.replace(
      /\nSynthetic technical-retry evidence\.\n$/,
      "\nChanged evidence.\n",
    );
    expect(() => parseProject(changed)).toThrow();
    const [opening, frontmatter, ...body] = original.split(/^---$/m);
    const invalid = yaml(frontmatter);
    invalid.demoUrl = "javascript:alert(1)";
    expect(() =>
      parseProject([opening, stringify(invalid), ...body].join("---\n")),
    ).toThrow();
  });

  it("keeps all project discovery conditional on the publication manifest", async () => {
    const root = await mkdtemp(join(tmpdir(), "m3-project-test-"));
    try {
      await mkdir(join(root, "content/projects"), { recursive: true });
      await writeFile(join(root, registration.path), source());
      for (const status of ["draft", "revoked", "approved"]) {
        await writeFile(
          join(root, "content/sources.yaml"),
          stringify({ sources: [{ ...registration, status }] }),
        );
        const slugs = (await resolvePublicSources(root)).flatMap(
          ({ document }) =>
            "claims" in document.meta ? [document.meta.slug] : [],
        );
        expect(slugs).toEqual(status === "approved" ? ["fixture"] : []);
        expect(isPublicPageSuffix("/projects/fixture", [], slugs)).toBe(
          status === "approved",
        );
      }
    } finally {
      await rm(root, { force: true, recursive: true });
    }
  });

  it("only updates PDF template identity when the canonical CV selects a project", async () => {
    const before = await readFile(
      new URL("../fixtures/cv/valid.md", import.meta.url),
      "utf8",
    );
    const cv = parseCv(before);
    assertCvProjectSelection(cv, []);
    expect(cvPrintTemplateVersion(cv)).toBe(9);
    const selected = parseCv(
      before +
        "\n## Selected Personal Projects {#projects}\n\n### Synthetic fixture {#projects-fixture}\n\nA synthetic project summary. TypeScript.\n",
    );
    expect(() => assertCvProjectSelection(selected, [])).toThrow();
    assertCvProjectSelection(
      selected,
      parseManifest(stringify({ sources: [registration] })).sources,
    );
    expect(cvPrintTemplateVersion(selected)).toBe(10);
    expect(selected.contentHash).not.toBe(cv.contentHash);
  });
});
