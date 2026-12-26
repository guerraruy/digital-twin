import "server-only";
import type { LLMRequest, LLMUsage } from "../ai/llm-provider";
import { responsesPair } from "../ai/responses-wire";
import { terraModel } from "../ai/chat-profile";
import { answerContextBudget } from "../rag/answer-policy";
import { terraPricing as price } from "./pricing-policy";
import { BoundaryError, type BoundaryConfig } from "./rate-limit";
import { voyageQueryReservationTokens } from "./spending";
import { completeUsageSchema } from "./usage";

const maxCount = answerContextBudget.maxSerializedRequestBytes;
const unit = 1_000_000;
function bounded(n: number, max: number) {
  if (!Number.isSafeInteger(n) || n < 0 || n > max)
    throw new BoundaryError("spending_limit");
  return n;
}

// Sum integer micro-USD millionths, rounding each operation up. Count
// endpoints have no verified free tariff. Hold full write pricing for both.
export function terraCost(
  embedding: number,
  counts: readonly number[],
  usage?: LLMUsage,
) {
  if (counts.length > 2 || counts.some((n) => n < 1))
    throw new BoundaryError("spending_limit");
  let cost = Math.ceil(
    (bounded(embedding, voyageQueryReservationTokens) *
      price.embeddingMicrousdPerMillion) /
      unit,
  );
  for (const n of counts)
    cost += Math.ceil(
      (bounded(n, maxCount) * price.writeMicrousdPerMillion) / unit,
    );
  if (usage) {
    if (
      !usage.cache ||
      !completeUsageSchema.safeParse(usage).success ||
      !counts.length ||
      usage.inputTokens > counts[counts.length - 1] ||
      usage.inputTokens > 4096 ||
      usage.outputTokens + usage.thinkingTokens > 1024
    )
      throw new BoundaryError("spending_limit");
    const { read, write } = usage.cache;
    cost += Math.ceil(
      ((usage.inputTokens - read - write) * price.inputMicrousdPerMillion +
        read * price.readMicrousdPerMillion +
        write * price.writeMicrousdPerMillion +
        (usage.outputTokens + usage.thinkingTokens) *
          price.outputMicrousdPerMillion) /
        unit,
    );
  }
  return { costMicrousd: cost, pricingVersion: price.version };
}

export function terraSpending(config: BoundaryConfig) {
  function check(cost: ReturnType<typeof terraCost>) {
    if (
      Date.now() + config.timeoutMs >= price.validUntil ||
      cost.costMicrousd > config.requestCostMicrousd
    )
      throw new BoundaryError("spending_limit");
    return cost;
  }
  return {
    admission: () => check(terraCost(voyageQueryReservationTokens, [])),
    beforeCount(
      embedding: number,
      counts: readonly number[],
      request: LLMRequest,
    ) {
      // Initial hold covers the full serialized planning cap. For the one
      // smaller candidate reserve at least 4096 and one token per wire byte.
      // This is a conservative allowance, not a local tokenizer.
      const bytes = Buffer.byteLength(
        responsesPair(terraModel, request, config.maxOutputTokens).count,
      );
      const allowance = counts.length ? Math.max(4096, bytes) : maxCount;
      check(terraCost(embedding, [...counts, allowance]));
      return allowance;
    },
    beforeGeneration(embedding: number, counts: readonly number[]) {
      const inputTokens = counts[counts.length - 1],
        outputTokens = config.maxOutputTokens;
      return check(
        terraCost(embedding, counts, {
          inputTokens,
          outputTokens,
          thinkingTokens: 0,
          totalTokens: inputTokens + outputTokens,
          cache: { read: 0, write: inputTokens },
        }),
      );
    },
    settle(embedding: number, counts: readonly number[], usage: LLMUsage) {
      return check(terraCost(embedding, counts, usage));
    },
  };
}
