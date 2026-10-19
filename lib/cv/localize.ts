import { createHash } from "node:crypto";
import { fromMarkdown } from "mdast-util-from-markdown";
import { safeMarkdown } from "../content/validation.ts";
import { canonicalJson } from "./normalize.ts";
import type { CvContent, CvDocument } from "./schema.ts";
import {
  translationBundleSchema,
  type CvLocale,
  type TranslationBundle,
  type TranslationField,
} from "./translation-schema.ts";

export class TranslationValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TranslationValidationError";
  }
}
function requireValid(condition: unknown, message: string): asserts condition {
  if (!condition) throw new TranslationValidationError(message);
}

export function translationDigest(value: unknown): string {
  return createHash("sha256")
    .update(canonicalJson(value), "utf8")
    .digest("hex");
}

/** Stable section IDs own prose; link URL hashes own labels independently of order. */
export function sourceFields(cv: CvDocument): Record<string, string> {
  const fields: Record<string, string> = {
    "meta.headline": cv.meta.headline,
    "meta.seo.title": cv.meta.seo.title,
    "meta.seo.description": cv.meta.seo.description,
  };
  if (cv.meta.availability) fields["meta.availability"] = cv.meta.availability;
  for (const link of cv.meta.links)
    fields[`link-${translationDigest(link.url)}.label`] = link.label;
  for (const section of cv.sections) {
    fields[`${section.id}.title`] = section.title;
    if (section.markdown.trim())
      fields[`${section.id}.body`] = section.markdown;
  }
  for (const experience of cv.experiences)
    fields[`${experience.id}.role`] = experience.role;
  return fields;
}

type Node = {
  type: string;
  value?: string;
  alt?: string | null;
  children?: Node[];
  position?: unknown;
};
function plain(node: Node): string {
  if (node.type === "image") return node.alt ?? "";
  if (node.type === "break") return "\n";
  if (node.value !== undefined) return node.value;
  return (node.children ?? [])
    .map(plain)
    .join(
      ["root", "list", "listItem", "blockquote"].includes(node.type)
        ? "\n"
        : "",
    );
}

/** Keep Markdown node order, counts, formatting, links and code; ignore prose/offsets. */
function structure(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(structure);
  if (value && typeof value === "object") {
    const node = value as Node;
    return Object.fromEntries(
      Object.entries(value)
        .filter(
          ([key]) =>
            key !== "position" &&
            !(key === "value" && node.type === "text") &&
            key !== "alt",
        )
        .map(([key, item]) => [key, structure(item)]),
    );
  }
  return value;
}

// Exact spellings from the canonical CV; only terms present in a field are locked.
// This lexical guard supplements editorial review, never proves semantic parity.
const namedTerms = [
  "React",
  "Next.js",
  "Redux",
  "RTK Query",
  "Context API",
  "Hooks",
  "JavaScript",
  "TypeScript",
  "Material UI",
  "styled-components",
  "CSS",
  "SCSS",
  "REST",
  "GraphQL",
  "React Testing Library",
  "Testing Library",
  "Git",
  "GitHub",
  "VS Code",
  "Cursor",
  "Claude Code",
  "Node.js",
  "Express",
  "Socket.io",
  "MongoDB",
  "SQL Server",
  "LinkedIn",
  "ES6+",
  "Scrum",
  "S2 System",
  "Discount Tire",
  "Accessories",
  "Staggered Wheels",
  "UNICAMP",
  "Universidade Estadual de Campinas",
];
function occurrences(text: string, term: string): number {
  // Boundaries avoid counting Git inside GitHub, or REST inside unrelated words.
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return [
    ...text.matchAll(
      new RegExp(`(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])`, "gu"),
    ),
  ].length;
}
function validateText(source: string, text: string, cv: CvDocument) {
  const terms = new Set([
    ...namedTerms,
    cv.meta.name,
    ...cv.experiences.map((item) => item.company),
  ]);
  for (const term of terms)
    requireValid(
      occurrences(source, term) === occurrences(text, term),
      "Protected name or technology changed",
    );
  const termOrder = (value: string) =>
    [...terms]
      .flatMap((term) => {
        const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return [
          ...value.matchAll(
            new RegExp(
              `(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])`,
              "gu",
            ),
          ),
        ].map((match) => ({ term, offset: match.index }));
      })
      .sort((a, b) => a.offset - b.offset || b.term.length - a.term.length)
      .map(({ term }) => term);
  requireValid(
    canonicalJson(termOrder(source)) === canonicalJson(termOrder(text)),
    "Protected name or technology order changed",
  );
  const numbers = (value: string) =>
    [...value.matchAll(/\d+(?:[.,]\d+)*(?:\+)?/g)].map((item) => item[0]);
  requireValid(
    canonicalJson(numbers(source)) === canonicalJson(numbers(text)),
    "Protected numeric values or their order changed",
  );
  const contacts = (value: string) =>
    value.match(/https?:\/\/[^\s)]+|[\w.+-]+@[\w.-]+\.[a-z]+/gi) ?? [];
  requireValid(
    canonicalJson(contacts(source)) === canonicalJson(contacts(text)),
    "Protected contact or URL changed",
  );
  requireValid(
    !/(?:\b(?:tel|sms):|\+\d[\d ().-]{7,}\d)/i.test(text),
    "Prohibited contact pattern in translation",
  );
  try {
    const original = safeMarkdown(source, 0);
    const translated = safeMarkdown(text, 0);
    requireValid(
      canonicalJson(structure(original)) ===
        canonicalJson(structure(translated)),
      "Translated Markdown structure or destinations changed",
    );
  } catch (error) {
    if (error instanceof TranslationValidationError) throw error;
    throw new TranslationValidationError("Unsafe translated Markdown");
  }
}

/** Materialize all duplicated canonical views from the same stable field values. */
export function localizeContent(
  cv: CvDocument,
  fields: Record<string, TranslationField>,
): CvContent {
  const content: CvContent = structuredClone({
    meta: cv.meta,
    sections: cv.sections,
    experiences: cv.experiences,
    skills: cv.skills,
    projects: cv.projects,
  });
  const text = (key: string) => fields[key].text;
  content.meta.headline = text("meta.headline");
  content.meta.seo = {
    title: text("meta.seo.title"),
    description: text("meta.seo.description"),
  };
  if (cv.meta.availability)
    content.meta.availability = text("meta.availability");
  content.meta.links = cv.meta.links.map((link) => ({
    ...link,
    label: text(`link-${translationDigest(link.url)}.label`),
  }));
  content.sections = cv.sections.map((section) => {
    const markdown = section.markdown.trim()
      ? text(`${section.id}.body`)
      : section.markdown;
    return {
      ...section,
      title: text(`${section.id}.title`),
      markdown,
      plainText: plain(fromMarkdown(markdown)),
    };
  });
  content.experiences = cv.experiences.map((experience) => {
    const section = content.sections.find((item) => item.id === experience.id)!;
    return {
      ...experience,
      role: text(`${experience.id}.role`),
      markdown: section.markdown,
      plainText: section.plainText,
    };
  });
  for (const group of ["skills", "projects"] as const)
    content[group] = cv[group].map((item) => {
      const section = content.sections.find(
        (section) => section.id === item.id,
      )!;
      return {
        id: item.id,
        title: section.title,
        markdown: section.markdown,
        plainText: section.plainText,
      };
    });
  return content;
}

/** Review/status metadata never substitutes for content hashes or self-hashes itself. */
export function bundleTranslationHash(bundle: TranslationBundle): string {
  return translationDigest({
    schemaVersion: bundle.schemaVersion,
    generatorVersion: bundle.generatorVersion,
    sourceLocale: bundle.sourceLocale,
    locale: bundle.locale,
    sourceHash: bundle.sourceHash,
    translator: bundle.translator,
    fields: Object.fromEntries(
      Object.entries(bundle.fields).map(([key, field]) => [
        key,
        { sourceTextHash: field.sourceTextHash, text: field.text },
      ]),
    ),
    content: bundle.content,
  });
}

export function parseTranslationBundle(input: unknown): TranslationBundle {
  const result = translationBundleSchema.safeParse(input);
  requireValid(result.success, "Invalid translation bundle schema");
  return result.data;
}

export function validateBundle(
  cv: CvDocument,
  input: unknown,
  requireApproval = true,
): TranslationBundle {
  const bundle = parseTranslationBundle(input);
  requireValid(
    bundle.translator.method !== "assistant-draft" ||
      bundle.translator.promptVersion,
    "Assistant draft must record its prompt version",
  );
  requireValid(
    bundle.sourceLocale === cv.meta.sourceLocale &&
      bundle.sourceHash === cv.contentHash,
    "Stale translation source revision",
  );
  const expected = sourceFields(cv);
  requireValid(
    canonicalJson(Object.keys(bundle.fields).sort()) ===
      canonicalJson(Object.keys(expected).sort()),
    "Missing or extra translation fields",
  );
  for (const [key, source] of Object.entries(expected)) {
    const field = bundle.fields[key];
    requireValid(
      field.sourceTextHash === translationDigest(source),
      "Stale source text fingerprint",
    );
    validateText(source, field.text, cv);
    if (bundle.locale === cv.meta.sourceLocale) {
      requireValid(
        field.text === source &&
          field.status === "reviewed" &&
          field.review === null,
        "Canonical bundle must be an exact deterministic source copy",
      );
    } else if (field.status === "reviewed") {
      requireValid(
        field.review?.sourceTextHash === field.sourceTextHash &&
          field.review?.textHash === translationDigest(field.text),
        "Field review does not match its exact revision",
      );
    } else {
      requireValid(
        field.review === null,
        "Unreviewed field must not claim review evidence",
      );
    }
  }
  requireValid(
    canonicalJson(bundle.content) ===
      canonicalJson(localizeContent(cv, bundle.fields)),
    "Derived content or protected canonical facts changed",
  );
  requireValid(
    bundle.translationHash === bundleTranslationHash(bundle),
    "Translation fingerprint mismatch",
  );
  if (bundle.locale === cv.meta.sourceLocale) {
    requireValid(
      bundle.translator.method === "canonical-copy" &&
        bundle.translator.version === "1" &&
        !bundle.translator.promptVersion &&
        bundle.approval === null,
      "Canonical copy must not claim translation approval",
    );
  } else {
    requireValid(
      bundle.translator.method !== "canonical-copy",
      "Translated bundle cannot claim canonical-copy provenance",
    );
    if (bundle.approval) {
      requireValid(
        bundle.approval.sourceHash === bundle.sourceHash &&
          bundle.approval.translationHash === bundle.translationHash,
        "Owner approval does not match exact source and translation revisions",
      );
      requireValid(
        Object.values(bundle.fields).every(
          (field) => field.status === "reviewed",
        ),
        "Owner approval cannot coexist with unreviewed fields",
      );
    }
    if (requireApproval) {
      requireValid(
        Object.values(bundle.fields).every(
          (field) => field.status === "reviewed",
        ),
        "Translated fields still need owner review",
      );
      requireValid(
        bundle.approval,
        "Exact bundle revision still needs owner approval evidence",
      );
    }
  }
  return bundle;
}

/** Explicit local editorial synchronization; never translate or approve automatically. */
export function generateBundle(
  cv: CvDocument,
  locale: CvLocale,
  previous?: unknown,
): TranslationBundle {
  const old =
    previous === undefined ? undefined : parseTranslationBundle(previous);
  if (old) {
    requireValid(
      old.locale === locale && old.sourceLocale === cv.meta.sourceLocale,
      "Existing bundle locale does not match generation target",
    );
    requireValid(
      old.translationHash === bundleTranslationHash(old),
      "Existing bundle fingerprint mismatch; validate edits before synchronization",
    );
    if (old.sourceHash === cv.contentHash) validateBundle(cv, old, false);
  }
  const canonical = locale === cv.meta.sourceLocale;
  const fields: Record<string, TranslationField> = {};
  for (const [key, text] of Object.entries(sourceFields(cv))) {
    const sourceTextHash = translationDigest(text);
    const existing = old?.fields[key];
    fields[key] =
      !canonical && existing?.sourceTextHash === sourceTextHash
        ? structuredClone(existing)
        : {
            sourceTextHash,
            text,
            status: canonical ? "reviewed" : "needs-review",
            review: null,
          };
  }
  const bundle: TranslationBundle = {
    schemaVersion: 1,
    generatorVersion: "cv-localize-v1",
    sourceLocale: cv.meta.sourceLocale,
    locale,
    sourceHash: cv.contentHash,
    translationHash: "0".repeat(64),
    translator: canonical
      ? { method: "canonical-copy", version: "1" }
      : (old?.translator ?? { method: "manual", version: "1" }),
    fields,
    content: localizeContent(cv, fields),
    approval: null,
  };
  bundle.translationHash = bundleTranslationHash(bundle);
  if (
    !canonical &&
    old?.approval?.sourceHash === bundle.sourceHash &&
    old.approval.translationHash === bundle.translationHash
  )
    bundle.approval = structuredClone(old.approval);
  return validateBundle(cv, bundle, false);
}

/** Rebuild derived views after editorial edits; invalidate every changed field review. */
export function editBundle(
  cv: CvDocument,
  input: unknown,
  edits: Record<string, string>,
): TranslationBundle {
  const previous = validateBundle(cv, input, false);
  requireValid(
    previous.locale !== cv.meta.sourceLocale,
    "Canonical bundle is not an editable translation",
  );
  const bundle = structuredClone(previous);
  let changed = false;
  for (const [key, text] of Object.entries(edits)) {
    requireValid(
      Object.hasOwn(bundle.fields, key),
      "Unknown translation field in editorial edits",
    );
    if (bundle.fields[key].text !== text) {
      changed = true;
      bundle.fields[key] = {
        ...bundle.fields[key],
        text,
        status: "needs-review",
        review: null,
      };
    }
  }
  bundle.content = localizeContent(cv, bundle.fields);
  bundle.translationHash = bundleTranslationHash(bundle);
  if (changed) bundle.approval = null;
  return validateBundle(cv, bundle, false);
}
