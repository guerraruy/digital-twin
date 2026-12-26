import "server-only";
import { z } from "zod";
import type { LLMUsage } from "../ai/llm-provider";
import { completeUsageSchema } from "./usage";
import type { LocalAcceptancePolicy } from "./local-acceptance";

const positive = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
export const boundaryConfigSchema = z
  .strictObject({
    requestsPerWindow: positive.default(10),
    windowMs: positive.default(600_000),
    maxConcurrent: positive,
    maxVisitorConcurrent: positive.default(1),
    requestsPerMinute: positive.default(3),
    requestsPerDay: positive.default(20),
    maxInputTokens: positive,
    maxContextTokens: positive,
    maxOutputTokens: positive.max(8192),
    maxRequestBytes: positive,
    timeoutMs: positive.max(20_000).default(20_000),
    // Integer micro-USD, never floating-point dollars. No production defaults.
    requestCostMicrousd: positive,
    spendingCeilingMicrousd: positive,
    spendingWindowMs: positive.optional(),
    spendingPeriod: z.enum(["fixed", "calendar-month"]).default("fixed"),
  })
  .refine((c) => c.requestCostMicrousd <= c.spendingCeilingMicrousd)
  .refine((c) => c.maxContextTokens <= c.maxInputTokens)
  .refine(
    (c) =>
      c.spendingPeriod === "calendar-month" || c.spendingWindowMs !== undefined,
  );
export type BoundaryConfig = z.infer<typeof boundaryConfigSchema>;
/** Owner-approved H6 policy. Token caps intentionally remain required inputs. */
export function mvpBoundaryConfig(tokens: {
  maxInputTokens: number;
  maxContextTokens: number;
}) {
  const parsed = boundaryConfigSchema.safeParse({
    ...tokens,
    requestsPerWindow: 10,
    windowMs: 600000,
    requestsPerMinute: 3,
    requestsPerDay: 20,
    maxVisitorConcurrent: 1,
    maxConcurrent: 2,
    maxOutputTokens: 1024,
    maxRequestBytes: 16384,
    timeoutMs: 20000,
    requestCostMicrousd: 20000,
    spendingCeilingMicrousd: 5000000,
    spendingPeriod: "calendar-month",
  });
  if (!parsed.success) throw new BoundaryError("invalid_configuration");
  return parsed.data;
}
export type BoundaryCode =
  | "invalid_configuration"
  | "invalid_input"
  | "token_limit"
  | "rate_limited"
  | "concurrency_limit"
  | "spending_limit"
  | "unavailable"
  | "timeout"
  | "cancelled"
  | "provider_failure";
export class BoundaryError extends Error {
  constructor(readonly code: BoundaryCode) {
    super(code);
    this.name = "BoundaryError";
  }
}

export const chatOutputFailures = [
  "stream_decoding",
  "structured_draft",
  "citation_resolution",
  "evidence_support",
] as const;
export type ChatOutputFailure = (typeof chatOutputFailures)[number];

export class ChatOutputError extends BoundaryError {
  constructor(readonly outputFailure: ChatOutputFailure) {
    super("provider_failure");
  }
}

/** Implementations MUST atomically check/increment all counters and reserve cost.
 * Budget is global across IPs/locales/workers; rate is per pseudonymous IP.
 * Keep the full reservation on unknown usage/failure/crash. Only complete,
 * validated successful usage permits settlement of the unused allowance. A distributed
 * adapter must use server time, idempotent finish, bounded TTLs and atomic scripts.
 * No visitor text, raw IP, secrets or provider errors may be passed to storage.
 */
export interface UsageLimiter {
  readonly kind: "development-memory" | "distributed";
  readonly executionPolicy?: LocalAcceptancePolicy;
  acquire(
    input: {
      requestId: string;
      subject: string;
      config: BoundaryConfig;
      identity?: { epochDay: number; aliases: string[] };
    },
    signal: AbortSignal,
  ): Promise<void>;
  finish(
    requestId: string,
    usage?: LLMUsage,
    settlement?: UsageSettlement,
  ): Promise<void>;
}
/** Only complete, validated generator AND Voyage usage permits a refund. */
export type UsageSettlement = { costMicrousd: number; pricingVersion: string };

/** Explicit development-only fallback. No module singleton or production fallback. */
export function createDevelopmentLimiter(
  environment: string,
  now = Date.now,
): UsageLimiter & {
  snapshot(): {
    reservedMicrousd: number;
    completed: number;
    knownTokens: number;
    unknownUsage: number;
  };
} {
  if (environment !== "development" && environment !== "test")
    throw new BoundaryError("invalid_configuration");
  const subjects = new Map<string, { times: number[]; active: number }>();
  const active = new Map<
    string,
    { subject: string; reserved: number; periodEnd: number }
  >();
  let spent = 0,
    spendingReset = 0;
  let completed = 0,
    knownTokens = 0,
    unknownUsage = 0;
  return {
    kind: "development-memory",
    snapshot: () => ({
      reservedMicrousd: spent,
      completed,
      knownTokens,
      unknownUsage,
    }),
    async acquire({ requestId, subject, identity, config: c }, signal) {
      if (signal.aborted) throw new BoundaryError("cancelled");
      const time = now();
      for (const [key, value] of subjects) {
        value.times = value.times.filter(
          (t) =>
            t >=
            Math.min(time - c.windowMs, Math.floor(time / 86400000) * 86400000),
        );
        if (!value.times.length && !value.active) subjects.delete(key);
      }
      if (time >= spendingReset) {
        spent = 0;
        const date = new Date(time);
        spendingReset =
          c.spendingPeriod === "calendar-month"
            ? Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1)
            : time + (c.spendingWindowMs ?? 0);
      }
      const state = subjects.get(subject) ?? { times: [], active: 0 };
      const related = [...new Set([subject, ...(identity?.aliases ?? [])])]
        .map((s) => subjects.get(s))
        .filter((s) => s !== undefined);
      const times = related.flatMap((s) => s.times);
      if (active.has(requestId)) throw new BoundaryError("unavailable");
      if (
        times.filter((t) => t > time - c.windowMs).length >= c.requestsPerWindow
      )
        throw new BoundaryError("rate_limited");
      if (
        times.filter((t) => t > time - 60000).length >= c.requestsPerMinute ||
        times.filter((t) => t >= Math.floor(time / 86400000) * 86400000)
          .length >= c.requestsPerDay
      )
        throw new BoundaryError("rate_limited");
      if (
        related.reduce((n, s) => n + s.active, 0) >= c.maxVisitorConcurrent ||
        active.size >= c.maxConcurrent
      )
        throw new BoundaryError("concurrency_limit");
      if (c.requestCostMicrousd > c.spendingCeilingMicrousd - spent)
        throw new BoundaryError("spending_limit");
      // No await between checks and reservation: atomic within this process.
      spent += c.requestCostMicrousd;
      state.times.push(time);
      state.active++;
      subjects.set(subject, state);
      active.set(requestId, {
        subject,
        reserved: c.requestCostMicrousd,
        periodEnd: spendingReset,
      });
    },
    async finish(requestId, usage, settlement) {
      const reservation = active.get(requestId);
      if (!reservation) return;
      subjects.get(reservation.subject)!.active--;
      active.delete(requestId);
      if (
        reservation.periodEnd === spendingReset &&
        completeUsageSchema.safeParse(usage).success &&
        settlement &&
        Number.isSafeInteger(settlement.costMicrousd) &&
        settlement.costMicrousd >= 0 &&
        settlement.costMicrousd <= reservation.reserved
      )
        spent -= reservation.reserved - settlement.costMicrousd;
      completed++;
      if (usage)
        knownTokens = Math.min(
          Number.MAX_SAFE_INTEGER,
          knownTokens + usage.totalTokens,
        );
      else unknownUsage++;
      // Keep the full cost charge. Unknown usage is never interpreted as zero.
    },
  };
}
