import "server-only";
import { z } from "zod";
import {
  LLMError,
  type LLMProvider,
  type LLMRequest,
  type LLMUsage,
} from "./llm-provider";
import { serializeGeminiRequest } from "./gemini-request";
import {
  observeGeminiHttpFailure,
  type GeminiHttpFailureObserver,
} from "./gemini-diagnostics";

import { geminiModel } from "./chat-profile";
export const GEMINI_MODEL = geminiModel;
export const GEMINI_MAX_COUNTED_INPUT_TOKENS = 4096;
const configSchema = z.strictObject({
  model: z.literal(GEMINI_MODEL).default(GEMINI_MODEL),
  apiKey: z.string().regex(/^[\x21-\x7e]{1,4096}$/),
  maxOutputTokens: z.number().int().min(1).max(8192).default(1024),
  timeoutMs: z.number().int().min(1).max(60_000).default(20_000),
  maxInputBytes: z.number().int().min(1).max(32_768).default(16_384),
  requireCountedInput: z.boolean().default(false),
});
export interface GeminiProvider extends LLMProvider {
  readonly requiresCountedInput: boolean;
  countInput(request: LLMRequest, signal?: AbortSignal): Promise<number>;
}
const countSchema = z
  .strictObject({
    totalTokens: z.number().int().positive(),
    cachedContentTokenCount: z.literal(0).optional(),
    promptTokensDetails: z
      .array(
        z.strictObject({
          modality: z.literal("TEXT"),
          tokenCount: z.number().int().positive(),
        }),
      )
      .length(1)
      .optional(),
    cacheTokensDetails: z.array(z.never()).max(0).optional(),
  })
  .refine(
    (v) =>
      !v.promptTokensDetails ||
      v.promptTokensDetails[0].tokenCount === v.totalTokens,
  );
const tokens = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const chunkSchema = z.object({
  error: z.never().optional(),
  modelVersion: z
    .string()
    .regex(
      new RegExp(
        `^${GEMINI_MODEL.replaceAll(".", "\\.")}(?:-[a-zA-Z0-9.-]+)?$`,
      ),
    )
    .optional(),
  promptFeedback: z.object({ blockReason: z.string().optional() }).optional(),
  candidates: z
    .array(
      z.object({
        index: z.literal(0).optional(),
        finishReason: z.string().optional(),
        content: z
          .object({
            role: z.literal("model").optional(),
            parts: z
              .array(
                z.strictObject({
                  text: z.string(),
                  thought: z.boolean().optional(),
                  thoughtSignature: z.string().optional(),
                }),
              )
              .max(128),
          })
          .optional(),
      }),
    )
    .max(1)
    .optional(),
  usageMetadata: z
    .object({
      promptTokenCount: tokens,
      candidatesTokenCount: tokens.default(0),
      thoughtsTokenCount: tokens.default(0),
      totalTokenCount: tokens,
      toolUsePromptTokenCount: z.literal(0).optional(),
    })
    .optional(),
});

/** One REST path; no SDK, retries, tools, caching, fallback or import-time I/O. */
export function createGeminiProvider(
  options: z.input<typeof configSchema> & {
    fetcher?: typeof fetch;
    onHttpFailure?: GeminiHttpFailureObserver;
  },
): GeminiProvider {
  const { fetcher = fetch, onHttpFailure, ...input } = options;
  const parsed = configSchema.safeParse(input);
  if (!parsed.success) throw new LLMError("invalid_configuration");
  const config = parsed.data;
  const proofs = new WeakMap<
    LLMRequest,
    { body: string; tokens: number; expires: number }
  >();
  return {
    model: config.model,
    requiresCountedInput: config.requireCountedInput,
    async countInput(request, signal) {
      proofs.delete(request);
      const body = serializeGeminiRequest(
        request,
        config.maxOutputTokens,
        config.maxInputBytes,
      );
      const generationBody = JSON.parse(body);
      const { responseMimeType, responseJsonSchema } =
        generationBody.generationConfig;
      // countTokens can omit the schema. Reserve one token per UTF-8 byte
      // of the exact request's structured-output configuration.
      const schemaReserve = responseJsonSchema
        ? Buffer.byteLength(
            JSON.stringify({ responseMimeType, responseJsonSchema }),
            "utf8",
          )
        : 0;
      if (config.maxOutputTokens > 1024)
        throw new LLMError("invalid_configuration");
      const controller = new AbortController();
      const abort = () => controller.abort(new LLMError("cancelled"));
      signal?.addEventListener("abort", abort, { once: true });
      if (signal?.aborted) abort();
      const timer = setTimeout(
        () => controller.abort(new LLMError("timeout")),
        config.timeoutMs,
      );
      let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
      async function bounded<T>(operation: () => Promise<T>): Promise<T> {
        controller.signal.throwIfAborted();
        return new Promise<T>((resolve, reject) => {
          const stop = () => reject(controller.signal.reason);
          controller.signal.addEventListener("abort", stop, { once: true });
          Promise.resolve()
            .then(() => {
              controller.signal.throwIfAborted();
              return operation();
            })
            .then(resolve, reject)
            .finally(() =>
              controller.signal.removeEventListener("abort", stop),
            );
        });
      }
      try {
        const response = await bounded(() =>
          fetcher(
            `https://generativelanguage.googleapis.com/v1beta/models/${config.model}:countTokens`,
            {
              method: "POST",
              cache: "no-store",
              redirect: "error",
              signal: controller.signal,
              headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
                "x-goog-api-key": config.apiKey,
              },
              body: JSON.stringify({
                generateContentRequest: {
                  model: `models/${config.model}`,
                  ...generationBody,
                },
              }),
            },
          ).then((response) => {
            if (controller.signal.aborted) {
              void response.body?.cancel().catch(() => {});
              controller.signal.throwIfAborted();
            }
            return response;
          }),
        );
        if (!response.ok) {
          await bounded(() =>
            observeGeminiHttpFailure(
              response,
              "countTokens",
              controller.signal,
              config.apiKey,
              onHttpFailure,
            ),
          );
          throw new LLMError(
            response.status === 429
              ? "rate_limited"
              : response.status === 401 || response.status === 403
                ? "authentication_failure"
                : response.status === 404
                  ? "model_unavailable"
                  : "provider_failure",
          );
        }
        reader = response.body?.getReader();
        if (
          !reader ||
          response.headers
            .get("content-type")
            ?.split(";")[0]
            .trim()
            .toLowerCase() !== "application/json"
        )
          throw new LLMError("malformed_response");
        const chunks: Uint8Array[] = [];
        let bytes = 0;
        for (;;) {
          const { done, value } = await bounded(() => reader!.read());
          if (done) break;
          bytes += value.byteLength;
          if (bytes > 16384) throw new LLMError("malformed_response");
          chunks.push(value);
        }
        const text = new TextDecoder("utf-8", { fatal: true }).decode(
          Buffer.concat(chunks),
        );
        // Reject duplicate JSON keys, including escaped spellings. The allowed
        // text-only response has no repeated keys, even in optional details.
        const keys = [...text.matchAll(/"(?:[^"\\]|\\.)*"\s*:/g)].map((m) =>
          JSON.parse(m[0].slice(0, m[0].lastIndexOf(":"))),
        );
        if (new Set(keys).size !== keys.length)
          throw new LLMError("malformed_response");
        const raw: unknown = JSON.parse(text);
        const counted = countSchema.safeParse(raw);
        if (!counted.success) throw new LLMError("malformed_response");
        controller.signal.throwIfAborted();
        if (
          serializeGeminiRequest(
            request,
            config.maxOutputTokens,
            config.maxInputBytes,
          ) !== body
        )
          throw new LLMError("invalid_input");
        const tokens = counted.data.totalTokens + schemaReserve;
        if (tokens > GEMINI_MAX_COUNTED_INPUT_TOKENS)
          throw new LLMError("input_limit");
        proofs.set(request, {
          body,
          tokens,
          expires: Date.now() + config.timeoutMs,
        });
        return tokens;
      } catch (error) {
        if (controller.signal.aborted)
          throw new LLMError((controller.signal.reason as LLMError).code);
        if (error instanceof LLMError) throw error;
        throw new LLMError(
          error instanceof SyntaxError || (error instanceof TypeError && reader)
            ? "malformed_response"
            : "provider_failure",
        );
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener("abort", abort);
        controller.abort();
        if (reader) void reader.cancel().catch(() => {});
      }
    },
    async *stream(request, signal) {
      const body = serializeGeminiRequest(
        request,
        config.maxOutputTokens,
        config.maxInputBytes,
      );
      const proof = proofs.get(request);
      proofs.delete(request);
      if (
        config.requireCountedInput &&
        (!proof || proof.body !== body || proof.expires <= Date.now())
      )
        throw new LLMError("invalid_input");
      const controller = new AbortController();
      const abort = () => controller.abort(new LLMError("cancelled"));
      signal?.addEventListener("abort", abort, { once: true });
      if (signal?.aborted) abort();
      const timer = setTimeout(
        () => controller.abort(new LLMError("timeout")),
        config.timeoutMs,
      );
      let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
      // Race injected transports too: a non-cooperative mock cannot defeat the deadline.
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
      let usage: LLMUsage | undefined;
      try {
        const response = await bounded(() =>
          fetcher(
            `https://generativelanguage.googleapis.com/v1beta/models/${config.model}:streamGenerateContent?alt=sse`,
            {
              method: "POST",
              cache: "no-store",
              redirect: "error",
              signal: controller.signal,
              headers: {
                "Content-Type": "application/json",
                Accept: "text/event-stream",
                "x-goog-api-key": config.apiKey,
              },
              body,
            },
          ).then((response) => {
            if (controller.signal.aborted) {
              void response.body?.cancel().catch(() => {});
              controller.signal.throwIfAborted();
            }
            return response;
          }),
        );
        if (!response.ok) {
          await bounded(() =>
            observeGeminiHttpFailure(
              response,
              "streamGenerateContent",
              controller.signal,
              config.apiKey,
              onHttpFailure,
            ),
          );
          throw new LLMError(
            response.status === 401 || response.status === 403
              ? "authentication_failure"
              : response.status === 429
                ? "rate_limited"
                : response.status === 404
                  ? "model_unavailable"
                  : "provider_failure",
          );
        }
        reader = response.body?.getReader();
        if (
          !reader ||
          response.headers
            .get("content-type")
            ?.split(";")[0]
            .trim()
            .toLowerCase() !== "text/event-stream"
        )
          throw new LLMError("malformed_response");
        const decoder = new TextDecoder("utf-8", { fatal: true });
        let pending = "",
          bytes = 0,
          outputBytes = 0,
          hasText = false,
          finished = false;
        for (;;) {
          const { done, value } = await bounded(() => reader!.read());
          if (value) {
            bytes += value.byteLength;
            if (bytes > 2_097_152) throw new LLMError("output_limit", usage);
          }
          pending += decoder.decode(value, { stream: !done });
          let separator: RegExpExecArray | null;
          while ((separator = /\r?\n\r?\n/.exec(pending))) {
            controller.signal.throwIfAborted();
            const frame = pending.slice(0, separator.index);
            pending = pending.slice(separator.index + separator[0].length);
            const data = frame
              .split(/\r?\n/)
              .filter((line) => line.startsWith("data:"))
              .map((line) => line.slice(5).replace(/^ /, ""))
              .join("\n");
            if (!data) continue;
            const result = chunkSchema.safeParse(JSON.parse(data));
            if (!result.success)
              throw new LLMError("malformed_response", usage);
            const chunk = result.data;
            if (
              !chunk.candidates?.length &&
              !chunk.usageMetadata &&
              !chunk.promptFeedback
            )
              throw new LLMError("malformed_response", usage);
            if (chunk.usageMetadata) {
              const u = chunk.usageMetadata;
              if (
                u.totalTokenCount !==
                u.promptTokenCount +
                  u.candidatesTokenCount +
                  u.thoughtsTokenCount
              )
                throw new LLMError("malformed_response", usage);
              const next = {
                inputTokens: u.promptTokenCount,
                outputTokens: u.candidatesTokenCount,
                thinkingTokens: u.thoughtsTokenCount,
                totalTokens: u.totalTokenCount,
              };
              if (
                usage &&
                Object.keys(next).some(
                  (key) =>
                    next[key as keyof typeof next] <
                    usage![key as keyof typeof next],
                )
              )
                throw new LLMError("malformed_response", usage);
              usage = next;
              if (
                config.requireCountedInput &&
                usage.inputTokens > proof!.tokens
              )
                throw new LLMError("malformed_response", usage);
              if (
                usage.outputTokens + usage.thinkingTokens >
                config.maxOutputTokens
              )
                throw new LLMError("output_limit", usage);
            }
            if (
              chunk.promptFeedback?.blockReason &&
              chunk.promptFeedback.blockReason !== "BLOCK_REASON_UNSPECIFIED"
            )
              throw new LLMError("blocked", usage);
            const candidate = chunk.candidates?.[0];
            if (!candidate) continue;
            if (finished) throw new LLMError("malformed_response", usage);
            if (candidate.finishReason && candidate.finishReason !== "STOP")
              throw new LLMError(
                candidate.finishReason === "MAX_TOKENS"
                  ? "output_limit"
                  : "blocked",
                usage,
              );
            for (const part of candidate.content?.parts ?? []) {
              controller.signal.throwIfAborted();
              if (part.thought) continue;
              outputBytes += Buffer.byteLength(part.text, "utf8");
              if (outputBytes > config.maxOutputTokens * 32)
                throw new LLMError("output_limit", usage);
              hasText ||= !!part.text.trim();
              if (part.text) yield { type: "text", text: part.text };
            }
            finished = candidate.finishReason === "STOP";
          }
          if (done) break;
        }
        if (
          pending.trim() ||
          !finished ||
          !hasText ||
          !usage ||
          usage.inputTokens === 0 ||
          usage.outputTokens === 0
        )
          throw new LLMError("malformed_response", usage);
        controller.signal.throwIfAborted();
        yield { type: "done", model: config.model, usage };
      } catch (error) {
        if (controller.signal.aborted)
          throw new LLMError(
            (controller.signal.reason as LLMError).code,
            usage,
          );
        if (error instanceof LLMError) throw error;
        throw new LLMError(
          error instanceof SyntaxError ||
            (error instanceof TypeError && reader !== undefined)
            ? "malformed_response"
            : "provider_failure",
          usage,
        );
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener("abort", abort);
        controller.abort();
        if (reader) void reader.cancel().catch(() => {});
      }
    },
  };
}

/** Invoke only at runtime; static build/imports require no AI or admin secrets. */
export function createServerLLMProvider(
  env: Readonly<Record<string, string | undefined>> = process.env,
  fetcher?: typeof fetch,
  requireCountedInput = false,
  onHttpFailure?: GeminiHttpFailureObserver,
): GeminiProvider {
  if ((env.LLM_PROVIDER ?? "gemini") !== "gemini")
    throw new LLMError("invalid_configuration");
  const number = (key: string) =>
    env[key] === undefined
      ? undefined
      : /^\d+$/.test(env[key]!)
        ? Number(env[key])
        : NaN;
  return createGeminiProvider({
    apiKey: env.GEMINI_API_KEY ?? "",
    model: (env.LLM_CHAT_MODEL ?? GEMINI_MODEL) as typeof GEMINI_MODEL,
    maxOutputTokens: number("LLM_MAX_OUTPUT_TOKENS"),
    timeoutMs: number("LLM_TIMEOUT_MS"),
    maxInputBytes: number("LLM_MAX_INPUT_BYTES"),
    fetcher,
    requireCountedInput,
    onHttpFailure,
  });
}
