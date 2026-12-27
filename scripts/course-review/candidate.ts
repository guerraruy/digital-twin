import { parseDocument } from "yaml";
import { z } from "zod";
import { normalizedSource } from "../../lib/content/validation.ts";
import { validateBundle, translationDigest } from "../../lib/cv/localize.ts";
import { canonicalJson } from "../../lib/cv/normalize.ts";
import { parseCv } from "../../lib/cv/parse.ts";
import { pdfInputHash } from "../../lib/cv/pdf.ts";
import { reviewPrintTemplateVersion } from "../../lib/cv/print-template.ts";
import { stableIdSchema } from "../../lib/cv/schema.ts";
import { cvLocales } from "../../lib/cv/translation-schema.ts";
import {
  assertCvCourseSelection,
  isPublicApproved,
  parseManifest,
  parseRegisteredCourse,
} from "../../lib/rag/manifest.ts";
import {
  byteHash,
  requirePrivateContactExcluded,
} from "../cv-review/candidate.ts";

export const courseReviewSettings = z.strictObject({
  slug: stableIdSchema,
  remove: z.boolean(),
  synthetic: z.boolean(),
  port: z.number().int().min(1024).max(65535).default(3418),
  summary: z
    .string()
    .trim()
    .min(1)
    .max(500)
    .regex(/^[^\r\n]+$/),
  printTemplateVersion: z.number().int().positive(),
  bundles: z.record(z.enum(cvLocales), z.unknown()),
});
export type CourseReviewSettings = z.infer<typeof courseReviewSettings>;

export const coursePath = (slug: string) => `content/courses/${slug}.md`;

export function baselineCoursePaths(manifest: string, slug: string) {
  return parseManifest(manifest)
    .sources.filter(
      (entry) =>
        entry.source_type === "course" &&
        (isPublicApproved(entry) || entry.path === coursePath(slug)),
    )
    .map(({ path }) => path);
}

export function defaultCourseManifest(
  original: string,
  path: string,
  course: { id: string } | null,
) {
  const { sources } = parseManifest(original);
  const index = sources.findIndex((entry) => entry.path === path);
  if (index >= 0 && course) return original;
  const manifest = parseDocument(original);
  if (course)
    manifest.addIn(["sources"], {
      id: course.id,
      source_type: "course",
      path,
      visibility: "private",
      status: "draft",
    });
  else if (index >= 0) manifest.deleteIn(["sources", index]);
  return manifest.toString();
}

export function prepareCourseCandidate(
  settings: z.input<typeof courseReviewSettings>,
  inputs: {
    cv: string;
    beforeManifest: string;
    manifest: string;
    beforeCourses: Record<string, string>;
    course: string | null;
  },
  presentation: Record<string, string>,
) {
  const { slug, synthetic, summary, remove, bundles, printTemplateVersion } =
    courseReviewSettings.parse(settings);
  const { cv, beforeManifest, manifest, beforeCourses, course } = inputs;
  for (const raw of [
    summary,
    beforeManifest,
    manifest,
    ...Object.values(beforeCourses),
    course ?? "",
  ])
    requirePrivateContactExcluded(normalizedSource(raw));

  const path = coursePath(slug);
  const originalSources = parseManifest(beforeManifest).sources;
  const proposedSources = parseManifest(manifest).sources;
  const originalEntry = originalSources.find((entry) => entry.path === path);
  const proposedEntry = proposedSources.find((entry) => entry.path === path);
  if (
    canonicalJson(originalSources.filter((entry) => entry.path !== path)) !==
      canonicalJson(proposedSources.filter((entry) => entry.path !== path)) ||
    (originalEntry && proposedEntry && originalEntry.id !== proposedEntry.id)
  )
    throw new Error(
      "Only the selected course registration may change. Keep its source ID stable.",
    );
  if (
    !originalSources.some(
      (entry) => entry.source_type === "cv" && isPublicApproved(entry),
    )
  )
    throw new Error(
      "The review requires an approved canonical CV for the localized layout.",
    );
  if (
    remove
      ? !originalEntry ||
        course !== null ||
        (proposedEntry && proposedEntry.status !== "revoked")
      : course === null || !proposedEntry || proposedEntry.status === "revoked"
  )
    throw new Error(
      "Provide a matching course registration, or remove or revoke an existing registration.",
    );
  if (
    !remove &&
    originalEntry &&
    isPublicApproved(originalEntry) &&
    proposedEntry &&
    !isPublicApproved(proposedEntry)
  )
    throw new Error("Use --remove to review withdrawal of an approved course.");

  const baseline = new Map(
    originalSources.flatMap((entry) => {
      if (
        entry.source_type !== "course" ||
        (!isPublicApproved(entry) && entry.path !== path)
      )
        return [];
      return [
        [
          entry.path,
          parseRegisteredCourse(entry, beforeCourses[entry.path]),
        ] as const,
      ];
    }),
  );
  const before = baseline.get(path);
  const after =
    course !== null && proposedEntry
      ? parseRegisteredCourse(proposedEntry, course)
      : undefined;
  if (
    after?.meta.slug === "replace-me" ||
    after?.meta.id === "course-replace-me"
  )
    throw new Error(
      "Replace the authoring template placeholders before review.",
    );
  if (after && before) {
    const anchors = new Set(after.modules.map(({ id }) => id));
    if (before.modules.some(({ id }) => !anchors.has(id)))
      throw new Error(
        "Keep the existing module anchors when editing a course.",
      );
  }
  if (beforeCourses[path] === course && beforeManifest === manifest)
    throw new Error("The candidate has no course or registration changes.");

  const courses = proposedSources.flatMap((entry) => {
    if (entry.path === path) return after ? [after] : [];
    const approvedCourse = baseline.get(entry.path);
    return approvedCourse ? [approvedCourse] : [];
  });
  const cvDocument = parseCv(cv);
  assertCvCourseSelection(cvDocument, proposedSources, courses);
  const locales = cvLocales.map((locale) => {
    const bundle = validateBundle(cvDocument, bundles[locale]);
    if (bundle.locale !== locale)
      throw new Error("Baseline bundle locale mismatch.");
    return {
      locale,
      cv: bundle.content,
      pdfFingerprint: pdfInputHash({
        sourceHash: cvDocument.contentHash,
        locale,
        translationHash: bundle.translationHash,
        printTemplateVersion: reviewPrintTemplateVersion(
          printTemplateVersion,
          locale,
          presentation,
        ),
      }),
    };
  });

  const baselineSha256 = translationDigest({
    cv,
    bundles,
    manifest: beforeManifest,
    courses: beforeCourses,
  });
  const content = {
    domain: "course-editorial-candidate-v1",
    canonicalJsonVersion: 1,
    synthetic,
    slug,
    baselineSha256,
    sourceSha256: course === null ? null : byteHash(course),
    manifestSha256: byteHash(manifest),
    cvPdfFingerprints: Object.fromEntries(
      locales.map(({ locale, pdfFingerprint }) => [locale, pdfFingerprint]),
    ),
    presentation,
  };
  const wasPublic = originalEntry && isPublicApproved(originalEntry);
  const willBePublic = proposedEntry && isPublicApproved(proposedEntry);
  const corpusImpact = willBePublic
    ? !wasPublic
      ? "The proposed registration would add this course to the corpus after publication."
      : beforeCourses[path] !== course
        ? "The revised course would be normalized again and its affected contextual groups evaluated by the later indexing workflow."
        : "The approved course source and eligibility are unchanged."
    : wasPublic
      ? "This course would leave a future corpus. Durable retrieval withdrawal belongs to the later release workflow."
      : "This course remains ineligible under the proposed registration. Corpus inputs are unchanged.";
  return {
    id: translationDigest(content),
    content,
    complete: true,
    courses,
    locales,
    before,
    after,
    proposedEntry,
    corpusImpact,
  };
}

export type CourseCandidate = ReturnType<typeof prepareCourseCandidate>;
