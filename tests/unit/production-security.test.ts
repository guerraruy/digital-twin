import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createProductionChatBoundary,
  approvedPrivacyContact,
} from "../../lib/security/production";
import {
  affordableInputTokens,
  assertCostEnvelope,
  estimatedCost,
  voyageQueryReservationTokens,
  mvpPricing,
} from "../../lib/security/spending";
import { createChatBoundary } from "../../lib/security/chat-boundary";
import {
  createDevelopmentLimiter,
  mvpBoundaryConfig,
} from "../../lib/security/rate-limit";
import {
  createUpstashLimiter,
  redisPeriods,
  type RedisEval,
} from "../../lib/security/upstash";
import { privateIdentity } from "../../lib/security/privacy";
import { GEMINI_MODEL } from "../../lib/ai/gemini";
import type { QueryEmbeddingProvider } from "../../lib/ai/embedding-provider";
import type { LLMUsage } from "../../lib/ai/llm-provider";

const now = Date.UTC(2026, 9, 24, 12);
beforeEach(() => {
  vi.spyOn(Date, "now").mockReturnValue(now);
});
afterEach(() => vi.restoreAllMocks());
const usage = {
  inputTokens: 10,
  outputTokens: 2,
  thinkingTokens: 1,
  totalTokens: 13,
};
const key = "synthetic-hmac-identity-secret-at-least-32";
const input = { message: "Synthetic question", locale: "en-US" };
const request = {
  system: "Synthetic system",
  messages: [{ role: "user" as const, text: input.message }],
};
const env = {
  CHAT_DEPLOYMENT_APPROVED: "true",
  CHAT_PRIVACY_REVIEWED: "true",
  CHAT_LIMITER_NAMESPACE: "synthetic-production",
  CHAT_LIMITER_EPOCH: "v1",
  CHAT_IDENTITY_SECRET: key,
  CHAT_TRUSTED_PROXY: "vercel",
  CHAT_PROXY_VERIFIED: "true",
  VERCEL: "1",
  UPSTASH_REDIS_REST_URL: "https://synthetic.upstash.io",
  UPSTASH_REDIS_REST_TOKEN: "synthetic-credential",
};
function dependencies() {
  const prepare = vi.fn(async () => ({ request, context: [] }));
  const stream = vi.fn(async function* () {
    yield { type: "text" as const, text: "OK" };
    yield { type: "done" as const, model: GEMINI_MODEL, usage };
  });
  const fetcher = vi.fn<typeof fetch>(async () => {
    throw new Error("Synthetic storage failure");
  });
  return {
    prepare,
    provider: {
      model: GEMINI_MODEL,
      stream,
      requiresCountedInput: true,
      countInput: vi.fn(async () => 10),
    },
    fetcher,
  };
}

describe("production configuration is an explicit server contract", () => {
  it.each([
    "CHAT_DEPLOYMENT_APPROVED",
    "CHAT_PRIVACY_REVIEWED",
    "CHAT_LIMITER_NAMESPACE",
    "CHAT_LIMITER_EPOCH",
    "CHAT_IDENTITY_SECRET",
    "CHAT_TRUSTED_PROXY",
    "CHAT_PROXY_VERIFIED",
    "VERCEL",
    "UPSTASH_REDIS_REST_URL",
    "UPSTASH_REDIS_REST_TOKEN",
  ])("fails closed without %s", async (field) => {
    const d = dependencies();
    const missing = { ...env, [field]: undefined };
    await expect(
      createProductionChatBoundary(d, missing),
    ).rejects.toMatchObject({ message: "invalid_configuration" });
    expect(d.fetcher).not.toHaveBeenCalled();
    expect(d.prepare).not.toHaveBeenCalled();
    expect(d.provider.stream).not.toHaveBeenCalled();
  });
  it("does not infer deployment approval from VERCEL or accept the D122 test namespace", async () => {
    await expect(
      createProductionChatBoundary(dependencies(), {
        ...env,
        CHAT_DEPLOYMENT_APPROVED: "false",
      }),
    ).rejects.toThrow("invalid_configuration");
    await expect(
      createProductionChatBoundary(dependencies(), {
        ...env,
        CHAT_LIMITER_NAMESPACE: "digital-twin-m1-12-test",
      }),
    ).rejects.toThrow("invalid_configuration");
  });
  it("rejects providers without the protected counting capability", async () => {
    const d = dependencies();
    await expect(
      createProductionChatBoundary(
        { ...d, provider: { ...d.provider, requiresCountedInput: false } },
        env,
      ),
    ).rejects.toThrow("invalid_configuration");
    await expect(
      createProductionChatBoundary(
        { ...d, provider: { ...d.provider, model: "other-model" } },
        env,
      ),
    ).rejects.toThrow("invalid_configuration");
    await expect(
      createProductionChatBoundary(
        { ...d, provider: { ...d.provider, countInput: undefined as never } },
        env,
      ),
    ).rejects.toThrow("invalid_configuration");
    expect(d.fetcher).not.toHaveBeenCalled();
  });
  it.each([
    { CHAT_IDENTITY_SECRET: "short" },
    { CHAT_IDENTITY_SECRET: key + "\n" },
    { CHAT_PREVIOUS_IDENTITY_SECRET: key },
    { CHAT_PREVIOUS_IDENTITY_SECRET: key + "-old" },
  ])(
    "requires valid identity secrets and an explicit drained rotation",
    async (patch) => {
      await expect(
        createProductionChatBoundary(dependencies(), { ...env, ...patch }),
      ).rejects.toThrow("invalid_configuration");
    },
  );
  it("accepts a drained previous-secret configuration without contacting services", async () => {
    const d = dependencies();
    const settings = {
      ...env,
      CHAT_PREVIOUS_IDENTITY_SECRET: key + "-old",
      CHAT_IDENTITY_ROTATION_DRAINED: "true",
    };
    await createProductionChatBoundary(d, settings);
    expect(d.fetcher).not.toHaveBeenCalled();
  });
  it.each([
    { CHAT_MAX_INPUT_TOKENS: "4097" },
    { CHAT_MAX_CONTEXT_TOKENS: "4097" },
    { LLM_MAX_OUTPUT_TOKENS: "1025" },
    { LLM_MAX_OUTPUT_TOKENS: "0" },
    { CHAT_MAX_INPUT_TOKENS: "NaN" },
    { LLM_TIMEOUT_MS: "0" },
    { LLM_MAX_INPUT_BYTES: "0" },
    { LLM_PROVIDER: "openai" },
    { LLM_CHAT_MODEL: "other-model" },
  ])("rejects invalid or unaffordable token/output settings", async (patch) => {
    const d = dependencies();
    await expect(
      createProductionChatBoundary(d, { ...env, ...patch }),
    ).rejects.toThrow("invalid_configuration");
    expect(d.fetcher).not.toHaveBeenCalled();
  });
  it("gets privacy contact only from the approved canonical source and returns no secrets", async () => {
    const d = dependencies();
    const boundary = await createProductionChatBoundary(d, env);
    expect(boundary.privacy.contact).toBe(await approvedPrivacyContact());
    expect(Object.keys(boundary.privacy.notices)).toHaveLength(3);
    expect(JSON.stringify(boundary)).not.toContain(key);
    expect(JSON.stringify(boundary)).not.toContain(
      env.UPSTASH_REDIS_REST_TOKEN,
    );
    expect(d.fetcher).not.toHaveBeenCalled();
    const root = await mkdtemp(join(tmpdir(), "digital-twin-security-"));
    try {
      await expect(
        createProductionChatBoundary({ ...d, root }, env),
      ).rejects.toThrow("invalid_configuration");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
  it("unavailable persistent ledger blocks preparation and generation, without initialization/retry", async () => {
    const d = dependencies(),
      boundary = await createProductionChatBoundary(d, env);
    await expect(
      boundary.run(
        input,
        new Headers({ "x-vercel-forwarded-for": "192.0.2.1" }),
      ),
    ).rejects.toThrow("unavailable");
    expect(d.fetcher).toHaveBeenCalledOnce();
    expect(d.prepare).not.toHaveBeenCalled();
    expect(d.provider.stream).not.toHaveBeenCalled();
    const command = JSON.parse(d.fetcher.mock.calls[0][1]!.body as string);
    expect(command[0]).toBe("EVAL");
    expect(command[1]).not.toContain("SET', KEYS[2], ARGV[6]");
  });
  it("rejects an arbitrary IP string or spoofable header before Redis", async () => {
    const d = dependencies(),
      boundary = await createProductionChatBoundary(d, env);
    await expect(boundary.run(input, "192.0.2.1")).rejects.toThrow();
    await expect(
      boundary.run(input, new Headers({ "x-forwarded-for": "192.0.2.1" })),
    ).rejects.toThrow();
    expect(d.fetcher).not.toHaveBeenCalled();
  });
  it("permits only one matching Voyage query in the preparation scope", async () => {
    const d = dependencies();
    d.fetcher.mockResolvedValue(Response.json({ result: "ok" }));
    const embedded = vi.fn(async () => ({
      embedding_fingerprint: "synthetic",
      vector: [],
    }));
    const boundary = await createProductionChatBoundary(
      {
        ...d,
        createQueryProvider: () => ({
          fingerprint: "synthetic",
          embedQuery: embedded,
        }),
        prepare: async (payload, signal, query) => {
          await query.embedQuery(payload.message, signal);
          await query.embedQuery(payload.message, signal);
          return { request, context: [] };
        },
      },
      env,
    );
    await expect(
      boundary.run(
        input,
        new Headers({ "x-vercel-forwarded-for": "192.0.2.1" }),
      ),
    ).rejects.toThrow("invalid_input");
    expect(embedded).toHaveBeenCalledOnce();
    expect(d.provider.stream).not.toHaveBeenCalled();
  });
});

describe("production query usage wiring", () => {
  it("meters one completed query and rejects use after preparation ends", async () => {
    const d = dependencies();
    d.fetcher.mockImplementation(async () => Response.json({ result: "ok" }));
    let saved: QueryEmbeddingProvider | undefined;
    const embedded = vi.fn();
    const boundary = await createProductionChatBoundary(
      {
        ...d,
        createQueryProvider: (observe) => ({
          fingerprint: "synthetic",
          embedQuery: async () => {
            embedded();
            observe({ inputTokens: 10 });
            return { embedding_fingerprint: "synthetic", vector: [] };
          },
        }),
        prepare: async (payload, signal, query) => {
          saved = query;
          await query.embedQuery(payload.message, signal);
          return { request, context: [] };
        },
      },
      env,
    );
    expect(
      (
        await boundary.run(
          input,
          new Headers({ "x-vercel-forwarded-for": "192.0.2.1" }),
        )
      ).text,
    ).toBe("OK");
    expect(embedded).toHaveBeenCalledOnce();
    expect(JSON.parse(d.fetcher.mock.calls[1][1]!.body as string).at(-2)).toBe(
      "13",
    );
    await expect(saved!.embedQuery(input.message)).rejects.toThrow(
      "invalid_input",
    );
    expect(embedded).toHaveBeenCalledOnce();
  });
});

describe("money proof and safe usage provenance", () => {
  it("covers full documented Voyage envelope and the entire output/thinking cap in USD 0.02", () => {
    expect(voyageQueryReservationTokens).toBe(120000);
    expect(affordableInputTokens()).toBe(10133);
    const config = mvpBoundaryConfig({
      maxInputTokens: 4096,
      maxContextTokens: 4096,
    });
    expect(() =>
      assertCostEnvelope(config, voyageQueryReservationTokens, now),
    ).not.toThrow();
    expect(
      estimatedCost(
        {
          inputTokens: 4096,
          outputTokens: 1,
          thinkingTokens: 1023,
          totalTokens: 5120,
        },
        120000,
        now,
      ).costMicrousd,
    ).toBe(18189);
    expect(() =>
      assertCostEnvelope({ ...config, maxInputTokens: 10133 }, 120000, now),
    ).not.toThrow();
    expect(() =>
      assertCostEnvelope({ ...config, maxInputTokens: 10134 }, 120000, now),
    ).toThrow("spending_limit");
    expect(() =>
      assertCostEnvelope(config, 120000, mvpPricing.validUntil - 10000),
    ).toThrow();
  });
  it.each([undefined, 0, NaN, -1, 1.5])(
    "does not settle an absent/invalid query usage report: %s",
    async (amount) => {
      const config = mvpBoundaryConfig({
        maxInputTokens: 1000,
        maxContextTokens: 500,
      });
      const limiter = createDevelopmentLimiter("test");
      const run = createChatBoundary({
        environment: "test",
        config,
        identitySecret: key,
        limiter,
        countTokens: () => 10,
        providerMaxOutputTokens: 1024,
        settleCost: (u, e) => estimatedCost(u, e, now),
        prepare: async (_p, _s, observe) => {
          if (amount !== undefined) observe({ inputTokens: amount });
          return { request, context: [], embeddingTokens: 10 };
        },
        provider: dependencies().provider,
      });
      await run(input, "192.0.2.1");
      expect(limiter.snapshot().reservedMicrousd).toBe(20000);
    },
  );
  it("does not refund duplicate/ambiguous reports, even when totals would be small", async () => {
    const limiter = createDevelopmentLimiter("test");
    const run = createChatBoundary({
      environment: "test",
      config: mvpBoundaryConfig({
        maxInputTokens: 1000,
        maxContextTokens: 500,
      }),
      identitySecret: key,
      limiter,
      countTokens: () => 10,
      providerMaxOutputTokens: 1024,
      settleCost: (u, e) => estimatedCost(u, e, now),
      provider: dependencies().provider,
      prepare: async (_p, _s, observe) => {
        observe({ inputTokens: 10 });
        observe({ inputTokens: 10 });
        return { request, context: [] };
      },
    });
    await run(input, "192.0.2.1");
    expect(limiter.snapshot().reservedMicrousd).toBe(20000);
  });
  it.each([
    undefined,
    { ...usage, inputTokens: 0, totalTokens: 3 },
    { ...usage, outputTokens: 0, totalTokens: 11 },
    { ...usage, totalTokens: 99 },
  ])("cannot refund without complete valid Gemini usage", async (reported) => {
    const evaluate = vi.fn<RedisEval>().mockResolvedValue("ok");
    const s = createUpstashLimiter(
      {
        url: env.UPSTASH_REDIS_REST_URL,
        token: env.UPSTASH_REDIS_REST_TOKEN,
        namespace: "synthetic",
        epoch: "v1",
      },
      { eval: evaluate, now: () => now },
    );
    const id = randomUUID();
    await s.limiter.acquire(
      {
        requestId: id,
        config: mvpBoundaryConfig({
          maxInputTokens: 1000,
          maxContextTokens: 500,
        }),
        ...privateIdentity("192.0.2.1", key, undefined, now),
      },
      new AbortController().signal,
    );
    await s.limiter.finish(id, reported as LLMUsage | undefined, {
      costMicrousd: 1,
      pricingVersion: mvpPricing.version,
    });
    expect(evaluate.mock.calls[1][2][1]).toBe("-1");
  });
  it("uses UTC calendar months and fixed retention across leap/year boundaries", () => {
    const leap = redisPeriods(Date.UTC(2028, 1, 29, 23, 59));
    expect(leap.month).toBe(Date.UTC(2028, 1, 1));
    expect(leap.end).toBe(Date.UTC(2028, 2, 1));
    expect(leap.retain).toBe(Date.UTC(2028, 3, 1));
    expect(redisPeriods(Date.UTC(2026, 11, 31, 23, 59)).end).toBe(
      Date.UTC(2027, 0, 1),
    );
  });
});
