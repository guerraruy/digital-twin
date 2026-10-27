import "server-only";
import { canonicalJson } from "../cv/normalize";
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
import {
  employmentQuestion,
  answerContextBudget,
  noAnswer,
  privateContactQuestion,
  prompt,
  supportedParagraphs,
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
import { BoundaryError } from "../security/rate-limit";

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
      payload: ChatPayload;
      evidence: RetrievedEvidence[];
      refusal: boolean;
    }
  >();
  return {
    async prepare(
      payload: ChatPayload,
      signal: AbortSignal,
      query: QueryEmbeddingProvider,
      requestId: string,
      limits: PreparationLimits,
    ): Promise<PreparedRequest> {
      signal.throwIfAborted();
      const privateQuestion = privateContactQuestion(payload.message);
      let evidence = privateQuestion
        ? []
        : await createRetriever(config, {
            embeddings: query,
            rpc: options.rpc,
          })({ question: payload.message }, signal);
      signal.throwIfAborted();
      // Resolve ALL input evidence before sending any of it to Gemini. Never let
      // revoked, stale or malformed retrieved rows influence generation.
      const authorized = await resolve(
        {
          locale: payload.locale,
          citations: evidence.map((r) => ({
            chunkVersionId: r.chunk_version_id,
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
      let refusal =
        !evidence.length ||
        (employmentQuestion(payload.message) &&
          !evidence.some(
            (r) =>
              r.source_type === "cv" &&
              (r.evidence_kind === "employment" ||
                r.evidence_kind === "cv_section"),
          ));
      const decline = () => ({
        request: {
          system: "No generation: safe refusal.",
          messages: [{ role: "user" as const, text: payload.message }],
        },
        context: [],
      });
      let built: Pick<PreparedRequest, "request" | "context"> = decline();
      if (!refusal) {
        // Keep complete ranked chunks, with room for fixed instructions, history
        // and citation metadata. This byte target is not a token estimate; count
        // the single final request officially before any generation.
        let fits = false;
        for (
          let count = Math.min(evidence.length, answerContextBudget.maxChunks);
          count > 0;
          count--
        ) {
          const selected = evidence.slice(0, count);
          const prompted = prompt(
            payload,
            requestId,
            config.releaseId,
            selected,
            authorized.citations.slice(0, count),
          );
          const candidate = {
            request: prompted.request,
            context: selected.map((r) => r.content),
          };
          if (
            llmRequestSchema.safeParse(candidate.request).success &&
            preparedRequestBytes(candidate) <= limits.maxRequestBytes &&
            Buffer.byteLength(
              serializeGeminiRequest(
                candidate.request,
                limits.maxOutputTokens,
                limits.maxRequestBytes,
              ),
              "utf8",
            ) <= answerContextBudget.maxSerializedRequestBytes
          ) {
            evidence = selected;
            // An employment question still needs CV evidence after packing.
            refusal =
              employmentQuestion(payload.message) &&
              !selected.some(
                (r) =>
                  r.source_type === "cv" &&
                  (r.evidence_kind === "employment" ||
                    r.evidence_kind === "cv_section"),
              );
            built = candidate;
            fits = true;
            break;
          }
        }
        if (!fits) throw new BoundaryError("invalid_input");
        if (refusal) built = decline();
      }
      const prepared: PreparedRequest = {
        ...built,
        ...(refusal
          ? { answerWithoutGeneration: noAnswer[payload.locale] }
          : {}),
      };
      states.set(prepared, { payload, evidence, refusal });
      return prepared;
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
      const { payload, evidence, refusal } = state;
      if (refusal)
        return chatResponseSchema.parse({
          answer: noAnswer[payload.locale],
          locale: payload.locale,
          citations: [],
          corpusReleaseId: config.releaseId,
          requestId: result.requestId,
        });
      let raw: unknown;
      try {
        raw = JSON.parse(result.text);
        // Require an unambiguous JSON document; ignore insignificant whitespace,
        // but never accept duplicate keys hidden by JSON.parse's last-key rule.
        let compact = "",
          quoted = false,
          escaped = false;
        for (const c of result.text.trim()) {
          if (quoted || !/\s/u.test(c)) compact += c;
          if (escaped) {
            escaped = false;
            continue;
          }
          if (quoted && c === "\\") {
            escaped = true;
            continue;
          }
          if (c === '"') quoted = !quoted;
        }
        if (JSON.stringify(raw) !== compact) throw new Error();
      } catch {
        throw new BoundaryError("provider_failure");
      }
      const parsed = chatResponseSchema.safeParse(raw);
      if (!parsed.success) throw new BoundaryError("provider_failure");
      const draft = parsed.data;
      if (
        draft.locale !== payload.locale ||
        draft.corpusReleaseId !== config.releaseId ||
        draft.requestId !== result.requestId
      )
        throw new BoundaryError("provider_failure");
      if (!draft.citations.length) {
        if (draft.answer !== noAnswer[payload.locale])
          throw new BoundaryError("provider_failure");
        return draft;
      }
      if (
        draft.answer === noAnswer[payload.locale] ||
        new Set(draft.citations.map((c) => c.chunkVersionId)).size !==
          draft.citations.length
      )
        throw new BoundaryError("provider_failure");
      const resolved = await resolve(
        {
          locale: payload.locale,
          citations: draft.citations.map((c) => ({
            chunkVersionId: c.chunkVersionId,
            excerpt: c.excerpt,
          })),
        },
        evidence,
      );
      signal.throwIfAborted();
      if (
        resolved.errors.length ||
        canonicalJson(resolved.citations) !== canonicalJson(draft.citations) ||
        !supportedParagraphs(draft.answer, resolved.citations, evidence)
      )
        throw new BoundaryError("provider_failure");
      // Return server-resolved references only. Text is still subject to the
      // documented semantic-grounding limitation; no second paid verifier.
      return { ...draft, citations: resolved.citations };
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
      "prepare" | "validateResult"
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
