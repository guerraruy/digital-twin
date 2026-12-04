import { z } from "zod";
import { cvContentSchema } from "./schema.ts";

export const cvLocales = ["en-US", "pt-BR", "it-IT"] as const;
export type CvLocale = (typeof cvLocales)[number];
export const hashSchema = z.string().regex(/^[a-f0-9]{64}$/);
const evidence = z.string().trim().min(1).max(1000);
export const translationEditsSchema = z.strictObject({
  locale: z.enum(cvLocales),
  fields: z.record(z.string(), z.string().min(1)),
});

export const translationFieldSchema = z.strictObject({
  sourceTextHash: hashSchema,
  text: z
    .string()
    .min(1)
    .refine((value) => value.trim().length > 0),
  status: z.enum(["needs-review", "reviewed"]),
  review: z
    .strictObject({
      sourceTextHash: hashSchema,
      textHash: hashSchema,
      evidence,
    })
    .nullable(),
});

export const translationBundleSchema = z.strictObject({
  schemaVersion: z.literal(1),
  generatorVersion: z.literal("cv-localize-v1"),
  sourceLocale: z.enum(cvLocales),
  locale: z.enum(cvLocales),
  sourceHash: hashSchema,
  translationHash: hashSchema,
  translator: z.strictObject({
    method: z.enum(["canonical-copy", "assistant-draft", "manual"]),
    version: z.string().min(1),
    promptVersion: z.string().min(1).optional(),
  }),
  fields: z.record(
    z.string().regex(/^[a-z][a-z0-9-]*(?:\.[a-z][a-z0-9-]*)+$/),
    translationFieldSchema,
  ),
  content: cvContentSchema,
  approval: z
    .strictObject({
      reviewer: z.literal("owner"),
      sourceHash: hashSchema,
      translationHash: hashSchema,
      evidence,
    })
    .nullable(),
});

export type TranslationBundle = z.infer<typeof translationBundleSchema>;
export type TranslationField = z.infer<typeof translationFieldSchema>;

export function translationJsonSchema() {
  return {
    ...z.toJSONSchema(translationBundleSchema, { target: "draft-2020-12" }),
    $id: "urn:digital-twin:cv-translation:1",
    title: "Derived CV locale bundle v1",
    description:
      "Structure only, not publication or editorial approval. The translation validator additionally checks canonical source coverage, revisions, protected facts, Markdown structure, derived content and explicit revision-bound review evidence.",
  };
}
