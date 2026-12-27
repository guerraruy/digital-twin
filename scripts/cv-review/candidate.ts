import { createHash } from "node:crypto";
import { fromMarkdown } from "mdast-util-from-markdown";
import { z } from "zod";
import { cvAnchorIds } from "../../lib/content/anchors.ts";
import {
  editBundle,
  generateBundle,
  sourceFields,
  translationDigest,
  validateBundle,
} from "../../lib/cv/localize.ts";
import { canonicalJson } from "../../lib/cv/normalize.ts";
import { parseCv } from "../../lib/cv/parse.ts";
import { pdfInputHash } from "../../lib/cv/pdf.ts";
import {
  cvPrintTemplateVersion,
  reviewPrintTemplateVersion,
} from "../../lib/cv/print-template.ts";
import type { CourseDocument } from "../../lib/courses/schema.ts";
import {
  cvLocales,
  hashSchema,
  translationEditsSchema,
} from "../../lib/cv/translation-schema.ts";
import {
  assertCvCourseSelection,
  assertCvProjectSelection,
  parseManifest,
} from "../../lib/rag/manifest.ts";

export const inputsSchema = z.strictObject({
  baseline: z.strictObject({
    cv: z.string(),
    manifest: z.string(),
    bundles: z.record(z.enum(cvLocales), z.unknown()),
  }),
  cv: z.string(),
  manifest: z.string(),
  edits: z.array(translationEditsSchema).max(cvLocales.length - 1),
  summary: z
    .string()
    .trim()
    .min(1)
    .max(500)
    .regex(/^[^\r\n]+$/),
  synthetic: z.boolean(),
  printTemplateVersion: z.number().int().positive(),
});

const decision = z.strictObject({
  candidateId: hashSchema,
  evidence: z
    .string()
    .trim()
    .min(1)
    .max(1000)
    .regex(/^[^\r\n]+$/),
});
export const decisionsSchema = z.strictObject({
  editorialApproval: decision.nullable(),
  releaseAuthorization: decision.nullable(),
});
export const emptyDecisions = {
  editorialApproval: null,
  releaseAuthorization: null,
};

export function byteHash(bytes: Buffer | string) {
  return createHash("sha256").update(bytes).digest("hex");
}

export function requirePrivateContactExcluded(text: string) {
  const pattern =
    /\b(?:tel|sms)\s*:|(?:^|[\s"'(=,+])(?:\+|00)\d[\d ().-]{7,}\d|\b\d{3}[-. ]\d{3}[-. ]\d{4}\b|\(\d{3}\)\s*\d{3}[-. ]\d{4}\b|(?:^|[\s{,])["']?(?:phone|mobile|telephone|whatsapp|fax|cellphone|telefone|celular|telefono|cellulare)(?:[-_ ]?number)?["']?\s*:/iu;
  if (pattern.test(text))
    throw new Error(
      "Private contact information is prohibited in review inputs.",
    );
}

export function prepareCandidate(
  input: z.input<typeof inputsSchema>,
  presentation: Record<string, string>,
  courses: CourseDocument[] = [],
) {
  const inputs = inputsSchema.parse(input);
  const { baseline } = inputs;
  for (const raw of [inputs.cv, inputs.manifest, inputs.summary])
    requirePrivateContactExcluded(raw);

  const originalSources = parseManifest(baseline.manifest).sources;
  const proposedSources = parseManifest(inputs.manifest).sources;
  const originalEntry = originalSources.find(
    (entry) => entry.source_type === "cv",
  );
  const proposedEntry = proposedSources.find(
    (entry) => entry.source_type === "cv",
  );
  if (
    originalEntry?.visibility !== "public" ||
    originalEntry.status !== "approved" ||
    !proposedEntry ||
    proposedEntry.id !== originalEntry.id ||
    canonicalJson(
      originalSources.filter((entry) => entry !== originalEntry),
    ) !==
      canonicalJson(proposedSources.filter((entry) => entry !== proposedEntry))
  ) {
    throw new Error("Only the existing CV manifest entry may change.");
  }

  const original = parseCv(baseline.cv);
  const cv = parseCv(inputs.cv);
  assertCvProjectSelection(cv, proposedSources);
  assertCvCourseSelection(cv, proposedSources, courses);
  if (
    cv.meta.selectedCourses &&
    inputs.printTemplateVersion !== cvPrintTemplateVersion(cv)
  )
    throw new Error("Course selection requires the current print template.");
  const anchors = new Set(["main", ...cvAnchorIds(cv)]);
  function checkAnchor(node: { url?: string; children?: unknown[] }) {
    if (node.url?.startsWith("#") && !anchors.has(node.url.slice(1)))
      throw new Error(
        "A CV link references an anchor absent from the presentation.",
      );
    node.children?.forEach((child) => checkAnchor(child as typeof node));
  }
  cv.sections.forEach((section) => checkAnchor(fromMarkdown(section.markdown)));

  const edits = new Map(inputs.edits.map((edit) => [edit.locale, edit.fields]));
  if (edits.size !== inputs.edits.length || edits.has(cv.meta.sourceLocale))
    throw new Error("Supply at most one edit file per target locale.");

  const source = sourceFields(cv);
  const locales = cvLocales.map((locale) => {
    const before = validateBundle(original, baseline.bundles[locale]);
    if (before.locale !== locale)
      throw new Error("Baseline bundle locale mismatch.");
    const fields = edits.get(locale);
    for (const text of Object.values(fields ?? {}))
      requirePrivateContactExcluded(text);
    const synchronized = generateBundle(cv, locale, before);
    const bundle = fields ? editBundle(cv, synchronized, fields) : synchronized;
    const changed = Object.keys(bundle.fields).filter((key) => {
      const previous = before.fields[key];
      const next = bundle.fields[key];
      return (
        !previous ||
        previous.sourceTextHash !== next.sourceTextHash ||
        previous.text !== next.text
      );
    });
    const removed = Object.keys(before.fields).filter(
      (key) => !bundle.fields[key],
    );
    const preservedReviews = Object.keys(bundle.fields).filter(
      (key) =>
        bundle.fields[key].review &&
        canonicalJson(bundle.fields[key]) === canonicalJson(before.fields[key]),
    );
    // An explicitly supplied equal spelling can be intentional (for example a
    // proper name). A synchronization fallback still needs a translator's input.
    const fallback = Object.keys(bundle.fields).filter(
      (key) =>
        bundle.fields[key].status === "needs-review" &&
        bundle.fields[key].text === source[key] &&
        !Object.hasOwn(fields ?? {}, key),
    );
    const pdfInput = {
      sourceHash: bundle.sourceHash,
      locale,
      translationHash: bundle.translationHash,
      printTemplateVersion: reviewPrintTemplateVersion(
        inputs.printTemplateVersion,
        locale,
        presentation,
      ),
    };
    return {
      locale,
      before,
      bundle,
      changed,
      removed,
      preservedReviews,
      fallback,
      pdfInput,
      pdfChanged:
        pdfInputHash({
          ...pdfInput,
          sourceHash: before.sourceHash,
          translationHash: before.translationHash,
        }) !== pdfInputHash(pdfInput),
    };
  });

  const content = {
    domain: "cv-editorial-candidate-v1",
    canonicalJsonVersion: 1,
    synthetic: inputs.synthetic,
    sourceSha256: byteHash(inputs.cv),
    manifestSha256: byteHash(inputs.manifest),
    printTemplateVersion: inputs.printTemplateVersion,
    locales: locales.map(({ locale, bundle, fallback }) => ({
      locale,
      translationHash: bundle.translationHash,
      fallback: fallback.sort(),
    })),
    presentation,
  };
  return {
    id: translationDigest(content),
    content,
    baselineSha256: translationDigest(baseline),
    locales,
    complete: locales.every(({ fallback }) => !fallback.length),
    proposedEntry,
    corpusChanged:
      byteHash(baseline.cv) !== content.sourceSha256 ||
      canonicalJson(originalEntry) !== canonicalJson(proposedEntry),
  };
}

export type Candidate = ReturnType<typeof prepareCandidate>;

export function validateDecisions(
  candidate: { id: string; complete: boolean; content: { synthetic: boolean } },
  input: unknown,
) {
  const records = decisionsSchema.parse(input);
  for (const record of Object.values(records)) {
    if (!record) continue;
    if (record.candidateId !== candidate.id)
      throw new Error("Owner decision is stale for this candidate identity.");
    if (!candidate.complete || candidate.content.synthetic)
      throw new Error(
        "Incomplete and synthetic reviews cannot carry owner decisions.",
      );
    requirePrivateContactExcluded(record.evidence);
  }
  if (records.releaseAuthorization && !records.editorialApproval)
    throw new Error(
      "An editorial approval record must accompany release authorization.",
    );
  return records;
}
