import { afterEach, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import {
  createLocalAcceptancePolicy,
  localAcceptanceLimits,
  type LocalAcceptancePolicy,
} from "../../lib/security/local-acceptance";
import { createChatBoundary } from "../../lib/security/chat-boundary";
import {
  boundaryConfigSchema,
  mvpBoundaryConfig,
  type UsageLimiter,
} from "../../lib/security/rate-limit";
import {
  createUpstashLimiter,
  type RedisEval,
} from "../../lib/security/upstash";
import { privateIdentity } from "../../lib/security/privacy";
import { mvpPricing } from "../../lib/security/spending";
import { acquireScript, finishScript } from "../../lib/security/redis-scripts";
import { createChatPost } from "../../lib/chat/transport";
const config = mvpBoundaryConfig({
  maxInputTokens: 2346,
  maxContextTokens: 2346,
});
const usage = {
  inputTokens: 10,
  outputTokens: 2,
  thinkingTokens: 1,
  totalTokens: 13,
};
const settlement = { costMicrousd: 100, pricingVersion: mvpPricing.version };
const secret = "synthetic-private-identity-key-32-characters";
const payload = { message: "Synthetic question", locale: "en-US" };
function setup(policy?: LocalAcceptancePolicy) {
  const finish = vi.fn(async () => {});
  const acquire = vi.fn(async () => {});
  const limiter: UsageLimiter = {
    kind: "distributed",
    executionPolicy: policy,
    acquire,
    finish,
  };
  let providerSignal: AbortSignal | undefined;
  const options = {
    environment: "test" as const,
    executionPolicy: policy,
    config,
    identitySecret: secret,
    limiter,
    providerMaxOutputTokens: 1024,
    maxEmbeddingTokens: 100,
    assertCostEnvelope: vi.fn(),
    settleCost: () => settlement,
    validateResult: async () => ({ accepted: true }),
    countGenerationInput: vi.fn(async () => 10),
    prepare: vi.fn(
      async (
        _p: unknown,
        _s: AbortSignal,
        report: (u: { inputTokens: number }) => void,
      ) => {
        report({ inputTokens: 10 });
        return {
          request: {
            system: "Synthetic system",
            messages: [{ role: "user" as const, text: "Synthetic question" }],
          },
          context: [],
        };
      },
    ),
    provider: {
      model: "synthetic",
      async *stream(_r: unknown, signal?: AbortSignal) {
        providerSignal = signal;
        await new Promise<void>((resolve) => setTimeout(resolve, 45000));
        yield { type: "text" as const, text: "Synthetic answer" };
        yield { type: "done" as const, model: "synthetic", usage };
      },
    },
  };
  return { options, finish, acquire, signal: () => providerSignal };
}
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});
describe("private local acceptance capability", () => {
  it("requires a frozen, issued identity and cannot be serialized or forged", () => {
    const policy = createLocalAcceptancePolicy();
    expect(Object.isFrozen(policy)).toBe(true);
    expect(localAcceptanceLimits(policy)).toEqual({
      deadlineMs: 60000,
      leaseMs: 80000,
    });
    expect(localAcceptanceLimits()).toBeUndefined();
    for (const fake of [
      {},
      { ...policy },
      JSON.parse(JSON.stringify(policy)),
      null,
      "test",
    ])
      expect(() =>
        localAcceptanceLimits(fake as LocalAcceptancePolicy),
      ).toThrow("invalid_configuration");
  });
  it.each(["production", "development"])(
    "cannot mint or reuse a test capability in %s",
    (environment) => {
      const policy = createLocalAcceptancePolicy();
      vi.stubEnv("NODE_ENV", environment);
      expect(() => createLocalAcceptancePolicy()).toThrow(
        "invalid_configuration",
      );
      expect(() => localAcceptanceLimits(policy)).toThrow(
        "invalid_configuration",
      );
      expect(localAcceptanceLimits()).toBeUndefined();
    },
  );
  it("keeps public schemas, production defaults and route incapable of selecting the override", () => {
    expect(config.timeoutMs).toBe(20000);
    expect(config.requestCostMicrousd).toBe(20000);
    expect(config.spendingCeilingMicrousd).toBe(5000000);
    expect(
      boundaryConfigSchema.safeParse({ ...config, timeoutMs: 60000 }).success,
    ).toBe(false);
    expect(() =>
      createChatPost(
        async () => {
          throw Error();
        },
        { timeoutMs: 60000 },
      ),
    ).toThrow("invalid_configuration");
    const route = readFileSync("app/api/chat/route.ts", "utf8");
    expect(route).not.toContain("createLocalAcceptancePolicy");
    expect(route).not.toContain("executionPolicy");
  });
  it.each(["production", "development"] as const)(
    "rejects boundary environment %s even in a test process",
    (environment) => {
      const s = setup(createLocalAcceptancePolicy());
      expect(() => createChatBoundary({ ...s.options, environment })).toThrow(
        "invalid_configuration",
      );
    },
  );
  it("requires the matching distributed limiter and all spending/counting controls", () => {
    const s = setup(createLocalAcceptancePolicy());
    for (const overrides of [
      {
        limiter: { ...s.options.limiter, kind: "development-memory" as const },
      },
      {
        limiter: {
          ...s.options.limiter,
          executionPolicy: createLocalAcceptancePolicy(),
        },
      },
      { executionPolicy: undefined },
      { countGenerationInput: undefined },
      { assertCostEnvelope: undefined },
      { settleCost: undefined },
      { validateResult: undefined },
      { maxEmbeddingTokens: undefined },
      { countOnly: true },
    ])
      expect(() => createChatBoundary({ ...s.options, ...overrides })).toThrow(
        "invalid_configuration",
      );
  });
  it("permits completion after 20 seconds and settles validated usage once", async () => {
    vi.useFakeTimers();
    const s = setup(createLocalAcceptancePolicy());
    const result = createChatBoundary(s.options)(payload, "192.0.2.1");
    await vi.advanceTimersByTimeAsync(44000);
    expect(s.signal()?.aborted).toBe(false);
    expect(s.finish).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1000);
    expect(await result).toMatchObject({
      text: "Synthetic answer",
      countedInputTokens: 10,
    });
    expect(s.finish).toHaveBeenCalledExactlyOnceWith(
      expect.any(String),
      usage,
      settlement,
    );
  });
  it.each([false, true])(
    "enforces the overall deadline (private=%s), including preparation",
    async (privateTest) => {
      vi.useFakeTimers();
      const s = setup(privateTest ? createLocalAcceptancePolicy() : undefined);
      s.options.prepare = vi.fn(() => new Promise(() => {}));
      const result = createChatBoundary(s.options)(payload, "192.0.2.1");
      const rejected = expect(result).rejects.toMatchObject({
        code: "timeout",
      });
      await vi.advanceTimersByTimeAsync(privateTest ? 59999 : 19999);
      expect(s.finish).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1);
      await rejected;
      expect(s.finish).toHaveBeenCalledExactlyOnceWith(
        expect.any(String),
        undefined,
      );
      expect(s.options.countGenerationInput).not.toHaveBeenCalled();
    },
  );
  it("cancels after 20 seconds without retry or known-usage refund", async () => {
    vi.useFakeTimers();
    const s = setup(createLocalAcceptancePolicy());
    const controller = new AbortController();
    const result = createChatBoundary(s.options)(
      payload,
      "192.0.2.1",
      controller.signal,
    );
    const rejected = expect(result).rejects.toMatchObject({
      code: "cancelled",
    });
    await vi.advanceTimersByTimeAsync(30000);
    controller.abort();
    await rejected;
    expect(s.signal()?.aborted).toBe(true);
    expect(s.acquire).toHaveBeenCalledOnce();
    expect(s.finish).toHaveBeenCalledExactlyOnceWith(
      expect.any(String),
      undefined,
    );
    await vi.advanceTimersByTimeAsync(60000);
    expect(s.finish).toHaveBeenCalledOnce();
  });
  it("rechecks environment at execution, before admission", async () => {
    const s = setup(createLocalAcceptancePolicy());
    const run = createChatBoundary(s.options);
    s.options.executionPolicy = undefined; // Cannot erase the captured capability.
    vi.stubEnv("NODE_ENV", "production");
    await expect(run(payload, "192.0.2.1")).rejects.toThrow(
      "invalid_configuration",
    );
    expect(s.acquire).not.toHaveBeenCalled();
  });
  it.each([false, true])(
    "SSE deadline is isolated too (private=%s)",
    async (privateTest) => {
      vi.useFakeTimers();
      let signal: AbortSignal | undefined;
      const post = createChatPost(
        async () => ({
          run: async (_p, _h, s) => {
            signal = s;
            return new Promise(() => {});
          },
        }),
        {},
        privateTest ? createLocalAcceptancePolicy() : undefined,
      );
      const response = await post(
        new Request("http://localhost/api/chat", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        }),
      );
      const body = response.text();
      await vi.advanceTimersByTimeAsync(privateTest ? 59999 : 19999);
      expect(signal?.aborted).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      expect(signal?.aborted).toBe(true);
      expect(await body).toContain("event: error");
    },
  );
});
describe("private Redis lease adapter without external requests", () => {
  function ledger(policy?: LocalAcceptancePolicy) {
    let now = Date.UTC(2026, 9, 26, 12);
    const evaluate = vi.fn<RedisEval>().mockResolvedValue("ok");
    const dependencies = {
      eval: evaluate,
      now: () => now,
      executionPolicy: policy,
    };
    const { limiter } = createUpstashLimiter(
      {
        url: "https://synthetic.upstash.io",
        token: "synthetic",
        namespace: "synthetic",
        epoch: "synthetic",
      },
      dependencies,
    );
    dependencies.executionPolicy = undefined; // Lease policy is captured at construction.
    const request = () => ({
      requestId: randomUUID(),
      ...privateIdentity("192.0.2.1", secret, undefined, now),
      config,
    });
    return {
      limiter,
      evaluate,
      request,
      advance: (ms: number) => {
        now += ms;
      },
    };
  }
  it.each([false, true])(
    "passes the exact lease while preserving every other admission cap (private=%s)",
    async (privateTest) => {
      const s = ledger(privateTest ? createLocalAcceptancePolicy() : undefined);
      await s.limiter.acquire(s.request(), new AbortController().signal);
      const [script, , args] = s.evaluate.mock.calls[0];
      expect(script).toBe(acquireScript);
      expect(args.slice(8, 17)).toEqual([
        "20000",
        "5000000",
        privateTest ? "80000" : "40000",
        "3",
        "20",
        "10",
        "600000",
        "1",
        "2",
      ]);
    },
  );
  it("settles after the old lease deadline, retains unknown charges and never replays settlement", async () => {
    const s = ledger(createLocalAcceptancePolicy());
    const r = s.request();
    await s.limiter.acquire(r, new AbortController().signal);
    s.advance(60000);
    await s.limiter.finish(r.requestId, usage, settlement);
    expect(s.evaluate.mock.calls[1].slice(0, 3)).toMatchObject([
      finishScript,
      expect.any(Array),
      [r.requestId, "100", mvpPricing.version],
    ]);
    await s.limiter.finish(r.requestId, usage, settlement);
    expect(s.evaluate).toHaveBeenCalledTimes(2);
    const r2 = s.request();
    await s.limiter.acquire(r2, new AbortController().signal);
    await s.limiter.finish(r2.requestId);
    expect(s.evaluate.mock.calls.at(-1)?.[2][1]).toBe("-1");
  });
  it("accepts server-confirmed expiry without refund/retry and cleans expired local receipts", async () => {
    const s = ledger(createLocalAcceptancePolicy());
    const r = s.request();
    await s.limiter.acquire(r, new AbortController().signal);
    s.advance(80001);
    s.evaluate.mockResolvedValueOnce("expired");
    await s.limiter.finish(r.requestId, usage, settlement);
    expect(s.evaluate).toHaveBeenCalledTimes(2);
    const r2 = s.request();
    await s.limiter.acquire(r2, new AbortController().signal);
    s.advance(80001);
    await s.limiter.acquire(s.request(), new AbortController().signal);
    await s.limiter.finish(r2.requestId, usage, settlement);
    expect(s.evaluate).toHaveBeenCalledTimes(4);
  });
  it("propagates atomic concurrency rejection without retries or extra accounting writes", async () => {
    const s = ledger(createLocalAcceptancePolicy());
    s.evaluate.mockResolvedValueOnce("concurrency_limit");
    await expect(
      s.limiter.acquire(s.request(), new AbortController().signal),
    ).rejects.toThrow("concurrency_limit");
    expect(s.evaluate).toHaveBeenCalledOnce();
  });
});
