import "server-only";
import { z } from "zod";
import { GEMINI_MODEL } from "../ai/gemini";
import type { LLMUsage } from "../ai/llm-provider";
import {
  BoundaryError,
  type UsageSettlement,
  type BoundaryConfig,
} from "./rate-limit";
import { completeUsageSchema } from "./usage";

// Published standard paid rates. Fail closed at the internal pricing review deadline.
export const mvpPricing = Object.freeze({
  version: `${GEMINI_MODEL}-voyage-context-4-2026-12-01`,
  validUntil: Date.UTC(2027, 2, 1),
  inputMicrousdPerMillion: 300000,
  outputMicrousdPerMillion: 2500000,
  embeddingMicrousdPerMillion: 120000,
});
const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);

/** Round UP independently per provider, using integer arithmetic throughout. */
export function estimatedCost(
  usage: LLMUsage,
  embeddingTokens: number,
  now = Date.now(),
): UsageSettlement {
  if (
    !completeUsageSchema.safeParse(usage).success ||
    !count.positive().safeParse(embeddingTokens).success ||
    now >= mvpPricing.validUntil
  )
    throw new BoundaryError("invalid_configuration");
  const million = BigInt(1000000);
  const round = (n: bigint) => (n + million - BigInt(1)) / million;
  const result =
    round(
      BigInt(usage.inputTokens) * BigInt(mvpPricing.inputMicrousdPerMillion) +
        (BigInt(usage.outputTokens) + BigInt(usage.thinkingTokens)) *
          BigInt(mvpPricing.outputMicrousdPerMillion),
    ) +
    round(
      BigInt(embeddingTokens) * BigInt(mvpPricing.embeddingMicrousdPerMillion),
    );
  if (result > BigInt(Number.MAX_SAFE_INTEGER))
    throw new BoundaryError("spending_limit");
  return { costMicrousd: Number(result), pricingVersion: mvpPricing.version };
}

/** Published endpoint maximum, deliberately broader than the 32K singleton,
 * auto-chunking-disabled limit. Covers query-prefix/tokenizer uncertainty without
 * claiming a local token count. One request only; no batching or auto-chunking.
 * https://docs.voyageai.com/docs/contextualized-chunk-embeddings */
export const voyageQueryReservationTokens = 120000;

/** Derive a cap from the approved money allowance; never raise the allowance.
 * Gemini still needs a verified full-input counter to enforce this cap. */
export function affordableInputTokens(
  outputTokens = 1024,
  embeddingTokens = voyageQueryReservationTokens,
) {
  if (
    ![outputTokens, embeddingTokens].every(
      (n) => Number.isSafeInteger(n) && n > 0,
    ) ||
    outputTokens > 1024 ||
    embeddingTokens > voyageQueryReservationTokens
  )
    throw new BoundaryError("invalid_configuration");
  const million = BigInt(1000000),
    ceil = (n: bigint) => (n + million - BigInt(1)) / million;
  const query = ceil(
    BigInt(embeddingTokens) * BigInt(mvpPricing.embeddingMicrousdPerMillion),
  );
  const remainder =
    (BigInt(20000) - query) * million -
    BigInt(outputTokens) * BigInt(mvpPricing.outputMicrousdPerMillion);
  if (remainder <= BigInt(0)) throw new BoundaryError("spending_limit");
  return Number(remainder / BigInt(mvpPricing.inputMicrousdPerMillion));
}

/** The caller must supply a verified bound for the single Voyage query too. */
export function assertCostEnvelope(
  config: BoundaryConfig,
  maxEmbeddingTokens: number,
  now = Date.now(),
) {
  if (
    now + config.timeoutMs >= mvpPricing.validUntil ||
    estimatedCost(
      {
        inputTokens: config.maxInputTokens,
        outputTokens: config.maxOutputTokens,
        thinkingTokens: 0,
        totalTokens: config.maxInputTokens + config.maxOutputTokens,
      },
      maxEmbeddingTokens,
      now,
    ).costMicrousd > config.requestCostMicrousd
  )
    throw new BoundaryError("spending_limit");
}
