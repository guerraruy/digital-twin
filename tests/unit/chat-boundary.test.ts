import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createChatBoundary,
  chatPayloadSchema,
} from "../../lib/security/chat-boundary";
import {
  boundaryConfigSchema,
  createDevelopmentLimiter,
} from "../../lib/security/rate-limit";
import {
  privateSubject,
  privacyNotices,
  publicBoundaryError,
  safeBoundaryLog,
} from "../../lib/security/privacy";
import {
  LLMError,
  type LLMEvent,
  type LLMRequest,
} from "../../lib/ai/llm-provider";
import { createGeminiProvider } from "../../lib/ai/gemini";
import { securityHeaders } from "../../lib/security/headers";

// Synthetic policy only. These values are NOT approved production configuration.
const config = {
  maxConcurrent: 2,
  maxVisitorConcurrent: 2,
  requestsPerMinute: 100,
  requestsPerDay: 100,
  maxInputTokens: 1000,
  maxContextTokens: 500,
  maxOutputTokens: 20,
  maxRequestBytes: 16384,
  requestCostMicrousd: 10,
  spendingCeilingMicrousd: 1000,
  spendingWindowMs: 86400000,
};
const input = { message: "Synthetic question", locale: "en-US" };
const request: LLMRequest = {
  system: "Synthetic system",
  messages: [{ role: "user", text: "Synthetic question" }],
};
const usage = {
  inputTokens: 10,
  outputTokens: 2,
  thinkingTokens: 1,
  totalTokens: 13,
};
const secret = "synthetic-rotation-secret-32-characters";
const ip = "192.0.2.1";
function setup(
  overrides: Partial<Parameters<typeof createChatBoundary>[0]> = {},
) {
  const prepare = vi.fn(async () => ({
    request,
    context: ["Synthetic context"],
  }));
  const stream = vi.fn(async function* (): AsyncGenerator<LLMEvent> {
    yield { type: "text", text: "OK" };
    yield { type: "done", model: "synthetic", usage };
  });
  const log = vi.fn();
  const limiter = createDevelopmentLimiter("test");
  const finish = vi.spyOn(limiter, "finish");
  const options = {
    environment: "test" as const,
    config,
    identitySecret: secret,
    limiter,
    provider: { model: "synthetic", stream },
    providerMaxOutputTokens: 20,
    countTokens: (r: LLMRequest) =>
      r.system.length + r.messages.reduce((n, m) => n + m.text.length, 0),
    prepare,
    log,
    ...overrides,
  };
  return {
    run: createChatBoundary(options),
    stream,
    prepare,
    log,
    limiter,
    finish,
  };
}
afterEach(() => vi.useRealTimers());
describe("request and usage boundary", () => {
  it("accepts valid input and accounts usage without persisting content", async () => {
    const s = setup();
    expect(await s.run(input, ip)).toMatchObject({ text: "OK", usage });
    expect(s.prepare).toHaveBeenCalledOnce();
    expect(s.stream).toHaveBeenCalledOnce();
    expect(s.finish).toHaveBeenCalledWith(expect.any(String), usage);
    expect(s.log.mock.calls[0][0]).toMatchObject({
      code: "ok",
      event: "chat_request",
    });
    expect(JSON.stringify(s.log.mock.calls)).not.toContain(input.message);
  });
  it.each([
    { ...input, message: "x".repeat(801) },
    { ...input, message: " " },
    { ...input, locale: "unknown" },
    { ...input, apiKey: "synthetic-secret" },
    {
      ...input,
      conversation: Array.from({ length: 13 }, () => ({
        role: "user",
        text: "x",
      })),
    },
    { ...input, conversation: [{ role: "system", text: "x" }] },
    { ...input, phone: "+1-202-555-0199" },
  ])(
    "rejects malformed/oversized payloads before costly work",
    async (payload) => {
      const s = setup();
      await expect(s.run(payload, ip)).rejects.toMatchObject({
        code: "invalid_input",
      });
      expect(s.prepare).not.toHaveBeenCalled();
      expect(s.stream).not.toHaveBeenCalled();
    },
  );
  it("bounds aggregate UTF-8 bytes independently of character counts", async () => {
    const s = setup({ config: { ...config, maxRequestBytes: 100 } });
    await expect(
      s.run({ ...input, message: "é".repeat(80) }, ip),
    ).rejects.toMatchObject({ code: "invalid_input" });
    expect(s.prepare).not.toHaveBeenCalled();
  });
  it("rejects input tokens before retrieval", async () => {
    const s = setup({ countTokens: () => 1001 });
    await expect(s.run(input, ip)).rejects.toMatchObject({
      code: "token_limit",
    });
    expect(s.prepare).not.toHaveBeenCalled();
    expect(s.stream).not.toHaveBeenCalled();
  });
  it.each([NaN, -1, 1.5, Infinity])(
    "rejects invalid token counters: %s",
    async (count) => {
      const s = setup({ countTokens: () => count });
      await expect(s.run(input, ip)).rejects.toMatchObject({
        code: "invalid_configuration",
      });
      expect(s.stream).not.toHaveBeenCalled();
    },
  );
  it.each([
    { request, context: Array(9).fill("x") },
    { request, context: ["x".repeat(501)] },
    { request: { ...request, system: "x".repeat(1001) }, context: [] },
  ])(
    "rejects oversized prepared context/prompt before generation",
    async (prepared) => {
      const s = setup({ prepare: async () => prepared });
      await expect(s.run(input, ip)).rejects.toBeInstanceOf(Error);
      expect(s.stream).not.toHaveBeenCalled();
    },
  );
  it("counts thinking tokens in the output ceiling", async () => {
    const s = setup({
      provider: {
        model: "synthetic",
        async *stream() {
          yield {
            type: "done",
            model: "synthetic",
            usage: { ...usage, thinkingTokens: 20, totalTokens: 32 },
          };
        },
      },
    });
    await expect(s.run(input, ip)).rejects.toMatchObject({
      code: "token_limit",
    });
  });
  it.each([
    { request, context: ["x".repeat(16384)] },
    { request: { ...request, system: "x".repeat(32769) }, context: [] },
    { request, context: [123] },
  ])(
    "retains prepared byte/schema/type rejection before exact counting",
    async (prepared) => {
      const count = vi.fn(async () => 10);
      const s = setup({
        countGenerationInput: count,
        prepare: async () => prepared as never,
      });
      await expect(s.run(input, ip)).rejects.toMatchObject({
        code: "invalid_input",
      });
      expect(count).not.toHaveBeenCalled();
      expect(s.stream).not.toHaveBeenCalled();
    },
  );
  it("shares the initial 10-per-10-minute quota across locales", async () => {
    const s = setup();
    for (let i = 0; i < 10; i++)
      await s.run({ ...input, locale: i % 2 ? "pt-BR" : "it-IT" }, ip);
    await expect(s.run(input, ip)).rejects.toMatchObject({
      code: "rate_limited",
    });
    expect(s.stream).toHaveBeenCalledTimes(10);
    expect(s.prepare).toHaveBeenCalledTimes(10);
  });
  it("uses a rolling window rather than allowing a boundary burst", async () => {
    let time = 0;
    const s = setup({ limiter: createDevelopmentLimiter("test", () => time) });
    for (let i = 0; i < 10; i++) await s.run(input, ip);
    time = 599999;
    await expect(s.run(input, ip)).rejects.toMatchObject({
      code: "rate_limited",
    });
    time = 600000;
    await expect(s.run(input, ip)).resolves.toMatchObject({ text: "OK" });
  });
  it("reserves globally across IPs and keeps failed requests charged", async () => {
    const s = setup({
      config: { ...config, spendingCeilingMicrousd: 10 },
      prepare: async () => {
        throw new Error("synthetic sensitive prompt/key");
      },
    });
    await expect(s.run(input, ip)).rejects.toMatchObject({
      code: "provider_failure",
    });
    await expect(s.run(input, "192.0.2.2")).rejects.toMatchObject({
      code: "spending_limit",
    });
    expect(s.stream).not.toHaveBeenCalled();
  });
  it("atomically reserves a budget during concurrent requests from different IPs", async () => {
    const s = setup({ config: { ...config, spendingCeilingMicrousd: 10 } });
    const results = await Promise.allSettled([
      s.run(input, ip),
      s.run(input, "192.0.2.2"),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(s.stream).toHaveBeenCalledOnce();
    expect(s.prepare).toHaveBeenCalledOnce();
  });
  it("enforces global concurrency before retrieval across distinct IPs", async () => {
    let release!: () => void;
    const wait = new Promise<void>((r) => {
      release = r;
    });
    const s = setup({
      config: { ...config, maxConcurrent: 1 },
      prepare: async () => {
        await wait;
        return { request, context: [] };
      },
    });
    const first = s.run(input, ip);
    await vi.waitFor(() => expect(s.limiter.finish).not.toHaveBeenCalled());
    await expect(s.run(input, "192.0.2.2")).rejects.toMatchObject({
      code: "concurrency_limit",
    });
    release();
    await first;
    expect(s.stream).toHaveBeenCalledOnce();
  });
  it.each(["production", "staging"])(
    "cannot create memory fallback in %s",
    (env) => {
      expect(() => createDevelopmentLimiter(env)).toThrow(
        "invalid_configuration",
      );
    },
  );
  it("fails closed with missing or memory-only production storage", () => {
    expect(() => setup({ limiter: undefined })).toThrow(
      "invalid_configuration",
    );
    expect(() => setup({ environment: "production" })).toThrow(
      "invalid_configuration",
    );
  });
  it.each([
    {},
    { ...config, requestCostMicrousd: 0 },
    { ...config, maxConcurrent: 0 },
    { ...config, spendingCeilingMicrousd: 9 },
    { ...config, timeoutMs: 20001 },
    { ...config, maxInputTokens: NaN },
    { ...config, spendingWindowMs: -1 },
  ])("requires explicit valid budgets/configuration", (c) => {
    expect(() => setup({ config: c })).toThrow("invalid_configuration");
  });
  it("requires provider output ceiling and identity secret", () => {
    expect(() => setup({ identitySecret: "short" })).toThrow(
      "invalid_configuration",
    );
    expect(() => setup({ providerMaxOutputTokens: 21 })).toThrow(
      "invalid_configuration",
    );
    expect(boundaryConfigSchema.parse(config).timeoutMs).toBe(20000);
  });
  it("rejects pre-cancelled requests without costly work or leaking abort reason", async () => {
    const s = setup();
    const controller = new AbortController();
    controller.abort("synthetic-secret");
    await expect(s.run(input, ip, controller.signal)).rejects.toMatchObject({
      code: "cancelled",
      message: "cancelled",
    });
    expect(s.prepare).not.toHaveBeenCalled();
    expect(s.stream).not.toHaveBeenCalled();
  });
  it("times out non-cooperative preparation and releases concurrency", async () => {
    vi.useFakeTimers();
    const s = setup({ prepare: () => new Promise(() => {}) });
    const result = expect(s.run(input, ip)).rejects.toMatchObject({
      code: "timeout",
    });
    await vi.advanceTimersByTimeAsync(20000);
    await result;
    expect(s.finish).toHaveBeenCalledOnce();
    expect(s.stream).not.toHaveBeenCalled();
  });
  it("cancels in-flight generation and cleans up the iterator", async () => {
    const controller = new AbortController();
    let providerSignal: AbortSignal | undefined;
    const cleanup = vi.fn();
    const s = setup({
      provider: {
        model: "synthetic",
        stream(_r, signal) {
          providerSignal = signal;
          return {
            [Symbol.asyncIterator]() {
              return {
                next: () => new Promise(() => {}),
                return: async () => {
                  cleanup();
                  return { done: true as const, value: undefined };
                },
              };
            },
          };
        },
      },
    });
    const result = expect(
      s.run(input, ip, controller.signal),
    ).rejects.toMatchObject({ code: "cancelled" });
    await vi.waitFor(() => expect(providerSignal).toBeDefined());
    controller.abort("synthetic-secret");
    await result;
    expect(providerSignal!.aborted).toBe(true);
    expect(cleanup).toHaveBeenCalledOnce();
  });
  it.each([
    new Error("synthetic-secret"),
    new LLMError("rate_limited"),
    new LLMError("timeout"),
  ])("sanitizes provider failures without retries", async (error) => {
    const stream = vi.fn(() => {
      throw error;
    });
    const s = setup({ provider: { model: "synthetic", stream } });
    const result = await s.run(input, ip).catch((e) => e);
    expect(result.message).not.toContain("synthetic-secret");
    expect(stream).toHaveBeenCalledOnce();
    expect(s.finish).toHaveBeenCalledOnce();
    expect(JSON.stringify(s.log.mock.calls)).not.toContain("synthetic-secret");
  });
  it("cannot turn a failed finish or logger into free spending", async () => {
    const limiter = createDevelopmentLimiter("test");
    limiter.finish = async () => {
      throw new Error("synthetic-secret");
    };
    const s = setup({
      limiter,
      config: { ...config, spendingCeilingMicrousd: 10 },
      log: () => {
        throw new Error("synthetic-secret");
      },
    });
    await expect(s.run(input, ip)).rejects.toMatchObject({
      code: "unavailable",
    });
    await expect(s.run(input, "192.0.2.2")).rejects.toMatchObject({
      code: "spending_limit",
    });
    expect(s.stream).toHaveBeenCalledOnce();
  });
});
describe("privacy and public failures", () => {
  it("does not call the actual Gemini transport for rejected requests", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const provider = createGeminiProvider({
      apiKey: "synthetic-secret-key",
      maxOutputTokens: 20,
      fetcher,
    });
    const s = setup({ provider });
    await expect(
      s.run({ ...input, message: "x".repeat(801) }, ip),
    ).rejects.toMatchObject({ code: "invalid_input" });
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("fails closed when distributed storage throws or hangs", async () => {
    const s = setup({
      environment: "production",
      countGenerationInput: async () => 10,
      readTrustedIp: () => ip,
      assertCostEnvelope: () => {},
      settleCost: () => ({ costMicrousd: 0, pricingVersion: "synthetic" }),
      limiter: {
        kind: "distributed",
        acquire: async () => {
          throw new Error("synthetic-storage-credential");
        },
        finish: async () => {},
      },
    });
    await expect(s.run(input, new Headers())).rejects.toMatchObject({
      code: "unavailable",
      message: "unavailable",
    });
    expect(s.prepare).not.toHaveBeenCalled();
    expect(s.stream).not.toHaveBeenCalled();
    vi.useFakeTimers();
    const hanging = setup({
      limiter: {
        kind: "distributed",
        acquire: () => new Promise(() => {}),
        finish: async () => {},
      },
    });
    const result = expect(hanging.run(input, ip)).rejects.toMatchObject({
      code: "timeout",
    });
    await vi.advanceTimersByTimeAsync(20000);
    await result;
    expect(hanging.stream).not.toHaveBeenCalled();
  });
  it("cleans up a reservation acknowledged after cancellation without starting work", async () => {
    let release!: () => void;
    const finish = vi.fn(async () => {});
    const s = setup({
      limiter: {
        kind: "distributed",
        acquire: () =>
          new Promise<void>((r) => {
            release = r;
          }),
        finish,
      },
    });
    const controller = new AbortController();
    const result = expect(
      s.run(input, ip, controller.signal),
    ).rejects.toMatchObject({ code: "cancelled" });
    await vi.waitFor(() => expect(release).toBeDefined());
    controller.abort();
    await result;
    release();
    await vi.waitFor(() => expect(finish).toHaveBeenCalledOnce());
    expect(s.prepare).not.toHaveBeenCalled();
    expect(s.stream).not.toHaveBeenCalled();
  });
  it("times out a non-cooperative provider iterator and cancels its signal", async () => {
    vi.useFakeTimers();
    let signal: AbortSignal | undefined;
    const cleanup = vi.fn(async () => ({
      done: true as const,
      value: undefined,
    }));
    const s = setup({
      provider: {
        model: "synthetic",
        stream(_r, provided) {
          signal = provided;
          return {
            [Symbol.asyncIterator]: () => ({
              next: () => new Promise(() => {}),
              return: cleanup,
            }),
          };
        },
      },
    });
    const result = expect(s.run(input, ip)).rejects.toMatchObject({
      code: "timeout",
    });
    await vi.advanceTimersByTimeAsync(20000);
    await result;
    expect(signal!.aborted).toBe(true);
    expect(cleanup).toHaveBeenCalledOnce();
  });
  it("accounts known usage once and retains unknown failure reservations", async () => {
    const limiter = createDevelopmentLimiter("test");
    const s = setup({ limiter });
    const result = await s.run(input, ip);
    expect(limiter.snapshot()).toEqual({
      reservedMicrousd: 10,
      completed: 1,
      knownTokens: 13,
      unknownUsage: 0,
    });
    await limiter.finish(result.requestId, usage);
    expect(limiter.snapshot().knownTokens).toBe(13);
    const failed = setup({
      limiter,
      prepare: async () => {
        throw new Error("synthetic failure");
      },
    });
    await expect(failed.run(input, ip)).rejects.toThrow();
    expect(limiter.snapshot()).toEqual({
      reservedMicrousd: 20,
      completed: 2,
      knownTokens: 13,
      unknownUsage: 1,
    });
  });
  it("adds baseline security headers without overriding CSP or PDF caching", () => {
    const headers = securityHeaders(true)[0].headers;
    expect(headers).toContainEqual({
      key: "X-Content-Type-Options",
      value: "nosniff",
    });
    expect(headers.some((h) => h.key === "Strict-Transport-Security")).toBe(
      true,
    );
    expect(
      headers.some((h) => /Content-Security|Cache-Control/.test(h.key)),
    ).toBe(false);
    expect(
      securityHeaders(false)[0].headers.some(
        (h) => h.key === "Strict-Transport-Security",
      ),
    ).toBe(false);
  });
  it("pseudonymizes canonical IPs without locale or content", () => {
    expect(privateSubject(ip, secret)).toMatch(/^[a-f0-9]{64}$/);
    expect(privateSubject(ip, secret)).not.toContain(ip);
    expect(privateSubject("::ffff:192.0.2.1", secret)).toBe(
      privateSubject(ip, secret),
    );
    expect(privateSubject("2001:db8::1", secret)).toBe(
      privateSubject("2001:0db8:0:0:0:0:0:1", secret),
    );
    expect(privateSubject(ip, secret + "rotation")).not.toBe(
      privateSubject(ip, secret),
    );
    expect(() => privateSubject("visitor-header-value", secret)).toThrow();
  });
  it("redacts secrets by retaining only safe log fields", () => {
    const event = {
      requestId: "synthetic-secret",
      code: "synthetic-secret",
      elapsedMs: NaN,
      prompt: "synthetic question",
      apiKey: "synthetic-secret",
      phone: "+1-202-555-0199",
      cause: new Error("secret"),
    };
    expect(safeBoundaryLog(event as never)).toEqual({
      event: "chat_request",
      requestId: "invalid",
      code: "unavailable",
      elapsedMs: 0,
    });
  });
  it("returns localized private/no-store errors and privacy notices", () => {
    for (const locale of ["en-US", "it-IT", "pt-BR"] as const) {
      const result = publicBoundaryError(
        "spending_limit",
        locale,
        "synthetic-request-id",
      );
      expect(result.status).toBe(429);
      expect(result.headers["Cache-Control"]).toBe("private, no-store");
      expect(result.body.message).toBeTruthy();
      expect(privacyNotices[locale]).toBeTruthy();
    }
    expect(
      chatPayloadSchema.safeParse({ ...input, system: "visitor override" })
        .success,
    ).toBe(false);
  });
});
