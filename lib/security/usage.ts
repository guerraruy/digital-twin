import "server-only";
import { z } from "zod";

const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
/** Successful generation only; partial/error usage must never authorize refunds. */
export const completeUsageSchema = z
  .strictObject({
    inputTokens: count.positive(),
    outputTokens: count.positive(),
    thinkingTokens: count,
    totalTokens: count,
    cache: z.strictObject({ read: count, write: count }).optional(),
  })
  .refine(
    (u) =>
      (!u.cache || u.cache.read + u.cache.write <= u.inputTokens) &&
      u.totalTokens === u.inputTokens + u.outputTokens + u.thinkingTokens,
  );
