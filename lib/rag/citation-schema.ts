import { z } from "zod";
import { stableIdSchema } from "../cv/schema";
import { digestSchema } from "./types";

export const citationHrefSchema = z
  .string()
  .regex(
    /^\/(?:pt-BR|it-IT|en-US)\/(?:cv|(?:courses|projects)\/[a-z][a-z0-9]*(?:-[a-z0-9]+)*)(?:#[a-z][a-z0-9]*(?:-[a-z0-9]+)*)?(?![\s\S])/,
  );
/** Server output only. Structural validity does not confer publication authority. */
export const citationSchema = z.strictObject({
  sourceId: stableIdSchema,
  sourceType: z.enum(["cv", "course", "project"]),
  documentId: z.uuid(),
  documentRevision: digestSchema,
  chunkVersionId: z.uuid(),
  title: z.string().min(1),
  sectionId: stableIdSchema,
  moduleId: stableIdSchema.optional(),
  href: citationHrefSchema,
  excerpt: z.string().min(1),
  sourceLocale: z.enum(["pt-BR", "it-IT", "en-US"]),
});
export type Citation = z.infer<typeof citationSchema>;
export function citationJsonSchema() {
  return {
    ...z.toJSONSchema(citationSchema, { target: "draft-2020-12" }),
    $id: "urn:digital-twin:citation:1",
    title: "Verified public citation v1",
    description:
      "Computed server output. Resolution additionally requires retrieved membership, pinned release descriptors, current public approval, exact source hashes, existing rendered anchors and literal evidence excerpts.",
  };
}
