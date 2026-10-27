import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createGeminiProvider,
  createServerLLMProvider,
} from "../../lib/ai/gemini";
import type { GeminiHttpFailure } from "../../lib/ai/gemini-diagnostics";
import { LLMError } from "../../lib/ai/llm-provider";
import { createChatBoundary } from "../../lib/security/chat-boundary";
import {
  createDevelopmentLimiter,
  mvpBoundaryConfig,
} from "../../lib/security/rate-limit";
import { createChatPost } from "../../lib/chat/transport";

const key = "synthetic-api-key-never-retain";
const sensitive = "Synthetic confidential excerpt and personal contact";
const id = "e71c29bd-43cb-42ac-94ab-17ea4073cab1";
const request = {
  system: "Synthetic system",
  messages: [{ role: "user" as const, text: "Synthetic question" }],
};
const failure = (
  headers: Record<string, string> = {},
  body: unknown = {
    error: {
      code: 503,
      status: "UNAVAILABLE",
      message: `${key} ${sensitive}`,
      details: [{ secret: key }],
    },
  },
) => Response.json(body, { status: 503, headers });
async function run(provider: ReturnType<typeof createGeminiProvider>) {
  for await (const event of provider.stream(request)) void event;
}
afterEach(() => vi.useRealTimers());
describe("opt-in private Gemini HTTP diagnostics", () => {
  it.each(["countTokens", "streamGenerateContent"] as const)(
    "%s retains only bounded safe metadata and never retries",
    async (operation) => {
      const observe = vi.fn();
      const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
        failure({
          "retry-after": "5",
          "x-goog-request-id": id,
          authorization: key,
          "x-provider-debug": sensitive,
          "set-cookie": key,
        }),
      );
      const provider = createGeminiProvider({
        apiKey: key,
        fetcher,
        onHttpFailure: observe,
      });
      const error = await (
        operation === "countTokens"
          ? provider.countInput(request)
          : run(provider)
      ).catch((e) => e);
      expect(error).toBeInstanceOf(LLMError);
      expect(error.code).toBe("provider_failure");
      expect(error).not.toHaveProperty("cause");
      expect(error).not.toHaveProperty("diagnostics");
      expect(observe).toHaveBeenCalledExactlyOnceWith({
        operation,
        httpStatus: 503,
        googleCode: 503,
        googleStatus: "UNAVAILABLE",
        retryAfter: "5",
        requestId: id,
      });
      expect(Object.isFrozen(observe.mock.calls[0][0])).toBe(true);
      for (const text of [
        key,
        sensitive,
        "message",
        "details",
        "set-cookie",
        "authorization",
      ])
        expect(JSON.stringify([error, observe.mock.calls])).not.toContain(text);
      expect(fetcher).toHaveBeenCalledOnce();
    },
  );
  it("accepts canonical Retry-After dates and the fallback UUID request header", async () => {
    const observe = vi.fn();
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      failure({
        "retry-after": "Sun, 25 Oct 2026 20:00:00 GMT",
        "x-request-id": id,
      }),
    );
    await run(
      createGeminiProvider({ apiKey: key, fetcher, onHttpFailure: observe }),
    ).catch(() => {});
    expect(observe.mock.calls[0][0]).toMatchObject({
      retryAfter: "Sun, 25 Oct 2026 20:00:00 GMT",
      requestId: id,
    });
  });
  it.each<{
    headers: Record<string, string>;
    body: {
      error: {
        code: number;
        status: string;
        message?: string;
        details?: string;
      };
    };
  }>([
    {
      headers: { "retry-after": key, "x-goog-request-id": key },
      body: { error: { code: 503, status: sensitive, message: key } },
    },
    {
      headers: { "retry-after": "99999999999", "x-request-id": sensitive },
      body: { error: { code: 403, status: "UNAVAILABLE", message: key } },
    },
    {
      headers: { "retry-after": "Sun, 99 Oct 2026 20:00:00 GMT" },
      body: { error: { code: 503, status: "UNAVAILABLE", details: key } },
    },
  ])(
    "omits malformed, mismatched, sensitive or unknown fields",
    async ({ headers, body }) => {
      const observe = vi.fn();
      const fetcher = vi
        .fn<typeof fetch>()
        .mockResolvedValue(failure(headers, body));
      await run(
        createGeminiProvider({ apiKey: key, fetcher, onHttpFailure: observe }),
      ).catch(() => {});
      const d = observe.mock.calls[0][0] as GeminiHttpFailure;
      expect(d.httpStatus).toBe(503);
      expect(d.retryAfter).toBeUndefined();
      expect(d.requestId).toBeUndefined();
      expect(JSON.stringify(d)).not.toContain(key);
      expect(JSON.stringify(d)).not.toContain(sensitive);
      if (body.error.code === 403) expect(d.googleCode).toBeUndefined();
    },
  );
  it("omits a UUID request ID if it matches the configured credential", async () => {
    const observe = vi.fn();
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(failure({ "x-request-id": id }));
    await run(
      createGeminiProvider({ apiKey: id, fetcher, onHttpFailure: observe }),
    ).catch(() => {});
    expect(observe.mock.calls[0][0]).not.toHaveProperty("requestId");
  });
  it.each([
    "not JSON",
    JSON.stringify({ error: { message: key, padding: "x".repeat(4096) } }),
  ])(
    "bounds malformed/oversized error bodies without changing HTTP error semantics",
    async (body) => {
      const observe = vi.fn();
      const cancel = vi.fn();
      const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
        new Response(
          new ReadableStream({
            start(c) {
              c.enqueue(new TextEncoder().encode(body));
              c.close();
            },
            cancel,
          }),
          { status: 503, headers: { "content-type": "application/json" } },
        ),
      );
      await expect(
        run(
          createGeminiProvider({
            apiKey: key,
            fetcher,
            onHttpFailure: observe,
          }),
        ),
      ).rejects.toThrow("provider_failure");
      expect(observe).toHaveBeenCalledExactlyOnceWith({
        operation: "streamGenerateContent",
        httpStatus: 503,
      });
      expect(fetcher).toHaveBeenCalledOnce();
    },
  );
  it("does not read error bodies when diagnostics are disabled", async () => {
    const cancel = vi.fn();
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(new ReadableStream({ cancel }), {
        status: 503,
        headers: { "content-type": "application/json" },
      }),
    );
    await expect(
      run(createGeminiProvider({ apiKey: key, fetcher })),
    ).rejects.toThrow("provider_failure");
    expect(cancel).toHaveBeenCalledOnce();
    expect(fetcher).toHaveBeenCalledOnce();
  });
  it("ignores observer exceptions and rejected promises", async () => {
    for (const observer of [
      () => {
        throw Error(key);
      },
      async () => {
        throw Error(key);
      },
    ]) {
      const fetcher = vi.fn<typeof fetch>().mockResolvedValue(failure());
      await expect(
        run(
          createGeminiProvider({
            apiKey: key,
            fetcher,
            onHttpFailure: observer,
          }),
        ),
      ).rejects.toThrow("provider_failure");
      expect(fetcher).toHaveBeenCalledOnce();
    }
  });
  it("a hanging diagnostic body cannot extend the existing deadline", async () => {
    vi.useFakeTimers();
    const observe = vi.fn();
    const cancel = vi.fn();
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(new ReadableStream({ cancel }), {
        status: 503,
        headers: { "content-type": "application/json" },
      }),
    );
    const result = expect(
      run(
        createGeminiProvider({
          apiKey: key,
          fetcher,
          onHttpFailure: observe,
          timeoutMs: 20,
        }),
      ),
    ).rejects.toThrow("timeout");
    await vi.advanceTimersByTimeAsync(21);
    await result;
    expect(cancel).toHaveBeenCalled();
    expect(fetcher).toHaveBeenCalledOnce();
    expect(observe).toHaveBeenCalledExactlyOnceWith({
      operation: "streamGenerateContent",
      httpStatus: 503,
    });
  });
  it("keeps diagnostic fields out of public SSE and conservative accounting", async () => {
    const observe = vi.fn();
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        failure({ "retry-after": "7", "x-goog-request-id": id }),
      );
    const provider = createServerLLMProvider(
      { GEMINI_API_KEY: key },
      fetcher,
      false,
      observe,
    );
    const limiter = createDevelopmentLimiter("test");
    const runBoundary = createChatBoundary({
      environment: "test",
      config: mvpBoundaryConfig({
        maxInputTokens: 2346,
        maxContextTokens: 2346,
      }),
      identitySecret: "synthetic-identity-secret-at-least-32",
      limiter,
      provider,
      providerMaxOutputTokens: 1024,
      countTokens: () => 10,
      prepare: async () => ({ request, context: [] }),
    });
    const post = createChatPost(async () => ({
      run: async (payload, _headers, signal) => {
        await runBoundary(payload, "192.0.2.1", signal);
        throw Error("Unreachable after failed provider");
      },
    }));
    const result = await post(
      new Request("http://127.0.0.1/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          message: "Synthetic question",
          locale: "en-US",
          conversation: [],
        }),
      }),
    );
    const text = await result.text();
    expect(text).toContain("event: error");
    expect(text).not.toContain("event: response");
    for (const value of [
      key,
      sensitive,
      id,
      "UNAVAILABLE",
      "retryAfter",
      "googleStatus",
      "httpStatus",
    ])
      expect(text).not.toContain(value);
    expect(observe).toHaveBeenCalledOnce();
    expect(fetcher).toHaveBeenCalledOnce();
    expect(limiter.snapshot().reservedMicrousd).toBe(20000);
  });
});
