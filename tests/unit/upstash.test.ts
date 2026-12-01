import { afterEach, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import {
  createUpstashLimiter,
  createRedisRestEval,
  createServerUpstashLimiter,
  redisPeriods,
  type RedisEval,
} from "../../lib/security/upstash";
import {
  acquireScript,
  bootstrapScript,
  finishScript,
} from "../../lib/security/redis-scripts";
import {
  mvpBoundaryConfig,
  createDevelopmentLimiter,
} from "../../lib/security/rate-limit";
import {
  privateIdentity,
  privateSubject,
  createTrustedIpReader,
} from "../../lib/security/privacy";
import {
  mvpPricing,
  estimatedCost,
  assertCostEnvelope,
} from "../../lib/security/spending";
import { createChatBoundary } from "../../lib/security/chat-boundary";

const time = Date.UTC(2026, 9, 24, 12);
const options = {
  namespace: "synthetic-portfolio",
  epoch: "synthetic-epoch",
  url: "https://synthetic.upstash.io",
  token: "synthetic-secret",
};
const config = mvpBoundaryConfig({
  maxInputTokens: 1000,
  maxContextTokens: 500,
});
const secret = "synthetic-test-secret-at-least-32-chars";
const identity = (ip = "192.0.2.1", at = time) =>
  privateIdentity(ip, secret, undefined, at);
const request = (ip = "192.0.2.1") => ({
  requestId: randomUUID(),
  ...identity(ip),
  config,
});
const signal = () => new AbortController().signal;
const usage = {
  inputTokens: 10,
  outputTokens: 2,
  thinkingTokens: 1,
  totalTokens: 13,
};
afterEach(() => vi.useRealTimers());

describe("approved H6 policy and memory regressions", () => {
  it("uses exact approved caps and preserves the prior 10/10-minute guard", () => {
    expect(config).toMatchObject({
      requestsPerMinute: 3,
      requestsPerDay: 20,
      maxVisitorConcurrent: 1,
      maxConcurrent: 2,
      requestsPerWindow: 10,
      windowMs: 600000,
      maxOutputTokens: 1024,
      timeoutMs: 20000,
      requestCostMicrousd: 20000,
      spendingCeilingMicrousd: 5000000,
      spendingPeriod: "calendar-month",
    });
    expect(() =>
      mvpBoundaryConfig({ maxInputTokens: NaN, maxContextTokens: 1 }),
    ).toThrow("invalid_configuration");
  });
  it("atomically enforces per-visitor and global concurrency", async () => {
    const limiter = createDevelopmentLimiter("test", () => time);
    const a = request();
    await limiter.acquire(a, signal());
    await expect(limiter.acquire(request(), signal())).rejects.toThrow(
      "concurrency_limit",
    );
    await limiter.acquire(request("192.0.2.2"), signal());
    await expect(
      limiter.acquire(request("192.0.2.3"), signal()),
    ).rejects.toThrow("concurrency_limit");
    await limiter.finish(a.requestId);
  });
  it("enforces 3/minute, 20/day and does not lose the daily count after ten minutes", async () => {
    let at = time;
    const limiter = createDevelopmentLimiter("test", () => at);
    for (let i = 0; i < 3; i++) {
      const r = request();
      await limiter.acquire(r, signal());
      await limiter.finish(r.requestId);
    }
    await expect(limiter.acquire(request(), signal())).rejects.toThrow(
      "rate_limited",
    );
    for (let i = 3; i < 20; i++) {
      at += 600001;
      const r = request();
      await limiter.acquire(r, signal());
      await limiter.finish(r.requestId);
    }
    at += 600001;
    await expect(limiter.acquire(request(), signal())).rejects.toThrow(
      "rate_limited",
    );
  });
  it("reserves once under concurrent budget contention and refunds only once", async () => {
    const limiter = createDevelopmentLimiter("test", () => time);
    const c = { ...config, spendingCeilingMicrousd: 20000 };
    const a = { ...request(), config: c },
      b = { ...request("192.0.2.2"), config: c };
    const results = await Promise.allSettled([
      limiter.acquire(a, signal()),
      limiter.acquire(b, signal()),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    await limiter.finish(a.requestId, usage, {
      costMicrousd: 100,
      pricingVersion: mvpPricing.version,
    });
    await limiter.finish(a.requestId, usage, {
      costMicrousd: 0,
      pricingVersion: mvpPricing.version,
    });
    expect(limiter.snapshot().reservedMicrousd).toBe(100);
  });
});

describe("Redis adapter command boundary (mocked, not Lua execution)", () => {
  function setup(result: unknown = "ok") {
    const evaluate = vi.fn<RedisEval>().mockResolvedValue(result);
    return {
      ...createUpstashLimiter(options, { eval: evaluate, now: () => time }),
      evaluate,
    };
  }
  it("constructs without contacting Redis and initializes only on explicit operator action", async () => {
    const s = setup();
    expect(s.evaluate).not.toHaveBeenCalled();
    await s.initialize(200, 0);
    expect(s.evaluate.mock.calls[0][0]).toBe(bootstrapScript);
    expect(s.evaluate.mock.calls[0][2].slice(-2)).toEqual(["200", "0"]);
  });
  it("requires server-only configuration and does not use public secret aliases", () => {
    const fetcher = vi.fn<typeof fetch>();
    expect(() =>
      createServerUpstashLimiter(
        { NEXT_PUBLIC_UPSTASH_REDIS_REST_TOKEN: "synthetic" },
        fetcher,
      ),
    ).toThrow("invalid_configuration");
    expect(() =>
      createServerUpstashLimiter(
        {
          UPSTASH_REDIS_REST_URL: options.url,
          UPSTASH_REDIS_REST_TOKEN: options.token,
          CHAT_LIMITER_NAMESPACE: options.namespace,
          CHAT_LIMITER_EPOCH: options.epoch,
        },
        fetcher,
      ),
    ).not.toThrow();
    expect(fetcher).not.toHaveBeenCalled();
  });
  it.each([
    "rate_limited",
    "spending_limit",
    "concurrency_limit",
    "unavailable",
  ])(
    "rejects %s before retrieval or generation through the adapter",
    async (result) => {
      const s = setup(result);
      const prepare = vi.fn();
      const stream = vi.fn();
      const run = createChatBoundary({
        environment: "test",
        config,
        identitySecret: secret,
        limiter: s.limiter,
        provider: { model: "synthetic", stream },
        providerMaxOutputTokens: 1024,
        countTokens: () => 10,
        prepare,
      });
      // Adapter checks its own UTC identity against the injected test clock.
      vi.useFakeTimers();
      vi.setSystemTime(time);
      await expect(
        run({ message: "Synthetic", locale: "pt-BR" }, "192.0.2.1"),
      ).rejects.toThrow(result);
      expect(prepare).not.toHaveBeenCalled();
      expect(stream).not.toHaveBeenCalled();
    },
  );
  it("sends one EVAL containing all quota, concurrency and budget keys", async () => {
    const s = setup(),
      r = request();
    await s.limiter.acquire(r, signal());
    const [script, keys, args] = s.evaluate.mock.calls[0];
    expect(script).toBe(acquireScript);
    expect(keys).toHaveLength(7);
    expect(keys.every((k) => k.includes("{synthetic-portfolio}"))).toBe(true);
    expect(args).toContain("5000000");
    expect(args).toContain("20000");
    expect(args.slice(11, 17)).toEqual(["3", "20", "10", "600000", "1", "2"]);
    expect(JSON.stringify(s.evaluate.mock.calls)).not.toContain("192.0.2.1");
    expect(JSON.stringify(s.evaluate.mock.calls)).not.toContain(options.token);
  });
  it.each([
    "rate_limited",
    "concurrency_limit",
    "spending_limit",
    "unavailable",
    "unexpected",
    null,
  ])("fails closed on %s", async (result) => {
    const s = setup(result);
    await expect(s.limiter.acquire(request(), signal())).rejects.toThrow();
    expect(s.evaluate).toHaveBeenCalledOnce();
  });
  it("does not retry ambiguous admissions", async () => {
    const s = setup();
    s.evaluate.mockRejectedValue(new Error("synthetic credential/prompt"));
    await expect(s.limiter.acquire(request(), signal())).rejects.toMatchObject({
      message: "unavailable",
    });
    expect(s.evaluate).toHaveBeenCalledOnce();
  });
  it("reconciles the complete integer cost and does not replay ambiguous settlement", async () => {
    const s = setup(),
      r = request();
    await s.limiter.acquire(r, signal());
    s.evaluate.mockRejectedValueOnce(new Error("ambiguous network"));
    await expect(
      s.limiter.finish(r.requestId, usage, estimatedCost(usage, 10, time)),
    ).rejects.toThrow("unavailable");
    await s.limiter.finish(r.requestId, usage, estimatedCost(usage, 10, time));
    expect(s.evaluate).toHaveBeenCalledTimes(2);
    expect(s.evaluate.mock.calls[1][0]).toBe(finishScript);
  });
  it("keeps unknown usage charged instead of pretending embedding usage is zero", async () => {
    const s = setup(),
      r = request();
    await s.limiter.acquire(r, signal());
    await s.limiter.finish(r.requestId, usage);
    expect(s.evaluate.mock.calls[1][2][1]).toBe("-1");
  });
  it("cannot refund a mismatched pricing revision", async () => {
    const s = setup(),
      r = request();
    await s.limiter.acquire(r, signal());
    await s.limiter.finish(r.requestId, usage, {
      costMicrousd: 0,
      pricingVersion: "unverified-price",
    });
    expect(s.evaluate.mock.calls[1][2][1]).toBe("-1");
  });
  it.each([
    { ...options, token: "" },
    { ...options, url: "http://synthetic.upstash.io" },
    { ...options, url: "https://synthetic.upstash.io/redirect" },
    { ...options, url: "https://attacker.example" },
    { ...options, namespace: "visitor supplied key" },
    { ...options, epoch: "" },
  ])("rejects malformed server configuration", (o) => {
    expect(() => createUpstashLimiter(o)).toThrow("invalid_configuration");
  });
  it.each([
    { ...config, maxConcurrent: 3 },
    { ...config, maxVisitorConcurrent: 2 },
    { ...config, requestCostMicrousd: 20001 },
    { ...config, spendingCeilingMicrousd: 5000001 },
    { ...config, requestsPerMinute: 4 },
    { ...config, requestsPerDay: 21 },
    { ...config, maxOutputTokens: 1025 },
  ])("rejects a policy that weakens owner-approved limits", async (c) => {
    const s = setup();
    await expect(
      s.limiter.acquire({ ...request(), config: c }, signal()),
    ).rejects.toThrow("invalid_configuration");
    expect(s.evaluate).not.toHaveBeenCalled();
  });
  it("uses UTC calendar retention and year rollover", () => {
    const p = redisPeriods(Date.UTC(2026, 11, 31, 23, 59, 59));
    expect(p.end).toBe(Date.UTC(2027, 0, 1));
    expect(p.retain).toBe(Date.UTC(2027, 1, 1));
    expect(p.nextRetain).toBe(Date.UTC(2027, 2, 1));
  });
});

describe("REST privacy and unavailability", () => {
  it("sends credentials only in headers with no caching, redirect or retry", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ result: "ok" }));
    const evaluate = createRedisRestEval(
      { ...options, operationTimeoutMs: 2000 },
      fetcher,
    );
    expect(await evaluate("return 'ok'", ["synthetic"], [], signal())).toBe(
      "ok",
    );
    const [url, init] = fetcher.mock.calls[0];
    expect(url).not.toContain(options.token);
    expect(init).toMatchObject({
      cache: "no-store",
      redirect: "error",
      method: "POST",
    });
    expect(JSON.parse(init!.body as string)).toEqual([
      "EVAL",
      "return 'ok'",
      1,
      "synthetic",
    ]);
  });
  it.each([
    new Response("synthetic secret", { status: 500 }),
    Response.json({ error: "synthetic secret" }),
    new Response("malformed"),
    Response.json({ result: "ok", private: "synthetic secret" }),
    new Response("x".repeat(5000)),
  ])("sanitizes rejected and malformed responses", async (response) => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(response);
    await expect(
      createRedisRestEval({ ...options, operationTimeoutMs: 2000 }, fetcher)(
        "script",
        [],
        [],
      ),
    ).rejects.toMatchObject({ message: "unavailable" });
    expect(fetcher).toHaveBeenCalledOnce();
  });
  it("bounds an uncooperative network exchange and cleans up late responses", async () => {
    vi.useFakeTimers();
    const fetcher = vi.fn<typeof fetch>(() => new Promise(() => {}));
    const result = expect(
      createRedisRestEval({ ...options, operationTimeoutMs: 2000 }, fetcher)(
        "script",
        [],
        [],
      ),
    ).rejects.toThrow("unavailable");
    await vi.advanceTimersByTimeAsync(2000);
    await result;
    expect(fetcher).toHaveBeenCalledOnce();
    expect(fetcher.mock.calls[0][1]!.signal!.aborted).toBe(true);
  });
});

describe("trusted ingress, identity and pricing", () => {
  const env = {
    VERCEL: "1",
    CHAT_TRUSTED_PROXY: "vercel",
    CHAT_PROXY_VERIFIED: "true",
  };
  it("rejects spoofable fallback headers and requires deployment attestation", () => {
    expect(() => createTrustedIpReader({})).toThrow("invalid_configuration");
    const read = createTrustedIpReader(env);
    expect(() =>
      read(
        new Headers({
          "x-forwarded-for": "192.0.2.9",
          "x-real-ip": "192.0.2.9",
        }),
      ),
    ).toThrow("invalid_input");
    expect(
      read(
        new Headers({
          "x-vercel-forwarded-for": "192.0.2.1",
          "x-forwarded-for": "192.0.2.9",
        }),
      ),
    ).toBe("192.0.2.1");
    expect(() =>
      read(new Headers({ "x-vercel-forwarded-for": "192.0.2.1, 192.0.2.9" })),
    ).toThrow("invalid_input");
  });
  it("rotates daily IDs while bridging previous-day and previous-secret windows", () => {
    const previousSecret = secret + "-old";
    const ids = privateIdentity("192.0.2.1", secret, previousSecret, time);
    expect(ids.identity.aliases).toHaveLength(3);
    expect(identity(undefined, time + 86400000).identity.aliases).toContain(
      ids.subject,
    );
    expect(ids.identity.aliases).toContain(
      privateSubject("192.0.2.1", previousSecret, ids.identity.epochDay),
    );
    expect(identity(undefined, time + 86400000).subject).not.toBe(ids.subject);
  });
  it("uses exact integer rounding including thinking and embedding usage", () => {
    expect(estimatedCost(usage, 10, time)).toEqual({
      costMicrousd: 13,
      pricingVersion: mvpPricing.version,
    });
    expect(() => estimatedCost(usage, NaN, time)).toThrow();
    expect(() => estimatedCost(usage, 10, mvpPricing.validUntil)).toThrow(
      "invalid_configuration",
    );
    expect(() => assertCostEnvelope(config, 1000, time)).not.toThrow();
    expect(() =>
      assertCostEnvelope({ ...config, maxInputTokens: 1000000 }, 1000, time),
    ).toThrow("spending_limit");
  });
  it("reconciles only fully reported successful usage and waits for settlement acknowledgement", async () => {
    const limiter = createDevelopmentLimiter("test");
    const finish = vi.spyOn(limiter, "finish");
    const run = createChatBoundary({
      environment: "test",
      config,
      identitySecret: secret,
      limiter,
      providerMaxOutputTokens: 1024,
      countTokens: () => 10,
      assertCostEnvelope: () => assertCostEnvelope(config, 1000, time),
      settleCost: (u, e) => estimatedCost(u, e, time),
      prepare: async (_payload, _signal, observe) => {
        observe({ inputTokens: 10 });
        return {
          request: {
            system: "Synthetic",
            messages: [{ role: "user", text: "Hello" }],
          },
          context: [],
          embeddingTokens: 10,
        };
      },
      provider: {
        model: "synthetic",
        async *stream() {
          yield { type: "text", text: "OK" };
          yield { type: "done", model: "synthetic", usage };
        },
      },
    });
    await run({ message: "Hello", locale: "en-US" }, "192.0.2.1");
    expect(finish).toHaveBeenCalledWith(expect.any(String), usage, {
      costMicrousd: 13,
      pricingVersion: mvpPricing.version,
    });
    expect(limiter.snapshot().reservedMicrousd).toBe(13);
  });
});
