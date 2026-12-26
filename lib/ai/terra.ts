import "server-only";
import { terraModel } from "./chat-profile";
import {
  LLMError,
  type LLMRequest,
  type CountedProvider,
} from "./llm-provider";
import {
  countResult,
  readResponsesStream,
  responsesPair,
} from "./responses-wire";

export function createTerraProvider(options: {
  apiKey: string;
  maxOutputTokens: number;
  maxInputBytes: number;
  fetcher?: typeof fetch;
}): CountedProvider {
  const { apiKey, maxOutputTokens, maxInputBytes, fetcher = fetch } = options;
  if (
    !/^[!-~]{1,4096}$/.test(apiKey) ||
    !Number.isInteger(maxOutputTokens) ||
    maxOutputTokens < 1 ||
    maxOutputTokens > 1024 ||
    !Number.isInteger(maxInputBytes) ||
    maxInputBytes < 1 ||
    maxInputBytes > 16384
  )
    throw new LLMError("invalid_configuration");
  const proofs = new WeakMap<
    LLMRequest,
    { body: string; tokens: number; signal: AbortSignal }
  >();
  function pair(request: LLMRequest) {
    try {
      const result = responsesPair(terraModel, request, maxOutputTokens);
      if (Buffer.byteLength(result.generation) > maxInputBytes) throw Error();
      return result;
    } catch {
      throw new LLMError("invalid_input");
    }
  }
  async function post(count: boolean, body: string, signal: AbortSignal) {
    signal.throwIfAborted();
    const res = await fetcher(
      "https://api.openai.com/v1/responses" + (count ? "/input_tokens" : ""),
      {
        method: "POST",
        body,
        redirect: "error",
        cache: "no-store",
        signal,
        headers: {
          "Content-Type": "application/json",
          Accept: count ? "application/json" : "text/event-stream",
          Authorization: "Bearer " + apiKey,
        },
      },
    );
    if (!res.ok || signal.aborted) {
      void res.body?.cancel().catch(() => {});
      throw new LLMError(
        res.status === 429 ? "rate_limited" : "provider_failure",
      );
    }
    return res;
  }
  function failure(error: unknown, signal: AbortSignal) {
    if (signal.aborted) return new LLMError("cancelled");
    return error instanceof LLMError
      ? error
      : new LLMError("malformed_response");
  }
  return {
    model: terraModel,
    requiresCountedInput: true,
    async countInput(request, signal) {
      proofs.delete(request);
      if (!signal) throw new LLMError("invalid_configuration");
      try {
        const { count, generation } = pair(request);
        const res = await post(true, count, signal);
        if (
          !res.body ||
          res.headers.get("content-type")?.split(";")[0].trim() !==
            "application/json"
        ) {
          void res.body?.cancel().catch(() => {});
          throw new LLMError("malformed_response");
        }
        const reader = res.body.getReader();
        const abort = () => {
          void reader.cancel().catch(() => {});
        };
        signal.addEventListener("abort", abort, { once: true });
        const chunks: Uint8Array[] = [];
        let size = 0;
        try {
          for (;;) {
            signal.throwIfAborted();
            const { done, value } = await reader.read();
            if (done) break;
            size += value.byteLength;
            if (size > 16384) throw new LLMError("malformed_response");
            chunks.push(value);
          }
        } finally {
          signal.removeEventListener("abort", abort);
          abort();
        }
        signal.throwIfAborted();
        const raw = new TextDecoder("utf-8", { fatal: true }).decode(
          Buffer.concat(chunks),
        );
        if ((raw.match(/:/g) ?? []).length !== 2)
          throw new LLMError("malformed_response");
        const tokens = countResult.parse(JSON.parse(raw)).input_tokens;
        if (pair(request).generation !== generation)
          throw new LLMError("invalid_input");
        // Even an overflow has a count charge. Only the exact passing
        // request can be consumed, once, in this admitted operation.
        if (tokens <= 4096)
          proofs.set(request, { body: generation, tokens, signal });
        return tokens;
      } catch (error) {
        throw failure(error, signal);
      }
    },
    async *stream(request, signal) {
      const proof = proofs.get(request);
      proofs.delete(request);
      if (
        !signal ||
        !proof ||
        signal !== proof.signal ||
        proof.body !== pair(request).generation
      )
        throw new LLMError("invalid_input");
      try {
        const result = await readResponsesStream(
          terraModel,
          await post(false, proof.body, signal),
          signal,
        );
        signal.throwIfAborted();
        if (
          result.usage.inputTokens > proof.tokens ||
          result.billedOutput > maxOutputTokens
        )
          throw new LLMError("output_limit");
        if (result.status !== "draft")
          throw new LLMError(
            result.status === "incomplete" ? "output_limit" : "blocked",
          );
        yield { type: "text", text: result.text };
        signal.throwIfAborted();
        yield {
          type: "done",
          model: terraModel,
          usage: {
            ...result.usage,
            cache: { read: result.cachedInput, write: result.writtenInput },
          },
        };
      } catch (error) {
        throw failure(error, signal);
      }
    },
  };
}
