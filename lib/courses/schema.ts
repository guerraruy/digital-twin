import { z } from "zod";
import { calendarDate, isPublicUrl, stableIdSchema } from "../cv/schema.ts";

const text = z.string().trim().min(1);
const publicUrl = z.string().url().refine(isPublicUrl);
const knownDate = calendarDate.nullable().optional();
const completionFields = {
  completedAt: knownDate,
  completionConfirmed: z.literal(true).optional(),
  completionEvidence: text.optional(),
};
const moduleShape = z.strictObject({
  moduleId: stableIdSchema,
  status: z.enum(["not_started", "in_progress", "completed"]),
  startedAt: knownDate,
  ...completionFields,
});
export const moduleProgressSchema = moduleShape;
export const exerciseSchema = z.strictObject({
  id: stableIdSchema,
  moduleId: stableIdSchema,
  description: text,
  completionConfirmed: z.literal(true),
  completedAt: knownDate,
  evidenceUrl: publicUrl.nullable().optional(),
});
export const courseMetaSchema = z.strictObject({
  schemaVersion: z.literal(1),
  id: stableIdSchema,
  slug: stableIdSchema,
  sourceType: z.literal("course"),
  provider: z.literal("Udemy"),
  title: text,
  instructor: text,
  url: publicUrl.refine((value) => {
    if (!isPublicUrl(value)) return false;
    const url = new URL(value);
    return (
      /^(www\.)?udemy\.com$/.test(url.hostname) &&
      /^\/course\/[a-z0-9]+(?:-[a-z0-9]+)*\/?$/.test(url.pathname) &&
      !url.search &&
      !url.hash
    );
  }),
  sourceLocale: z.enum(["pt-BR", "it-IT", "en-US"]),
  learningStatus: z.enum(["planned", "in_progress", "completed"]),
  startedAt: knownDate,
  ...completionFields,
  certificateUrl: publicUrl.nullable().optional(),
});
const sectionSchema = z.strictObject({
  id: stableIdSchema,
  title: text,
  level: z.number().int().min(1).max(3),
  markdown: z.string(),
  plainText: z.string(),
  order: z.number().int().nonnegative(),
});
export const courseDocumentSchema = z.strictObject({
  meta: courseMetaSchema,
  sections: z.array(sectionSchema),
  modules: z.array(sectionSchema.extend({ progress: moduleProgressSchema })),
  exercises: z.array(exerciseSchema),
});
export type CourseDocument = z.infer<typeof courseDocumentSchema>;
export type CourseMeta = z.infer<typeof courseMetaSchema>;

export function courseJsonSchema() {
  return {
    ...z.toJSONSchema(courseDocumentSchema, { target: "draft-2020-12" }),
    $id: "urn:digital-twin:course:1",
    title: "Parsed course v1",
    description:
      "Structural contract only. The parser also checks unique anchors, progress coverage, completion confirmation/evidence, chronology and Markdown safety. Publication requires a matching public/approved manifest entry.",
  };
}
