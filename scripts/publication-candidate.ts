import { z } from "zod";
import { cvLocales, hashSchema } from "../lib/cv/translation-schema.ts";
import {
  projectPath,
  projectReviewContent,
} from "./project-review/snapshot.ts";

const common = {
  canonicalJsonVersion: z.literal(1),
  synthetic: z.literal(false),
  manifestSha256: hashSchema,
  presentation: z.record(z.string(), hashSchema),
};
export const individualCandidateSchema = z.strictObject({
  id: hashSchema,
  content: z.discriminatedUnion("domain", [
    z.strictObject({
      ...common,
      domain: z.literal("cv-editorial-candidate-v1"),
      sourceSha256: hashSchema,
      printTemplateVersion: z.number().int().positive(),
      locales: z
        .array(
          z.strictObject({
            locale: z.enum(cvLocales),
            translationHash: hashSchema,
            fallback: z.tuple([]),
          }),
        )
        .length(3),
    }),
    z.strictObject({
      ...common,
      domain: z.literal("course-editorial-candidate-v1"),
      slug: z.string().regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/),
      sourceSha256: hashSchema.nullable(),
      baselineSha256: hashSchema,
      cvPdfFingerprints: z.record(z.enum(cvLocales), hashSchema),
    }),
    projectReviewContent.extend({ synthetic: z.literal(false) }),
  ]),
  baselineSha256: hashSchema.optional(),
});
export type IndividualCandidate = z.infer<typeof individualCandidateSchema>;

export const combinedCandidateSchema = z.strictObject({
  id: hashSchema,
  content: z.strictObject({
    domain: z.literal("combined-editorial-candidate-v1"),
    canonicalJsonVersion: z.literal(1),
    synthetic: z.literal(false),
    beforeManifestSha256: hashSchema,
    manifestSha256: hashSchema,
    pdfManifestSha256: hashSchema,
    cvPdfFingerprints: z.record(z.enum(cvLocales), hashSchema),
    members: z.array(individualCandidateSchema).min(2),
  }),
});
export type CombinedCandidate = z.infer<typeof combinedCandidateSchema>;
export const candidateSchema = z.union([
  individualCandidateSchema,
  combinedCandidateSchema,
]);
export type CandidateReceipt = z.infer<typeof candidateSchema>;

export function candidatePath({ content }: IndividualCandidate) {
  switch (content.domain) {
    case "cv-editorial-candidate-v1":
      return "content/cv.md";
    case "project-editorial-candidate-v1":
      return projectPath(content.slug);
    case "course-editorial-candidate-v1":
      return `content/courses/${content.slug}.md`;
  }
}
