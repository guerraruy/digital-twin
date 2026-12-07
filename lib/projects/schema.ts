import { z } from "zod";
import { isPublicUrl, stableIdSchema } from "../cv/schema.ts";

export const projectLocales = ["en-US", "it-IT", "pt-BR"] as const;
export const claimStatus = [
  "implemented",
  "documented",
  "inferred",
  "planned",
] as const;
export const presentationIds = [
  "overview",
  "problem",
  "functionality",
  "decision",
  "challenge",
] as const;
export const projectMediaFile = z
  .string()
  .regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*\.(?:png|jpg|webp)$/);
const text = z
  .string()
  .min(1)
  .refine((value) => !!value.trim());
const hash = z.string().regex(/^[a-f0-9]{64}$/);
const https = z.string().refine(isPublicUrl);
const translatedField = z.strictObject({ sourceTextHash: hash, text });

export const projectMetaSchema = z.strictObject({
  schemaVersion: z.literal(1),
  id: stableIdSchema,
  slug: stableIdSchema,
  title: text,
  sourceLocale: z.enum(projectLocales),
  stack: z.array(text).min(1),
  provenance: text,
  demoUrl: https.optional(),
  sourceCodeUrl: https.optional(),
  screenshots: z.array(
    z.strictObject({ file: projectMediaFile, sha256: hash, alt: text }),
  ),
  architecture: z.array(text).min(2),
  claims: z.record(stableIdSchema, z.enum(claimStatus)),
  translations: z.partialRecord(
    z.enum(projectLocales),
    z.record(z.string(), translatedField),
  ),
});

export const projectDocumentSchema = z.strictObject({
  meta: projectMetaSchema,
  sections: z
    .array(
      z.strictObject({
        id: stableIdSchema,
        title: text,
        markdown: text,
        order: z.number().int().nonnegative(),
      }),
    )
    .min(6),
});
export type ProjectDocument = z.infer<typeof projectDocumentSchema>;

export function projectJsonSchema() {
  return {
    ...z.toJSONSchema(projectDocumentSchema, { target: "draft-2020-12" }),
    $id: "urn:digital-twin:project:1",
    title: "Curated project source v1",
  };
}
