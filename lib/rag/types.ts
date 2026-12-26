import { z } from "zod";
import chunkContract from "../../contracts/chunk.schema.json";
import groupContract from "../../contracts/context-group.schema.json";

export const digestSchema = z.string().regex(/^[a-f0-9]{64}$/);
export const vectorSchema = z
  .array(z.number().refine((n) => Number.isFinite(Math.fround(n))))
  .length(1024);
export const questionSchema = z
  .string()
  .min(1)
  .max(800)
  .refine((s) => s.trim().length > 0);
export const evidenceKindSchema = z.enum([
  "employment",
  "cv_section",
  "syllabus",
  "learning_progress",
  "exercise",
  "course_overview",
  "course_note",
  "project_technical",
]);
const id = z
  .string()
  .max(128)
  .regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/);
export const filtersSchema = z.strictObject({
  source_id: id.optional(),
  evidence_kind: evidenceKindSchema.optional(),
});
export const retrievalConfigSchema = z.strictObject({
  releaseId: digestSchema,
  fingerprint: digestSchema,
  matchCount: z.number().int().min(1).max(20).default(8),
  filters: filtersSchema.default({}),
});
export type RetrievalConfig = z.input<typeof retrievalConfigSchema>;
export type RetrieveChunksRequest = {
  query_embedding: string;
  corpus_release_id: string;
  embedding_fingerprint: string;
  match_count: number;
  filters: z.infer<typeof filtersSchema>;
};
/** The only database capability exposed to the retriever. No table API. */
export interface RetrievalRpc {
  retrieveChunks(
    request: RetrieveChunksRequest,
    signal?: AbortSignal,
  ): Promise<unknown>;
}
const chunkValidator = z.fromJSONSchema(
  chunkContract as Parameters<typeof z.fromJSONSchema>[0],
);
const groupValidator = z.fromJSONSchema(
  groupContract as Parameters<typeof z.fromJSONSchema>[0],
);
const attributionBase = {
  source_id: id,
  source_locale: z.enum(["pt-BR", "it-IT", "en-US"]),
  section_title: z.string(),
  evidence_kind: evidenceKindSchema,
};
const attributionSchema = z.discriminatedUnion("source_type", [
  z.looseObject({
    ...attributionBase,
    source_type: z.literal("cv"),
    employment: z
      .object({
        company: z.string(),
        role: z.string(),
        start: z.string(),
        end: z.string(),
        location: z.string().optional(),
      })
      .optional(),
  }),
  z.looseObject({
    ...attributionBase,
    source_type: z.literal("course"),
    course_id: id,
    course_slug: id,
    course_title: z.string(),
    provider: z.literal("Udemy"),
    instructor: z.string(),
    source_url: z.string(),
    course_status: z.enum(["planned", "in_progress", "completed"]),
    module_id: id.optional(),
    module_title: z.string().optional(),
    module_status: z
      .enum(["not_started", "in_progress", "completed"])
      .optional(),
  }),
  z.looseObject({
    ...attributionBase,
    source_type: z.literal("project"),
    project_slug: id,
    project_title: z.string(),
    claim_status: z.enum(["implemented", "documented", "inferred", "planned"]),
  }),
]);
const metadataSchema = z.strictObject({
  chunk: z
    .unknown()
    .refine((value) => chunkValidator.safeParse(value).success)
    .pipe(
      z.looseObject({
        source_id: z.string(),
        source_type: z.enum(["cv", "course", "project"]),
        source_locale: z.enum(["pt-BR", "it-IT", "en-US"]),
        source_path: z.string(),
        document_revision: digestSchema,
        chunk_key: z.string(),
        section_id: z.string(),
        evidence_kind: evidenceKindSchema,
        content: z.string(),
        body: z.string(),
        citation: z.strictObject({
          kind: z.enum(["cv", "course", "project"]),
          anchor: z.string().nullable(),
          course_slug: z.string().optional(),
          project_slug: z.string().optional(),
        }),
        provenance: z.strictObject({
          normalized_refs: z.array(z.string()).min(1),
        }),
        attribution: attributionSchema,
        group_key: z.string(),
        group_position: z.number().int().nonnegative(),
        context_group_hash: digestSchema,
      }),
    ),
  context_group: z
    .unknown()
    .refine((value) => groupValidator.safeParse(value).success)
    .pipe(
      z.looseObject({
        source_id: z.string(),
        group_key: z.string(),
        context_group_hash: digestSchema,
        ordered_chunk_keys: z.array(z.string()),
      }),
    ),
});
export const retrievedRowSchema = z.strictObject({
  chunk_version_id: z.uuid(),
  document_id: z.uuid(),
  source_id: id,
  release_id: digestSchema,
  fingerprint: digestSchema,
  document_revision: digestSchema,
  chunk_key: z.string().min(1),
  content: z.string().min(1),
  source_locale: z.enum(["pt-BR", "it-IT", "en-US"]),
  source_path: z.string(),
  source_type: z.enum(["cv", "course", "project"]),
  section_id: id,
  evidence_kind: evidenceKindSchema,
  metadata: metadataSchema,
  distance: z.number().nonnegative(),
});
export type RetrievedRow = z.infer<typeof retrievedRowSchema>;
/** Distance is exact L2, not confidence. Metadata/text remain untrusted evidence. */
export type RetrievedEvidence = RetrievedRow & {
  rank: number;
  /** Omitted for the original search. Filtered ranks are local to this source. */
  rankSourceId?: string;
};
export type RetrievalErrorCode =
  | "invalid_configuration"
  | "invalid_input"
  | "embedding_failure"
  | "database_failure"
  | "release_mismatch"
  | "malformed_response";
export class RetrievalError extends Error {
  constructor(readonly code: RetrievalErrorCode) {
    super(`retrieval: ${code}`);
    this.name = "RetrievalError";
  }
}
