import "server-only";
import { z } from "zod";
import {
  BoundaryError,
  boundaryConfigSchema,
  type UsageLimiter,
} from "./rate-limit";
import { acquireScript, bootstrapScript, finishScript } from "./redis-scripts";
import { mvpPricing, terraPricing } from "./pricing-policy";
import type { ChatProvider } from "../ai/chat-profile";
import { completeUsageSchema } from "./usage";
import {
  localAcceptanceLimits,
  type LocalAcceptancePolicy,
} from "./local-acceptance";

export type RedisEval = (
  script: string,
  keys: string[],
  args: string[],
  signal?: AbortSignal,
) => Promise<unknown>;
const identifier = z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/);
const optionsSchema = z.strictObject({
  namespace: identifier,
  epoch: identifier,
  url: z
    .string()
    .url()
    .refine((s) => {
      try {
        const u = new URL(s);
        return (
          u.protocol === "https:" &&
          /^[a-z0-9-]+\.upstash\.io$/.test(u.hostname) &&
          !u.username &&
          !u.password &&
          !u.port &&
          u.pathname === "/" &&
          !u.search &&
          !u.hash
        );
      } catch {
        return false;
      }
    }),
  token: z.string().regex(/^[\x21-\x7e]{1,4096}$/),
  operationTimeoutMs: z.number().int().min(1).max(20000).default(2000),
});

/** Narrow documented REST command path. No SDK, retries, redirects or fail-open. */
export function createRedisRestEval(
  options: { url: string; token: string; operationTimeoutMs: number },
  fetcher: typeof fetch = fetch,
): RedisEval {
  if (
    !optionsSchema
      .pick({ url: true, token: true, operationTimeoutMs: true })
      .safeParse({
        url: options.url,
        token: options.token,
        operationTimeoutMs: options.operationTimeoutMs,
      }).success
  )
    throw new BoundaryError("invalid_configuration");
  return async (script, keys, args, callerSignal) => {
    const controller = new AbortController();
    const abort = () => controller.abort();
    callerSignal?.addEventListener("abort", abort, { once: true });
    if (callerSignal?.aborted) abort();
    const timer = setTimeout(abort, options.operationTimeoutMs);
    let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
    const aborted = new Promise<never>((_, reject) =>
      controller.signal.addEventListener(
        "abort",
        () => reject(new BoundaryError("unavailable")),
        { once: true },
      ),
    );
    try {
      if (controller.signal.aborted) throw new BoundaryError("unavailable");
      return await Promise.race([
        aborted,
        (async () => {
          const response = await fetcher(options.url, {
            method: "POST",
            cache: "no-store",
            redirect: "error",
            signal: controller.signal,
            headers: {
              Authorization: `Bearer ${options.token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify([
              "EVAL",
              script,
              keys.length,
              ...keys,
              ...args,
            ]),
          });
          if (controller.signal.aborted || !response.ok) {
            void response.body?.cancel().catch(() => {});
            throw new BoundaryError("unavailable");
          }
          reader = response.body?.getReader();
          if (!reader) throw new BoundaryError("unavailable");
          const chunks: Uint8Array[] = [];
          let size = 0;
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            size += value.byteLength;
            if (size > 4096) throw new BoundaryError("unavailable");
            chunks.push(value);
          }
          const result = z
            .strictObject({ result: z.string() })
            .safeParse(JSON.parse(Buffer.concat(chunks).toString("utf8")));
          if (!result.success) throw new BoundaryError("unavailable");
          return result.data.result;
        })(),
      ]);
    } catch {
      throw new BoundaryError("unavailable");
    } finally {
      clearTimeout(timer);
      callerSignal?.removeEventListener("abort", abort);
      controller.abort();
      void reader?.cancel().catch(() => {});
    }
  };
}

/** UTC calendar windows, independently checked against Redis TIME by each script.
 * Keep budget totals through one full subsequent month for accounting review. */
export function redisPeriods(time: number) {
  const d = new Date(time),
    y = d.getUTCFullYear(),
    m = d.getUTCMonth();
  const month = Date.UTC(y, m, 1),
    end = Date.UTC(y, m + 1, 1);
  const retain = Date.UTC(y, m + 2, 1),
    nextRetain = Date.UTC(y, m + 3, 1);
  const day = Math.floor(time / 86400000) * 86400000;
  return { month, end, retain, nextRetain, day, dayEnd: day + 86400000 };
}

/** Construction is offline. initialize() is a separate, explicit operator action
 * for a fresh ledger; runtime requests NEVER initialize/reset missing budgets. */
export function createUpstashLimiter(
  input: z.input<typeof optionsSchema>,
  dependencies: {
    provider?: ChatProvider;
    eval?: RedisEval;
    fetcher?: typeof fetch;
    now?: () => number;
    executionPolicy?: LocalAcceptancePolicy;
  } = {},
) {
  const parsed = optionsSchema.safeParse(input);
  if (!parsed.success) throw new BoundaryError("invalid_configuration");
  const options = parsed.data,
    now = dependencies.now ?? Date.now;
  const pricing =
    dependencies.provider === "openai" ? terraPricing : mvpPricing;
  const executionPolicy = dependencies.executionPolicy;
  localAcceptanceLimits(executionPolicy);
  const evaluate =
    dependencies.eval ?? createRedisRestEval(options, dependencies.fetcher);
  // Keep a stable hash tag across all keys for colocated atomic operations.
  const prefix = `dt:{${options.namespace}}`;
  const health = `${prefix}:health`;
  const receipts = new Map<string, { keys: string[]; expires: number }>();
  const keysFor = (id: string, p: ReturnType<typeof redisPeriods>) => [
    health,
    `${prefix}:budget:${p.month}`,
    `${prefix}:budget:${p.end}`,
    `${prefix}:active`,
    `${prefix}:request:${id}`,
  ];
  async function execute(
    script: string,
    keys: string[],
    args: (string | number)[],
    signal?: AbortSignal,
  ) {
    try {
      return await evaluate(script, keys, args.map(String), signal);
    } catch {
      throw new BoundaryError("unavailable");
    }
  }
  const limiter: UsageLimiter = {
    kind: "distributed",
    executionPolicy,
    async acquire({ requestId, subject, identity, config: raw }, signal) {
      const execution = localAcceptanceLimits(executionPolicy);
      const checked = boundaryConfigSchema.safeParse(raw);
      if (
        !checked.success ||
        !identity ||
        !/^[a-f0-9-]{36}$/.test(requestId) ||
        !/^[a-f0-9]{64}$/.test(subject) ||
        identity.aliases.length > 3 ||
        identity.aliases.some((s) => !/^[a-f0-9]{64}$/.test(s))
      )
        throw new BoundaryError("invalid_configuration");
      const c = checked.data;
      if (
        c.spendingPeriod !== "calendar-month" ||
        c.maxConcurrent > 2 ||
        c.maxVisitorConcurrent > 1 ||
        c.requestsPerMinute > 3 ||
        c.requestsPerDay > 20 ||
        c.requestsPerWindow > 10 ||
        c.windowMs < 600000 ||
        c.windowMs > 86400000 ||
        c.requestCostMicrousd > 20000 ||
        c.spendingCeilingMicrousd > 5000000 ||
        c.maxOutputTokens > 1024 ||
        c.maxRequestBytes > 16384
      )
        throw new BoundaryError("invalid_configuration");
      const time = now(),
        p = redisPeriods(time),
        lease = execution?.leaseMs ?? 40000;
      if (
        identity.epochDay !== p.day / 86400000 ||
        time + lease >= pricing.validUntil
      )
        throw new BoundaryError("invalid_configuration");
      for (const [id, value] of receipts)
        if (value.expires <= time) receipts.delete(id);
      const keys = [
        ...keysFor(requestId, p),
        ...[...new Set([subject, ...identity.aliases])].map(
          (s) => `${prefix}:rate:${s}`,
        ),
      ];
      const result = await execute(
        acquireScript,
        keys,
        [
          options.epoch,
          p.month,
          p.end,
          p.retain,
          p.nextRetain,
          p.day,
          p.dayEnd,
          requestId,
          c.requestCostMicrousd,
          c.spendingCeilingMicrousd,
          lease,
          c.requestsPerMinute,
          c.requestsPerDay,
          c.requestsPerWindow,
          c.windowMs,
          c.maxVisitorConcurrent,
          c.maxConcurrent,
          pricing.version,
          pricing.validUntil,
        ],
        signal,
      );
      if (result !== "ok") {
        if (
          result === "rate_limited" ||
          result === "concurrency_limit" ||
          result === "spending_limit"
        )
          throw new BoundaryError(result);
        throw new BoundaryError("unavailable");
      }
      receipts.set(requestId, {
        keys: keys.slice(0, 5),
        expires: time + lease,
      });
      if (signal.aborted) {
        await limiter.finish(requestId);
        throw new BoundaryError("cancelled");
      }
    },
    async finish(requestId, usage, settlement) {
      const receipt = receipts.get(requestId);
      if (!receipt) return; // Crash/ambiguous admission: charge retained, lease expires.
      receipts.delete(requestId); // No automatic replay after ambiguous network result.
      const valid =
        completeUsageSchema.safeParse(usage).success &&
        (pricing === terraPricing ? !!usage?.cache : !usage?.cache) &&
        settlement &&
        Number.isSafeInteger(settlement.costMicrousd) &&
        settlement.costMicrousd >= 0 &&
        settlement.pricingVersion === pricing.version;
      const result = await execute(finishScript, receipt.keys, [
        requestId,
        valid ? settlement.costMicrousd : -1,
        pricing.version,
      ]);
      if (result !== "ok" && result !== "expired")
        throw new BoundaryError(
          result === "spending_limit" ? "spending_limit" : "unavailable",
        );
    },
  };
  return {
    limiter,
    async initialize(
      openingBalanceMicrousd: number,
      nextMonthBalanceMicrousd: number,
    ) {
      if (
        ![openingBalanceMicrousd, nextMonthBalanceMicrousd].every(
          (n) => Number.isSafeInteger(n) && n >= 0 && n <= 5000000,
        )
      )
        throw new BoundaryError("invalid_configuration");
      const p = redisPeriods(now());
      const result = await execute(
        bootstrapScript,
        keysFor("bootstrap", p).slice(0, 3),
        [
          options.epoch,
          p.month,
          p.end,
          p.retain,
          p.nextRetain,
          openingBalanceMicrousd,
          nextMonthBalanceMicrousd,
        ],
      );
      if (result !== "ok") throw new BoundaryError("unavailable");
    },
  };
}

/** Lazy server-only config reader. Does not initialize a ledger or make a call. */
export function createServerUpstashLimiter(
  env: Readonly<Record<string, string | undefined>> = process.env,
  fetcher?: typeof fetch,
  provider: ChatProvider = "gemini",
) {
  return createUpstashLimiter(
    {
      url: env.UPSTASH_REDIS_REST_URL ?? "",
      token: env.UPSTASH_REDIS_REST_TOKEN ?? "",
      namespace: env.CHAT_LIMITER_NAMESPACE ?? "",
      epoch: env.CHAT_LIMITER_EPOCH ?? "",
    },
    { fetcher, provider },
  );
}
