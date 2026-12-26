import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  llmRequestSchema,
  LLMError,
  type LLMProvider,
  type LLMRequest,
  type LLMUsage,
} from "../ai/llm-provider";
import { locales } from "../../i18n/routing";
import { privateIdentity, safeBoundaryLog } from "./privacy";
import {
  BoundaryError,
  ChatOutputError,
  boundaryConfigSchema,
  type ChatOutputFailure,
  type UsageLimiter,
  type UsageSettlement,
} from "./rate-limit";
import type { terraSpending } from "./terra-spending";
import { completeUsageSchema } from "./usage";
import {
  localAcceptanceLimits,
  type LocalAcceptancePolicy,
} from "./local-acceptance";

const text = z
  .string()
  .min(1)
  .max(800)
  .refine((s) => !!s.trim());
export const chatPayloadSchema = z.strictObject({
  message: text,
  locale: z.enum(locales),
  conversation: z
    .array(z.strictObject({ role: z.enum(["user", "assistant"]), text }))
    .max(12)
    .default([]),
});
export type ChatPayload = z.infer<typeof chatPayloadSchema>;
export type PreparedRequest = {
  request: LLMRequest;
  context: string[];
  /** Descriptive legacy hint only; never evidence for a spending refund. */
  embeddingTokens?: number;
  /** Trusted preparation may return a safe refusal without provider work. */
  answerWithoutGeneration?: string;
};
/** Shared byte measurement for trusted preparation and the unchanged final guard. */
export function preparedRequestBytes(prepared: PreparedRequest) {
  return Buffer.byteLength(JSON.stringify(prepared), "utf8");
}
export type PreparationLimits = Readonly<{
  model?: string;
  maxRequestBytes: number;
  maxOutputTokens: number;
}>;
export type BoundaryResult = {
  requestId: string;
  text: string;
  usage: LLMUsage | undefined;
  countedInputTokens?: number;
};

/** Reusable offline boundary, not an HTTP route or grounded-answer implementation.
 * prepare is trusted server code and may perform ONE bounded query retrieval.
 * The counter must bound the selected model's complete input, including
 * message envelopes. A prepared request can have one smaller counted alternative.
 * requestCostMicrousd MUST cover capped embedding + prompt + output/thinking
 * and any provider overhead at approved current prices. Refund only complete,
 * validated generation and query-embedding usage.
 */
export function createChatBoundary<T = undefined>(options: {
  environment: "production" | "development" | "test";
  executionPolicy?: LocalAcceptancePolicy;
  config: unknown;
  identitySecret: string;
  previousIdentitySecret?: string;
  readTrustedIp?: (headers: Headers) => string;
  assertCostEnvelope?: () => void;
  stagedCost?: ReturnType<typeof terraSpending>;
  settleCost?: (usage: LLMUsage, embeddingTokens: number) => UsageSettlement;
  maxEmbeddingTokens?: number;
  limiter?: UsageLimiter;
  provider: LLMProvider;
  providerMaxOutputTokens: number;
  /** Offline counters remain useful in tests. Production uses the admitted async path. */
  countTokens?: (request: LLMRequest) => number;
  countGenerationInput?: (
    request: LLMRequest,
    signal: AbortSignal,
  ) => Promise<number>;
  /** Explicit synthetic/development verification only; never public production. */
  countOnly?: boolean;
  prepare: (
    payload: ChatPayload,
    signal: AbortSignal,
    onEmbeddingUsage: (usage: { inputTokens: number }) => void,
    requestId: string,
    limits: PreparationLimits,
  ) => Promise<PreparedRequest>;
  /** Returns a smaller request using already retrieved evidence. No I/O. */
  reduceContext?: (prepared: PreparedRequest) => PreparedRequest | undefined;
  /** Runs inside the admitted deadline BEFORE settlement or public delivery. */
  validateResult?: (
    result: BoundaryResult,
    prepared: PreparedRequest,
    signal: AbortSignal,
  ) => Promise<T>;
  log?: (event: ReturnType<typeof safeBoundaryLog>) => void;
}) {
  const parsed = boundaryConfigSchema.safeParse(options.config);
  const executionPolicy = options.executionPolicy;
  const execution = localAcceptanceLimits(executionPolicy);
  if (
    !parsed.success ||
    !options.limiter ||
    options.limiter?.executionPolicy !== options.executionPolicy ||
    (execution &&
      (options.environment !== "test" ||
        options.limiter?.kind !== "distributed" ||
        !options.countGenerationInput ||
        !options.assertCostEnvelope ||
        !options.settleCost ||
        !options.validateResult ||
        !options.maxEmbeddingTokens ||
        options.countOnly)) ||
    (!options.countTokens && !options.countGenerationInput) ||
    (options.reduceContext && !options.countGenerationInput) ||
    (options.countOnly &&
      (options.environment === "production" ||
        !options.countGenerationInput)) ||
    options.identitySecret.length < 32 ||
    (options.environment === "production" &&
      (options.limiter.kind !== "distributed" ||
        !options.countGenerationInput ||
        !options.readTrustedIp ||
        !options.assertCostEnvelope ||
        (!options.settleCost && !options.stagedCost))) ||
    (options.previousIdentitySecret !== undefined &&
      options.previousIdentitySecret.length < 32) ||
    !Number.isSafeInteger(options.providerMaxOutputTokens) ||
    options.providerMaxOutputTokens < 1 ||
    options.providerMaxOutputTokens >
      (parsed.success ? parsed.data.maxOutputTokens : 0)
  )
    throw new BoundaryError("invalid_configuration");
  const config = parsed.data,
    limiter = options.limiter;
  function tokens(request: LLMRequest, ceiling: number) {
    const count = options.countTokens!(request);
    if (!Number.isSafeInteger(count) || count < 1)
      throw new BoundaryError("invalid_configuration");
    if (count > ceiling) throw new BoundaryError("token_limit");
  }
  function parsePrepared(prepared: PreparedRequest) {
    const request = llmRequestSchema.safeParse(prepared.request);
    if (
      !request.success ||
      request.data.messages.at(-1)?.role !== "user" ||
      !Array.isArray(prepared.context) ||
      prepared.context.length > 8 ||
      prepared.context.some((s) => typeof s !== "string") ||
      preparedRequestBytes(prepared) > config.maxRequestBytes
    )
      throw new BoundaryError("invalid_input");
    return request.data;
  }
  return async (
    input: unknown,
    trustedIp: string | Headers,
    externalSignal?: AbortSignal,
  ) => {
    localAcceptanceLimits(executionPolicy);
    const requestId = randomUUID(),
      started = Date.now();
    const controller = new AbortController();
    const abort = () => controller.abort(new BoundaryError("cancelled"));
    externalSignal?.addEventListener("abort", abort, { once: true });
    if (externalSignal?.aborted) abort();
    const timer = setTimeout(
      () => controller.abort(new BoundaryError("timeout")),
      execution?.deadlineMs ?? config.timeoutMs,
    );
    let acquired = false,
      finished = false,
      usage: LLMUsage | undefined;
    let embeddingReports = 0,
      embeddingTokens: number | undefined,
      ambiguousEmbeddingUsage = false;
    const reportEmbeddingUsage = (value: { inputTokens: number }) => {
      embeddingReports++;
      const checked = z
        .strictObject({
          inputTokens: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
        })
        .safeParse(value);
      if (embeddingReports !== 1 || !checked.success) {
        ambiguousEmbeddingUsage = true;
        return;
      }
      embeddingTokens = checked.data.inputTokens;
    };
    let iterator:
      AsyncIterator<import("../ai/llm-provider").LLMEvent> | undefined;
    let code: Parameters<typeof safeBoundaryLog>[0]["code"] = "ok";
    let outputFailure: ChatOutputFailure | undefined;
    let readingOutput = false;
    async function bounded<T>(operation: () => Promise<T>): Promise<T> {
      controller.signal.throwIfAborted();
      return new Promise<T>((resolve, reject) => {
        const onAbort = () => reject(controller.signal.reason);
        controller.signal.addEventListener("abort", onAbort, { once: true });
        Promise.resolve()
          .then(() => {
            controller.signal.throwIfAborted();
            return operation();
          })
          .then(resolve, reject)
          .finally(() =>
            controller.signal.removeEventListener("abort", onAbort),
          );
      });
    }
    try {
      controller.signal.throwIfAborted();
      const payload = chatPayloadSchema.safeParse(input);
      if (
        !payload.success ||
        Buffer.byteLength(JSON.stringify(payload.data), "utf8") >
          config.maxRequestBytes
      )
        throw new BoundaryError("invalid_input");
      const incoming: LLMRequest = {
        system: "Visitor request",
        messages: [
          ...payload.data.conversation,
          { role: "user", text: payload.data.message },
        ],
      };
      if (!options.countGenerationInput)
        tokens(incoming, config.maxInputTokens);
      options.assertCostEnvelope?.();
      const ip =
        options.environment === "production"
          ? trustedIp instanceof Headers
            ? options.readTrustedIp!(trustedIp)
            : ""
          : typeof trustedIp === "string"
            ? trustedIp
            : "";
      const identity = privateIdentity(
        ip,
        options.identitySecret,
        options.previousIdentitySecret,
      );
      await bounded(() =>
        limiter
          .acquire({ requestId, ...identity, config }, controller.signal)
          .then(() => {
            if (controller.signal.aborted) {
              void Promise.resolve()
                .then(() => limiter.finish(requestId))
                .catch(() => {});
              return;
            }
            acquired = true;
          }),
      ).catch((error: unknown) => {
        if (error instanceof BoundaryError) throw error;
        throw new BoundaryError("unavailable");
      });
      let prepared = await bounded(() =>
        options.prepare(
          payload.data,
          controller.signal,
          reportEmbeddingUsage,
          requestId,
          {
            model: options.provider.model,
            maxRequestBytes: config.maxRequestBytes,
            maxOutputTokens: config.maxOutputTokens,
          },
        ),
      );
      if (
        embeddingTokens !== undefined &&
        options.maxEmbeddingTokens !== undefined &&
        embeddingTokens > options.maxEmbeddingTokens
      )
        throw new BoundaryError("token_limit");
      let request = parsePrepared(prepared);
      if (prepared.answerWithoutGeneration !== undefined) {
        if (
          typeof prepared.answerWithoutGeneration !== "string" ||
          !prepared.answerWithoutGeneration.trim() ||
          !options.validateResult
        )
          throw new BoundaryError("invalid_input");
        const result: BoundaryResult = {
          requestId,
          text: prepared.answerWithoutGeneration,
          usage: undefined,
        };
        const validated = await bounded(() =>
          options.validateResult!(result, prepared, controller.signal),
        );
        // No complete generation usage: retain reservation, including any query cost.
        return { ...result, validated };
      }
      const billing = options.stagedCost;
      const counts: number[] = [];
      const knownEmbedding = () => {
        if (
          ambiguousEmbeddingUsage ||
          embeddingReports !== 1 ||
          !embeddingTokens
        )
          throw new BoundaryError("spending_limit");
        return embeddingTokens;
      };
      let countedInputTokens: number | undefined;
      if (options.countGenerationInput) {
        const ceiling = Math.min(
          config.maxInputTokens,
          config.maxContextTokens,
        );
        const count = async (candidate: LLMRequest) => {
          const allowance = billing?.beforeCount(
            knownEmbedding(),
            counts,
            candidate,
          );
          let total: number;
          try {
            total = await bounded(() =>
              options.countGenerationInput!(candidate, controller.signal),
            );
          } catch (error) {
            if (
              !billing &&
              error instanceof LLMError &&
              error.code === "input_limit"
            )
              return;
            if (error instanceof LLMError && error.code === "invalid_input")
              throw new BoundaryError("token_limit");
            throw error;
          }
          if (!Number.isSafeInteger(total) || total < 1)
            throw new BoundaryError("provider_failure");
          if (allowance !== undefined && total > allowance)
            throw new BoundaryError("spending_limit");
          counts.push(total);
          // Both ceilings apply to the complete counted input.
          return total <= ceiling ? total : undefined;
        };
        countedInputTokens = await count(request);
        if (countedInputTokens === undefined) {
          controller.signal.throwIfAborted();
          const reduced = options.reduceContext?.(prepared);
          if (!reduced || reduced.answerWithoutGeneration !== undefined)
            throw new BoundaryError("token_limit");
          request = parsePrepared(reduced);
          if (preparedRequestBytes(reduced) >= preparedRequestBytes(prepared))
            throw new BoundaryError("invalid_input");
          prepared = reduced;
          countedInputTokens = await count(request);
        }
        if (countedInputTokens === undefined)
          throw new BoundaryError("token_limit");
      } else if (prepared.context.length)
        tokens(
          {
            system: "Context",
            messages: [{ role: "user", text: prepared.context.join("\n") }],
          },
          config.maxContextTokens,
        );
      if (!options.countGenerationInput) tokens(request, config.maxInputTokens);
      if (options.countOnly)
        return {
          requestId,
          text: "",
          usage: undefined,
          countedInputTokens: countedInputTokens!,
          validated: undefined as T | undefined,
        };
      billing?.beforeGeneration(knownEmbedding(), counts);
      readingOutput = true;
      iterator = options.provider
        .stream(request, controller.signal)
        [Symbol.asyncIterator]();
      let answer = "",
        done = false;
      for (;;) {
        const next = await bounded(() => iterator!.next());
        if (next.done) break;
        if (done) throw new ChatOutputError("stream_decoding");
        if (next.value.type === "text") {
          answer += next.value.text;
          if (Buffer.byteLength(answer, "utf8") > config.maxOutputTokens * 32)
            throw new BoundaryError("token_limit");
        } else {
          const validatedUsage = completeUsageSchema.safeParse(
            next.value.usage,
          );
          if (!validatedUsage.success)
            throw new ChatOutputError("stream_decoding");
          usage = validatedUsage.data;
          if (
            usage.inputTokens > config.maxInputTokens ||
            usage.outputTokens + usage.thinkingTokens > config.maxOutputTokens
          )
            throw new BoundaryError("token_limit");
          done = true;
        }
      }
      if (!done) throw new ChatOutputError("stream_decoding");
      readingOutput = false;
      const result: BoundaryResult = {
        requestId,
        text: answer,
        usage: usage!,
        countedInputTokens,
      };
      const validated = options.validateResult
        ? await bounded(() =>
            options.validateResult!(result, prepared, controller.signal),
          )
        : undefined;
      let settlement: UsageSettlement | undefined;
      // Returned hints are not usage evidence. Only one request-local validated
      // observer report plus a complete provider stream can authorize a refund.
      if (billing)
        settlement = billing.settle(knownEmbedding(), counts, usage!);
      else if (
        options.settleCost &&
        !ambiguousEmbeddingUsage &&
        embeddingReports === 1 &&
        embeddingTokens !== undefined
      )
        settlement = options.settleCost(usage!, embeddingTokens);
      await bounded(() =>
        settlement
          ? limiter.finish(requestId, usage, settlement)
          : limiter.finish(requestId, usage),
      ).catch(() => {
        throw new BoundaryError("unavailable");
      });
      finished = true;
      // Raw text stays internal; answer workflows expose only validated results.
      return { ...result, validated };
    } catch (error) {
      if (error instanceof LLMError) usage = error.usage;
      const safe = controller.signal.aborted
        ? (controller.signal.reason as BoundaryError)
        : error instanceof BoundaryError
          ? error
          : error instanceof LLMError &&
              (error.code === "rate_limited" ||
                error.code === "timeout" ||
                error.code === "cancelled")
            ? new BoundaryError(error.code)
            : new BoundaryError("provider_failure");
      code = safe.code;
      if (!controller.signal.aborted) {
        if (error instanceof ChatOutputError)
          outputFailure = error.outputFailure;
        if (
          readingOutput &&
          error instanceof LLMError &&
          error.code === "malformed_response"
        )
          outputFailure = "stream_decoding";
      }
      throw Object.assign(new BoundaryError(safe.code), { requestId });
    } finally {
      clearTimeout(timer);
      externalSignal?.removeEventListener("abort", abort);
      controller.abort();
      void Promise.resolve()
        .then(() => iterator?.return?.())
        .catch(() => {});
      // A failed finish retains the full reservation; never enables more spend.
      if (acquired && !finished)
        void Promise.resolve()
          .then(() => limiter.finish(requestId, usage))
          .catch(() => {});
      try {
        options.log?.(
          safeBoundaryLog({
            requestId,
            code,
            elapsedMs: Date.now() - started,
            outputFailure,
          }),
        );
      } catch {
        /* Logging cannot change request outcome. */
      }
    }
  };
}
