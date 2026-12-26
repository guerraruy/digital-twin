import "server-only";
import type { QueryEmbeddingProvider } from "../ai/embedding-provider";
import { embeddingFingerprint } from "../ai/embedding-provider";
import { createRetrievalRpc } from "../supabase/server";
import { resolvePublicSources, type PublicSource } from "./manifest";
import { getPublicCv } from "../cv/public";
import { createCitationResolver } from "./citations";
import { claimVocabulary } from "./employment-support";
import { containsRefusal, screenConversation } from "./contact-privacy";
import { projectCoverage, selectEvidence } from "./evidence-selection";
import { createRetriever } from "./retriever";
import {
  retrievalConfigSchema,
  type RetrievalConfig,
  type RetrievalRpc,
  type RetrievedEvidence,
} from "./types";
import { chatResponseSchema, type ChatResponse } from "./answer-schema";
import { answerDraftSchema } from "./answer-draft";
import {
  answerContextBudget,
  noAnswer,
  privateContactRefusal,
  prompt,
  answerSupportFailure,
} from "./answer-policy";
import {
  createChatBoundary,
  type BoundaryResult,
  type ChatPayload,
  type PreparedRequest,
  type PreparationLimits,
  preparedRequestBytes,
} from "../security/chat-boundary";
import { llmRequestSchema } from "../ai/llm-provider";
import { terraModel } from "../ai/chat-profile";
import { responsesBytes } from "../ai/responses-wire";
import { serializeGeminiRequest } from "../ai/gemini-request";
import { createProductionChatBoundary } from "../security/production";
import { BoundaryError, ChatOutputError } from "../security/rate-limit";

type CitationDependencies = NonNullable<
  Parameters<typeof createCitationResolver>[2]
>;
type Options = {
  retrieval: RetrievalConfig;
  release: unknown;
  rpc: RetrievalRpc;
  citations?: CitationDependencies;
};
function policy(options: Options) {
  const config = retrievalConfigSchema.parse(options.retrieval);
  if (config.matchCount > 8) throw new BoundaryError("invalid_configuration");
  const resolve = createCitationResolver(
    config,
    options.release,
    options.citations,
  );
  const states = new WeakMap<
    PreparedRequest,
    {
      locale: ChatPayload["locale"];
      evidence: RetrievedEvidence[];
      reduced?: PreparedRequest;
    }
  >();
  return {
    async prepare(
      payload: ChatPayload,
      signal: AbortSignal,
      query: QueryEmbeddingProvider,
      _requestId: string,
      limits: PreparationLimits,
    ): Promise<PreparedRequest> {
      signal.throwIfAborted();
      const { blocked, conversation } = screenConversation(payload);
      const refuse = (answer: string) => {
        const refusal: PreparedRequest = {
          request: {
            system: "No generation: safe refusal.",
            messages: [{ role: "user", text: "No generation." }],
          },
          context: [],
          answerWithoutGeneration: answer,
        };
        states.set(refusal, { locale: payload.locale, evidence: [] });
        return refusal;
      };
      if (blocked) return refuse(privateContactRefusal[payload.locale]);
      // One question, one request-local embedding, one deadline. Both RPCs
      // go through the same filter, release, ordering and citation checks.
      let embedding:
        ReturnType<QueryEmbeddingProvider["embedQuery"]> | undefined;
      async function search(settings: RetrievalConfig) {
        signal.throwIfAborted();
        const retrieved = await createRetriever(settings, {
          embeddings: {
            fingerprint: query.fingerprint,
            embedQuery: (text) =>
              (embedding ??= query.embedQuery(text, signal)),
          },
          rpc: options.rpc,
        })({ question: payload.message }, signal);
        signal.throwIfAborted();
        let catalog: readonly PublicSource[] = [];
        const authorized = await resolve(
          {
            locale: payload.locale,
            citations: retrieved.map((row) => ({
              chunkVersionId: row.chunk_version_id,
              excerpt: row.metadata.chunk.body,
            })),
          },
          retrieved,
          (sources) => {
            catalog = sources;
          },
        );
        signal.throwIfAborted();
        if (
          authorized.errors.length ||
          authorized.citations.length !== retrieved.length
        )
          throw new BoundaryError("provider_failure");
        return { retrieved, catalog };
      }

      const { retrieved, catalog } = await search(config);
      let evidence = selectEvidence(payload.message, retrieved, catalog);
      const coverage = projectCoverage(payload.message, evidence, catalog);
      if (coverage) {
        const extra: RetrievedEvidence[] = [];
        if (coverage.needsSearch && retrieved.length === config.matchCount) {
          const scoped = await search({
            ...config,
            matchCount: 20,
            filters: {
              source_id: coverage.sourceId,
              evidence_kind: "project_technical",
            },
          });
          for (const row of scoped.retrieved) {
            const previous = retrieved.find(
              (r) =>
                r.chunk_version_id === row.chunk_version_id ||
                r.chunk_key === row.chunk_key,
            );
            if (
              row.document_id !== evidence[0].document_id ||
              (previous &&
                (previous.chunk_version_id !== row.chunk_version_id ||
                  previous.chunk_key !== row.chunk_key))
            )
              throw new BoundaryError("provider_failure");
            if (!previous)
              extra.push({ ...row, rankSourceId: coverage.sourceId });
          }
        }
        evidence = coverage.complete(extra);
      }

      if (!evidence.length) return refuse(noAnswer[payload.locale]);
      const makeCandidate = (
        selected: RetrievedEvidence[],
        conversation: ChatPayload["conversation"],
      ) => {
        const request = prompt({ ...payload, conversation }, selected);
        const prepared = {
          request,
          context: selected.map((row) => row.metadata.chunk.body),
        };
        if (
          !llmRequestSchema.safeParse(request).success ||
          preparedRequestBytes(prepared) > limits.maxRequestBytes
        )
          return;
        const wireBytes =
          limits.model === terraModel
            ? responsesBytes(terraModel, request, limits.maxOutputTokens)
            : Buffer.byteLength(
                serializeGeminiRequest(
                  request,
                  limits.maxOutputTokens,
                  limits.maxRequestBytes,
                ),
              );
        if (
          wireBytes > answerContextBudget.maxSerializedRequestBytes ||
          (limits.model === terraModel && wireBytes > limits.maxRequestBytes)
        )
          return;
        states.set(prepared, { locale: payload.locale, evidence: selected });
        return prepared;
      };
      const maxChunks = Math.min(
        evidence.length,
        answerContextBudget.maxChunks,
      );
      for (let count = maxChunks; count > 0; count--) {
        const ranked = evidence.slice(0, count);
        const withoutHistory = makeCandidate(ranked, []);
        if (!withoutHistory) continue;
        const initial =
          (conversation.length
            ? makeCandidate(ranked, conversation)
            : undefined) ?? withoutHistory;
        // Both count attempts use the same priority order. Remove only
        // the last complete chunk and history on overflow.
        const reduced =
          count > 1
            ? makeCandidate(ranked.slice(0, -1), [])
            : initial !== withoutHistory
              ? withoutHistory
              : undefined;
        states.get(initial)!.reduced = reduced;
        return initial;
      }
      throw new BoundaryError("invalid_input");
    },
    reduceContext(prepared: PreparedRequest) {
      const state = states.get(prepared);
      states.delete(prepared);
      return state?.reduced;
    },
    async validateResult(
      result: BoundaryResult,
      prepared: PreparedRequest,
      signal: AbortSignal,
    ): Promise<ChatResponse> {
      const state = states.get(prepared);
      states.delete(prepared);
      if (!state) throw new BoundaryError("provider_failure");
      signal.throwIfAborted();
      const { locale, evidence } = state;
      const response = (
        answer: string,
        citations: ChatResponse["citations"] = [],
      ) =>
        chatResponseSchema.parse({
          answer,
          locale,
          citations,
          corpusReleaseId: config.releaseId,
          requestId: result.requestId,
        });
      if (prepared.answerWithoutGeneration)
        return response(prepared.answerWithoutGeneration);
      let raw: unknown;
      try {
        raw = JSON.parse(result.text);
        // Normalize string escapes and whitespace without losing the original
        // keys. The comparison still rejects duplicates that JSON.parse drops.
        const normalized = result.text.replace(
          /"(?:[^"\\]|\\.)*"|[ \t\r\n]+/g,
          (token) =>
            token.startsWith('"') ? JSON.stringify(JSON.parse(token)) : "",
        );
        if (JSON.stringify(raw) !== normalized) throw new Error();
      } catch {
        throw new ChatOutputError("structured_draft");
      }
      const parsed = answerDraftSchema.safeParse(raw);
      if (!parsed.success) throw new ChatOutputError("structured_draft");
      const { answer, evidenceIds } = parsed.data;
      if (answer === "" && !evidenceIds.length)
        return response(noAnswer[locale]);
      if (
        answer.trim().split(/\s+/u).length > 80 ||
        !evidenceIds.length ||
        containsRefusal(answer) ||
        new Set(evidenceIds).size !== evidenceIds.length
      )
        throw new ChatOutputError("structured_draft");
      const cited = evidenceIds.map((id) => evidence[Number(id.slice(1)) - 1]);
      if (cited.some((row) => !row))
        throw new ChatOutputError("structured_draft");
      let vocabulary: ReturnType<typeof claimVocabulary> | undefined;
      const resolved = await resolve(
        {
          locale,
          citations: cited.map((row) => ({
            chunkVersionId: row.chunk_version_id,
            excerpt: row.metadata.chunk.body,
          })),
        },
        evidence,
        (sources) => {
          vocabulary = claimVocabulary(sources);
        },
      ).catch(() => {
        signal.throwIfAborted();
        throw new ChatOutputError("citation_resolution");
      });
      signal.throwIfAborted();
      if (resolved.errors.length || resolved.citations.length !== cited.length)
        throw new ChatOutputError("citation_resolution");
      if (answerSupportFailure(answer, resolved.citations, cited, vocabulary))
        throw new ChatOutputError("evidence_support");
      return response(answer, resolved.citations);
    },
  };
}
function publicRun(run: ReturnType<typeof createChatBoundary<ChatResponse>>) {
  return async (...args: Parameters<typeof run>): Promise<ChatResponse> => {
    const result = await run(...args);
    if (!result.validated) throw new BoundaryError("provider_failure");
    return result.validated;
  };
}

/** Explicit test/local entry point. Production must use the gated factory below. */
export function createDevelopmentAnswerGenerator(
  options: Options & {
    boundary: Omit<
      Parameters<typeof createChatBoundary<ChatResponse>>[0],
      "prepare" | "reduceContext" | "validateResult"
    >;
    createQueryProvider: (
      observe: (usage: { inputTokens: number }) => void,
    ) => QueryEmbeddingProvider;
  },
) {
  if (options.boundary.environment === "production")
    throw new BoundaryError("invalid_configuration");
  const hooks = policy(options);
  return publicRun(
    createChatBoundary<ChatResponse>({
      ...options.boundary,
      validateResult: hooks.validateResult,
      reduceContext: hooks.reduceContext,
      prepare: (payload, signal, observe, id, limits) =>
        hooks.prepare(
          payload,
          signal,
          options.createQueryProvider(observe),
          id,
          limits,
        ),
    }),
  );
}

/** Lazy server entry: no import/build network, no memory limiter or approval bypass.
 * The caller supplies the already prepared offline release manifest, never a
 * visitor-selected release/path. No indexing, new retrieval or citation system. */
export async function createServerAnswerGenerator(
  options: { release: unknown; root?: string },
  env: Readonly<Record<string, string | undefined>> = process.env,
) {
  try {
    const fingerprint = embeddingFingerprint(
      JSON.parse(env.EMBEDDING_SPACE_JSON ?? "null"),
    );
    if (
      env.EMBEDDING_FINGERPRINT !== fingerprint ||
      env.EMBEDDING_PROVIDER !== "voyage" ||
      env.EMBEDDING_MODEL !== "voyage-context-4" ||
      env.EMBEDDING_DIMENSIONS !== "1024"
    )
      throw new Error();
    const hooks = policy({
      retrieval: { releaseId: env.RAG_CORPUS_RELEASE_ID ?? "", fingerprint },
      release: options.release,
      rpc: createRetrievalRpc({
        url: env.SUPABASE_URL ?? "",
        runtimeToken: env.SUPABASE_RUNTIME_TOKEN ?? "",
        apiKey: env.SUPABASE_PUBLISHABLE_KEY,
      }),
      citations: {
        loadSources: () => resolvePublicSources(options.root ?? process.cwd()),
        loadCv: (locale) => getPublicCv(locale),
      },
    });
    const boundary = await createProductionChatBoundary<ChatResponse>(
      { ...hooks, root: options.root },
      env,
    );
    return { run: publicRun(boundary.run), privacy: boundary.privacy };
  } catch {
    throw new BoundaryError("invalid_configuration");
  }
}
