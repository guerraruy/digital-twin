import "next/dist/compiled/server-only/index.js";
import { z } from "zod";

const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
/** Successful generation only; partial/error usage must never authorize refunds. */
export const completeUsageSchema = z
  .strictObject({
    inputTokens: count.positive(),
    outputTokens: count.positive(),
    thinkingTokens: count,
    totalTokens: count,
  })
  .refine(
    (u) => u.totalTokens === u.inputTokens + u.outputTokens + u.thinkingTokens,
  );
