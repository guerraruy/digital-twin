import { readFile } from "node:fs/promises";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseCv } from "../../lib/cv/parse.ts";
import { pdfInputHash } from "../../lib/cv/pdf.ts";
import { getPublicCv } from "../../lib/cv/public";
import * as files from "../../lib/cv/translation-files.ts";
import { cvPrintTemplateVersion } from "../../lib/cv/print-template.ts";
import { resolvePublicSources } from "../../lib/rag/manifest.ts";
import {
  byteHash,
  inputsSchema,
  prepareCandidate as prepare,
  validateDecisions,
} from "../../scripts/cv-review/candidate.ts";

const baseline = {
  cv: await readFile("content/cv.md", "utf8"),
  manifest: await readFile("content/sources.yaml", "utf8"),
  bundles: Object.fromEntries(
    (await files.readAllBundles()).map(({ locale, input }) => [locale, input]),
  ),
};
const printTemplateVersion = cvPrintTemplateVersion(parseCv(baseline.cv));
const courses = (await resolvePublicSources(process.cwd())).flatMap((s) =>
  "modules" in s.document ? [s.document] : [],
);
const prepareCandidate = (
  input: Parameters<typeof prepare>[0],
  presentation: Record<string, string>,
) => prepare(input, presentation, courses);
const fixtureSentence = "Temporary wording for a unit test.";
const input = inputsSchema.parse({
  baseline,
  cv: baseline.cv.replace(/^(# .* \{#summary\}\n\n)/m, `$1${fixtureSentence} `),
  manifest: baseline.manifest,
  edits: [],
  summary: "Verification fixture for a synthetic summary edit.",
  // The actual handoff is marked synthetic. These isolated in-memory fixtures
  // also exercise how a real review would validate a supplied decision reference.
  synthetic: false,
  printTemplateVersion,
});
const presentation = {
  "components/cv/CvDocument.tsx": byteHash("presentation fixture"),
};
const untranslated = prepareCandidate(input, presentation);
const completeInput = inputsSchema.parse({
  ...input,
  edits: untranslated.locales
    .filter(({ locale }) => locale !== "en-US")
    .map(({ locale, before }) => ({
      locale,
      fields: {
        "summary.body":
          before.fields["summary.body"].text.trimEnd() +
          (locale === "it-IT"
            ? " Testo temporaneo per un test unitario."
            : " Texto temporário para um teste unitário."),
      },
    })),
});
const complete = prepareCandidate(completeInput, presentation);
const testDecision = (candidateId: string) => ({
  editorialApproval: {
    candidateId,
    evidence: "synthetic decision fixture only",
  },
  releaseAuthorization: null,
});

afterEach(() => vi.restoreAllMocks());

describe("exact CV editorial review", () => {
  it("limits a narrow change to the matching fields and carries forward valid reviews", () => {
    expect(complete.complete).toBe(true);
    expect(complete.corpusChanged).toBe(true);
    expect(complete.id).toBe(prepareCandidate(completeInput, presentation).id);
    for (const {
      bundle,
      before,
      locale,
      changed,
      removed,
      preservedReviews,
      pdfChanged,
    } of complete.locales) {
      expect(changed).toEqual(["summary.body"]);
      expect(removed).toEqual([]);
      expect(bundle.content.meta).toEqual(before.content.meta);
      expect(bundle.content.experiences).toEqual(before.content.experiences);
      expect(pdfChanged).toBe(true);
      for (const [key, field] of Object.entries(bundle.fields))
        if (key !== "summary.body") expect(field).toEqual(before.fields[key]);
      if (locale !== "en-US") {
        expect(preservedReviews.length).toBe(
          Object.keys(before.fields).length - 1,
        );
        expect(bundle.fields["summary.body"].review).toBeNull();
        expect(bundle.approval).toBeNull();
      }
    }
  });

  it("discloses missing translations and rejects owner decisions for incomplete or synthetic candidates", () => {
    expect(untranslated.complete).toBe(false);
    expect(untranslated.locales.map(({ fallback }) => fallback)).toEqual([
      [],
      ["summary.body"],
      ["summary.body"],
    ]);
    expect(() =>
      validateDecisions(untranslated, testDecision(untranslated.id)),
    ).toThrow("Incomplete");
    expect(() =>
      prepareCandidate(
        inputsSchema.parse({
          ...input,
          baseline: { ...baseline, bundles: {} },
        }),
        presentation,
      ),
    ).toThrow();
    const demo = prepareCandidate(
      { ...completeInput, synthetic: true },
      presentation,
    );
    expect(() => validateDecisions(demo, testDecision(demo.id))).toThrow(
      "synthetic",
    );
  });

  it("binds decisions to source, manifest, localized content and presentation without stamping public approval", () => {
    expect(
      validateDecisions(complete, testDecision(complete.id))
        .releaseAuthorization,
    ).toBeNull();
    expect(() =>
      validateDecisions(complete, {
        editorialApproval: null,
        releaseAuthorization: testDecision(complete.id).editorialApproval,
      }),
    ).toThrow("editorial approval");
    const localized = structuredClone(completeInput);
    localized.edits[0].fields["summary.body"] += " Teste.";
    const changedTemplate = {
      ...completeInput,
      printTemplateVersion: printTemplateVersion + 1,
    };
    const selected = parseCv(completeInput.cv).meta.selectedCourses;
    if (selected)
      expect(() => prepareCandidate(changedTemplate, presentation)).toThrow(
        "current print template",
      );
    for (const next of [
      prepareCandidate(
        { ...completeInput, cv: completeInput.cv + "\n" },
        presentation,
      ),
      prepareCandidate(
        {
          ...completeInput,
          manifest: completeInput.manifest.replace(
            "status: approved",
            "status: draft",
          ),
        },
        presentation,
      ),
      prepareCandidate(localized, presentation),
      prepareCandidate(completeInput, {
        ...presentation,
        "app/fonts/example.woff2": byteHash("asset fixture"),
      }),
      ...(selected ? [] : [prepareCandidate(changedTemplate, presentation)]),
    ]) {
      expect(next.id).not.toBe(complete.id);
      expect(() => validateDecisions(next, testDecision(complete.id))).toThrow(
        "stale",
      );
    }
  });

  it("keeps the existing public loader strict for the very same complete draft", async () => {
    const bundle = complete.locales.find(
      ({ locale }) => locale === "it-IT",
    )!.bundle;
    vi.spyOn(files, "approvedCv").mockResolvedValue(parseCv(completeInput.cv));
    vi.spyOn(files, "readBundle").mockResolvedValue(bundle);
    await expect(getPublicCv("it-IT")).rejects.toThrow("need owner review");
  });

  it("fingerprints only changed CV inputs and preserves PDF identity across decisions", () => {
    const translated = structuredClone(completeInput);
    translated.edits.find(({ locale }) => locale === "it-IT")!.fields[
      "summary.body"
    ] += " Esempio.";
    const next = prepareCandidate(translated, presentation);
    expect(next.id).not.toBe(complete.id);
    const fingerprints = (candidate: typeof complete) =>
      candidate.locales.map(({ pdfInput }) => pdfInputHash(pdfInput));
    const previous = fingerprints(complete);
    expect(
      next.locales
        .filter(
          ({ pdfInput }, index) => pdfInputHash(pdfInput) !== previous[index],
        )
        .map(({ locale }) => locale),
    ).toEqual(["it-IT"]);

    const approvedSnapshot = structuredClone(completeInput);
    const italianBaseline = approvedSnapshot.baseline.bundles["it-IT"] as {
      approval: { evidence: string };
    };
    italianBaseline.approval.evidence = "Different approval record reference.";
    const withDifferentEvidence = prepareCandidate(
      approvedSnapshot,
      presentation,
    );
    expect(withDifferentEvidence.id).toBe(complete.id);
    expect(fingerprints(withDifferentEvidence)).toEqual(fingerprints(complete));

    // Change only an unrelated registration, even when the real CV selects all current courses.
    const courseManifest =
      completeInput.manifest +
      "\n  - id: course-extra\n    source_type: course\n    path: content/courses/extra.md\n    visibility: private\n    status: draft\n";
    expect(courseManifest).not.toBe(completeInput.manifest);
    const withCourseChange = prepareCandidate(
      {
        ...completeInput,
        baseline: { ...completeInput.baseline, manifest: courseManifest },
        manifest: courseManifest,
      },
      presentation,
    );
    expect(fingerprints(withCourseChange)).toEqual(previous);
  });

  it("blocks private contact inputs before any handoff or rendering", () => {
    const phone = "+1-202-555-0100";
    expect(() =>
      prepareCandidate(
        { ...input, cv: input.cv.replace(fixtureSentence, phone) },
        presentation,
      ),
    ).toThrow("Private contact");
    const localized = structuredClone(completeInput);
    localized.edits[0].fields["summary.body"] += ` [Synthetic](tel:${phone})`;
    expect(() => prepareCandidate(localized, presentation)).toThrow(
      "Private contact",
    );
    expect(() =>
      validateDecisions(complete, {
        editorialApproval: { candidateId: complete.id, evidence: phone },
        releaseAuthorization: null,
      }),
    ).toThrow("Private contact");
  });
});
