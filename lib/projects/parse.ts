import { createHash } from "node:crypto";
import {
  fail,
  normalizedSource,
  plain,
  readYaml,
  safeMarkdown,
} from "../content/validation.ts";
import { canonicalJson } from "../cv/normalize.ts";
import {
  presentationIds,
  projectLocales,
  projectMetaSchema,
  type ProjectDocument,
} from "./schema.ts";

type ProjectLocale = (typeof projectLocales)[number];

export function projectFields({ meta, sections }: ProjectDocument) {
  return {
    ...Object.fromEntries(
      sections.flatMap(({ id, title, markdown }) => [
        [`section.${id}.title`, title],
        [`section.${id}.markdown`, markdown],
      ]),
    ),
    ...Object.fromEntries(
      meta.architecture.map((value, i) => [`architecture.${i}`, value]),
    ),
    ...Object.fromEntries(
      meta.screenshots.map(({ file, alt }) => [`screenshot.${file}`, alt]),
    ),
    provenance: meta.provenance,
  };
}

export function projectTextHash(value: string) {
  return createHash("sha256").update(canonicalJson(value)).digest("hex");
}

/** Published link/media destinations are declared in the metadata, never inside prose. */
function projectMarkdown(markdown: string) {
  const tree = safeMarkdown(markdown, 0);
  function check(node: { type: string; children?: unknown[] }) {
    if (
      [
        "heading",
        "code",
        "image",
        "imageReference",
        "link",
        "linkReference",
        "definition",
      ].includes(node.type)
    )
      fail(
        1,
        "project.markdown",
        "Use prose or lists and declare links and images in metadata.",
      );
    node.children?.forEach((item) => check(item as typeof node));
  }
  check(tree);
}

export function readProjectDraft(input: string): ProjectDocument {
  const lines = normalizedSource(input).split("\n");
  const end = lines.indexOf("---", 1);
  if (lines[0] !== "---" || end < 0)
    fail(1, "project.meta", "Expected YAML frontmatter.");
  const meta = readYaml(
    lines.slice(1, end).join("\n"),
    projectMetaSchema,
    1,
    "project.meta",
  );
  const markdown = lines.slice(end + 1).join("\n");
  const nodes = safeMarkdown(markdown, end + 1).children;
  const headings = nodes.filter((node) => node.type === "heading");
  if (nodes[0]?.type !== "heading" || headings.length <= presentationIds.length)
    fail(
      1,
      "project.sections",
      "Provide the presentation sections and the technical evidence.",
    );
  const sections = headings.map((node, order) => {
    const matched = /^(.*?)\s+\{#([a-z][a-z0-9]*(?:-[a-z0-9]+)*)\}$/.exec(
      plain(node),
    );
    const expected = presentationIds[order];
    if (
      !matched?.[1].trim() ||
      node.depth !== 2 ||
      (expected
        ? matched[2] !== expected
        : !matched[2].startsWith("technical-"))
    )
      fail(
        node.position!.start.line,
        "project.sections",
        "Provide ordered presentation headings followed by stable technical headings.",
      );
    const body = markdown
      .slice(
        node.position!.end.offset!,
        headings[order + 1]?.position!.start.offset,
      )
      .replace(/^\n+|\n+$/g, "");
    if (!body.trim())
      fail(1, "project.sections", "Project sections must have a body.");
    projectMarkdown(body);
    return { id: matched[2], title: matched[1], markdown: body, order };
  });
  const technical = sections.slice(presentationIds.length);
  if (
    new Set(sections.map(({ id }) => id)).size !== sections.length ||
    new Set(meta.screenshots.map(({ file }) => file)).size !==
      meta.screenshots.length ||
    Object.keys(meta.claims).length !== technical.length ||
    !technical.every(({ id }) => Object.hasOwn(meta.claims, id))
  )
    fail(
      1,
      "project.sections",
      "Project sections and media require unique IDs and one status per technical section.",
    );
  return { meta, sections };
}

export function parseProject(input: string): ProjectDocument {
  const { meta, sections } = readProjectDraft(input);
  const fields = projectFields({ meta, sections });
  for (const locale of projectLocales) {
    const translations = meta.translations[locale];
    if (locale === meta.sourceLocale) {
      if (translations)
        fail(
          1,
          "project.translations",
          "The source locale uses canonical project text.",
        );
      continue;
    }
    if (
      !translations ||
      Object.keys(translations).length !== Object.keys(fields).length
    )
      fail(
        1,
        "project.translations",
        "Each derived locale must cover every project field.",
      );
    for (const [key, source] of Object.entries(fields)) {
      if (translations[key]?.sourceTextHash !== projectTextHash(source))
        fail(
          1,
          "project.translations",
          "A translated project field is missing or stale.",
        );
      if (key.endsWith(".markdown")) projectMarkdown(translations[key].text);
    }
  }
  return { meta, sections };
}

export function localizeProject(
  project: ProjectDocument,
  locale: ProjectLocale,
) {
  const { meta, sections } = project;
  const text = (key: string, fallback: string) =>
    meta.translations[locale]?.[key]?.text ?? fallback;
  return {
    meta: {
      id: meta.id,
      slug: meta.slug,
      title: meta.title,
      stack: meta.stack,
      demoUrl: meta.demoUrl,
      sourceCodeUrl: meta.sourceCodeUrl,
      claims: meta.claims,
      provenance: text("provenance", meta.provenance),
      architecture: meta.architecture.map((value, i) =>
        text(`architecture.${i}`, value),
      ),
      screenshots: meta.screenshots.map((image) => ({
        ...image,
        alt: text(`screenshot.${image.file}`, image.alt),
      })),
    },
    sections: sections.map((section) => ({
      ...section,
      title: text(`section.${section.id}.title`, section.title),
      markdown: text(`section.${section.id}.markdown`, section.markdown),
    })),
  };
}
export type LocalizedProject = ReturnType<typeof localizeProject>;
