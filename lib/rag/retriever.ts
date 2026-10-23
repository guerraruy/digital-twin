import "next/dist/compiled/server-only/index.js";
import {
  embeddingFingerprint,
  queryVectorSchema,
  type QueryEmbeddingProvider,
} from "../ai/embedding-provider";
import { createVoyageProvider } from "../ai/voyage";
import { createRetrievalRpc } from "../supabase/server";
import {
  questionSchema,
  retrievedRowSchema,
  retrievalConfigSchema,
  RetrievalError,
  type RetrievalConfig,
  type RetrievalRpc,
  type RetrievedEvidence,
  type RetrievedRow,
} from "./types";
import { z } from "zod";

function compare(a: RetrievedRow, b: RetrievedRow) {
  if (a.distance !== b.distance) return a.distance - b.distance;
  for (const key of ["source_id", "chunk_key", "chunk_version_id"] as const) {
    if (a[key] !== b[key]) return a[key] < b[key] ? -1 : 1;
  }
  return 0;
}
/** Pin configuration once in a server closure. Visitor input contains only the question. */
export function createRetriever(
  config: RetrievalConfig,
  dependencies: {
    embeddings: QueryEmbeddingProvider;
    rpc: RetrievalRpc;
  },
) {
  const parsed = retrievalConfigSchema.safeParse(config);
  if (
    !parsed.success ||
    dependencies.embeddings.fingerprint !== parsed.data.fingerprint
  )
    throw new RetrievalError("invalid_configuration");
  const pinned = parsed.data;
  return async (
    input: unknown,
    signal?: AbortSignal,
  ): Promise<RetrievedEvidence[]> => {
    const request = z
      .strictObject({ question: questionSchema })
      .safeParse(input);
    if (!request.success) throw new RetrievalError("invalid_input");
    let embedded: unknown;
    try {
      embedded = await dependencies.embeddings.embedQuery(
        request.data.question,
        signal,
      );
    } catch {
      throw new RetrievalError("embedding_failure");
    }
    const embedding = queryVectorSchema.safeParse(embedded);
    if (!embedding.success) throw new RetrievalError("malformed_response");
    if (embedding.data.embedding_fingerprint !== pinned.fingerprint)
      throw new RetrievalError("release_mismatch");
    let raw: unknown;
    try {
      raw = await dependencies.rpc.retrieveChunks(
        {
          query_embedding: JSON.stringify(embedding.data.vector),
          corpus_release_id: pinned.releaseId,
          embedding_fingerprint: pinned.fingerprint,
          match_count: pinned.matchCount,
          filters: { ...pinned.filters },
        },
        signal,
      );
    } catch {
      throw new RetrievalError("database_failure");
    }
    const results = z
      .array(retrievedRowSchema)
      .max(pinned.matchCount)
      .safeParse(raw);
    if (!results.success) throw new RetrievalError("malformed_response");
    const seen = new Set<string>();
    return results.data.map((row, index) => {
      if (
        row.release_id !== pinned.releaseId ||
        row.fingerprint !== pinned.fingerprint
      )
        throw new RetrievalError("release_mismatch");
      const { chunk, context_group: group } = row.metadata;
      const keys = [
        "source_id",
        "source_type",
        "source_locale",
        "source_path",
        "document_revision",
        "chunk_key",
        "section_id",
        "evidence_kind",
        "content",
      ] as const;
      if (
        keys.some((key) => row[key] !== chunk[key]) ||
        chunk.citation.kind !== row.source_type ||
        group.source_id !== row.source_id ||
        group.group_key !== chunk.group_key ||
        group.context_group_hash !== chunk.context_group_hash ||
        group.ordered_chunk_keys[chunk.group_position] !== row.chunk_key ||
        chunk.attribution.source_id !== row.source_id ||
        chunk.attribution.source_type !== row.source_type ||
        chunk.attribution.source_locale !== row.source_locale ||
        chunk.attribution.evidence_kind !== row.evidence_kind ||
        (pinned.filters.source_id &&
          row.source_id !== pinned.filters.source_id) ||
        (pinned.filters.evidence_kind &&
          row.evidence_kind !== pinned.filters.evidence_kind) ||
        seen.has(row.chunk_version_id) ||
        (index > 0 && compare(results.data[index - 1], row) >= 0)
      )
        throw new RetrievalError("malformed_response");
      seen.add(row.chunk_version_id);
      return { ...row, rank: index + 1 };
    });
  };
}

/** Lazy server entry point: imports/builds never read secrets or call external services. */
export function createServerRetriever(
  env: Readonly<Record<string, string | undefined>> = process.env,
) {
  try {
    const space: unknown = JSON.parse(env.EMBEDDING_SPACE_JSON ?? "");
    const fingerprint = embeddingFingerprint(space);
    if (
      env.EMBEDDING_FINGERPRINT !== fingerprint ||
      env.EMBEDDING_PROVIDER !== "voyage" ||
      env.EMBEDDING_MODEL !== "voyage-context-4" ||
      env.EMBEDDING_DIMENSIONS !== "1024"
    )
      throw new Error();
    return createRetriever(
      { releaseId: env.RAG_CORPUS_RELEASE_ID ?? "", fingerprint },
      {
        embeddings: createVoyageProvider({
          space,
          apiKey: env.VOYAGE_API_KEY ?? "",
        }),
        rpc: createRetrievalRpc({
          url: env.SUPABASE_URL ?? "",
          runtimeToken: env.SUPABASE_RUNTIME_TOKEN ?? "",
          apiKey: env.SUPABASE_PUBLISHABLE_KEY,
        }),
      },
    );
  } catch {
    throw new RetrievalError("invalid_configuration");
  }
}
