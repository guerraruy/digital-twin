import "server-only";
import type { QueryEmbeddingProvider } from "../ai/embedding-provider";
import { embeddingFingerprint } from "../ai/embedding-provider";
import { createRetrievalRpc } from "../supabase/server";
import { resolvePublicSources } from "./manifest";
import { getPublicCv } from "../cv/public";
import { createCitationResolver } from "./citations";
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
  employmentQuestion,
  answerContextBudget,
  noAnswer,
  privateContactQuestion,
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
      const evidence = privateContactQuestion(payload.message)
        ? []
        : await createRetriever(config, {
            embeddings: query,
            rpc: options.rpc,
          })({ question: payload.message }, signal);
      signal.throwIfAborted();
      // Verify every retrieved candidate before any of it reaches the provider.
      const authorized = await resolve(
        {
          locale: payload.locale,
          citations: evidence.map((row) => ({
            chunkVersionId: row.chunk_version_id,
            excerpt: row.metadata.chunk.body,
          })),
        },
        evidence,
      );
      signal.throwIfAborted();
      if (
        authorized.errors.length ||
        authorized.citations.length !== evidence.length
      )
        throw new BoundaryError("provider_failure");

      const needsCv = employmentQuestion(payload.message);
      const cvIndex = needsCv
        ? evidence.findIndex(
            (row) =>
              row.evidence_kind === "employment" ||
              row.evidence_kind === "cv_section",
          )
        : -1;
      if (!evidence.length || (needsCv && cvIndex < 0)) {
        const refusal: PreparedRequest = {
          request: {
            system: "No generation: safe refusal.",
            messages: [{ role: "user", text: payload.message }],
          },
          context: [],
          answerWithoutGeneration: noAnswer[payload.locale],
        };
        states.set(refusal, { locale: payload.locale, evidence: [] });
        return refusal;
      }
      // A CV question must retain its highest-ranked CV evidence even if it
      // appeared below course chunks in the semantic results.
      if (cvIndex > 0) evidence.unshift(...evidence.splice(cvIndex, 1));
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
          preparedRequestBytes(prepared) > limits.maxRequestBytes ||
          Buffer.byteLength(
            serializeGeminiRequest(
              request,
              limits.maxOutputTokens,
              limits.maxRequestBytes,
            ),
          ) > answerContextBudget.maxSerializedRequestBytes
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
          (payload.conversation.length
            ? makeCandidate(ranked, payload.conversation)
            : undefined) ?? withoutHistory;
        // The token guard allows one smaller count. Retain the ranked prefix
        // except for its last chunk, and keep the full current question.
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
      if (prepared.answerWithoutGeneration) return response(noAnswer[locale]);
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
        !evidenceIds.length ||
        answer === noAnswer[locale] ||
        new Set(evidenceIds).size !== evidenceIds.length
      )
        throw new ChatOutputError("structured_draft");
      const cited = evidenceIds.map((id) => evidence[Number(id.slice(1)) - 1]);
      if (cited.some((row) => !row))
        throw new ChatOutputError("structured_draft");
      const resolved = await resolve(
        {
          locale,
          citations: cited.map((row) => ({
            chunkVersionId: row.chunk_version_id,
            excerpt: row.metadata.chunk.body,
          })),
        },
        evidence,
      ).catch(() => {
        signal.throwIfAborted();
        throw new ChatOutputError("citation_resolution");
      });
      signal.throwIfAborted();
      if (resolved.errors.length || resolved.citations.length !== cited.length)
        throw new ChatOutputError("citation_resolution");
      if (answerSupportFailure(answer, resolved.citations, evidence))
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
