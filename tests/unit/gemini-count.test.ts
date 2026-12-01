import { afterEach, describe, expect, it, vi } from "vitest";
import { createGeminiProvider, GEMINI_MODEL } from "../../lib/ai/gemini";
import {
  GEMINI_CHAT_SCHEMA_TOKEN_RESERVE,
  serializeGeminiRequest,
} from "../../lib/ai/gemini-request";
import { createChatBoundary } from "../../lib/security/chat-boundary";
import {
  createDevelopmentLimiter,
  mvpBoundaryConfig,
} from "../../lib/security/rate-limit";

const key = "synthetic-secret-never-in-errors";
const makeRequest = () => ({
  system: "Synthetic system: use only supplied evidence.",
  messages: [
    { role: "user" as const, text: "Previous synthetic question." },
    { role: "assistant" as const, text: "Synthetic history answer." },
    {
      role: "user" as const,
      text: "Pergunta: qual módulo?\nEvidence: <source>Modulo: privacidade e segurança. 日本語 🧪</source>",
    },
  ],
});
const reply = (body: unknown = { totalTokens: 30 }) => Response.json(body);
const done = (inputTokens = 30) =>
  new Response(
    `data: ${JSON.stringify({
      modelVersion: GEMINI_MODEL,
      candidates: [
        {
          index: 0,
          content: { role: "model", parts: [{ text: "OK" }] },
          finishReason: "STOP",
        },
      ],
      usageMetadata: {
        promptTokenCount: inputTokens,
        candidatesTokenCount: 1,
        thoughtsTokenCount: 0,
        totalTokenCount: inputTokens + 1,
      },
    })}\n\n`,
    { headers: { "content-type": "text/event-stream" } },
  );
afterEach(() => vi.useRealTimers());
describe("Gemini countTokens exact-input binding", () => {
  it("counts the complete generation request and sends that identical body once", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        reply({
          totalTokens: 30,
          cachedContentTokenCount: 0,
          promptTokensDetails: [{ modality: "TEXT", tokenCount: 30 }],
          cacheTokensDetails: [],
        }),
      )
      .mockResolvedValueOnce(done(30 + GEMINI_CHAT_SCHEMA_TOKEN_RESERVE));
    const provider = createGeminiProvider({
      apiKey: key,
      requireCountedInput: true,
      fetcher,
    });
    const request = {
      ...makeRequest(),
      responseFormat: "chat-response" as const,
    };
    expect(await provider.countInput(request)).toBe(
      30 + GEMINI_CHAT_SCHEMA_TOKEN_RESERVE,
    );
    const count = fetcher.mock.calls[0];
    expect(count[0]).toBe(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:countTokens`,
    );
    const counted = JSON.parse(count[1]!.body as string).generateContentRequest;
    expect(counted.model).toBe(`models/${GEMINI_MODEL}`);
    expect(counted.systemInstruction.parts[0].text).toBe(request.system);
    expect(counted.contents.map((m: { role: string }) => m.role)).toEqual([
      "user",
      "model",
      "user",
    ]);
    expect(counted.contents[2].parts[0].text).toBe(request.messages[2].text);
    const { responseMimeType, responseJsonSchema, ...controls } =
      counted.generationConfig;
    expect(controls).toEqual({
      maxOutputTokens: 1024,
      thinkingConfig: { thinkingLevel: "MINIMAL", includeThoughts: false },
    });
    expect(responseMimeType).toBe("application/json");
    expect(responseJsonSchema).toMatchObject({
      type: "object",
      additionalProperties: false,
      required: [
        "answer",
        "locale",
        "citations",
        "corpusReleaseId",
        "requestId",
      ],
      properties: {
        locale: { type: "string" },
        citations: {
          type: "array",
          maxItems: 8,
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              moduleId: { type: "string" },
              href: { type: "string" },
            },
          },
        },
      },
    });
    expect(
      responseJsonSchema.properties.citations.items.required,
    ).not.toContain("moduleId");
    const serializedConfig = JSON.stringify({
      responseMimeType,
      responseJsonSchema,
    });
    expect(serializedConfig).not.toMatch(
      /"\$(?:schema|ref)"|"(?:format|pattern|minLength|maxLength)"/,
    );
    expect(GEMINI_CHAT_SCHEMA_TOKEN_RESERVE).toBe(
      Buffer.byteLength(serializedConfig),
    );
    expect(1429 + GEMINI_CHAT_SCHEMA_TOKEN_RESERVE).toBeLessThanOrEqual(2346);
    for await (const event of provider.stream(request))
      expect(event.type).toMatch(/text|done/);
    const { model, ...wire } = counted;
    expect(model).toBe(`models/${GEMINI_MODEL}`);
    expect(fetcher.mock.calls[1][1]!.body).toBe(JSON.stringify(wire));
    expect(fetcher.mock.calls[1][1]!.body).toBe(
      serializeGeminiRequest(request, 1024, 16384),
    );
    await expect(
      provider.stream(request)[Symbol.asyncIterator]().next(),
    ).rejects.toMatchObject({ code: "invalid_input" });
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(count[0]).not.toContain(key);
    expect(count[1]).toMatchObject({
      cache: "no-store",
      redirect: "error",
      headers: { "x-goog-api-key": key },
    });
  });
  it("counts schema overhead against the existing input ceiling before generation", async () => {
    const rawLimit = 2346 - GEMINI_CHAT_SCHEMA_TOKEN_RESERVE;
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(reply({ totalTokens: rawLimit }))
      .mockResolvedValueOnce(reply({ totalTokens: rawLimit + 1 }));
    const provider = createGeminiProvider({
      apiKey: key,
      fetcher,
      requireCountedInput: true,
    });
    const request = {
      ...makeRequest(),
      responseFormat: "chat-response" as const,
    };
    expect(await provider.countInput(request)).toBe(2346);
    await expect(provider.countInput(request)).rejects.toMatchObject({
      code: "invalid_input",
    });
    await expect(
      provider.stream(request)[Symbol.asyncIterator]().next(),
    ).rejects.toMatchObject({ code: "invalid_input" });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it("blocks uncounted, copied, changed or expired requests before generation", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockImplementation(async () => reply());
    const provider = createGeminiProvider({
      apiKey: key,
      requireCountedInput: true,
      fetcher,
    });
    const request = makeRequest();
    await expect(
      provider.stream(request)[Symbol.asyncIterator]().next(),
    ).rejects.toThrow("invalid_input");
    expect(fetcher).not.toHaveBeenCalled();
    await provider.countInput(request);
    await expect(
      provider.stream(structuredClone(request))[Symbol.asyncIterator]().next(),
    ).rejects.toThrow("invalid_input");
    request.messages[2].text += " Changed context.";
    await expect(
      provider.stream(request)[Symbol.asyncIterator]().next(),
    ).rejects.toThrow("invalid_input");
    vi.useFakeTimers();
    await provider.countInput(request);
    vi.advanceTimersByTime(20001);
    await expect(
      provider.stream(request)[Symbol.asyncIterator]().next(),
    ).rejects.toThrow("invalid_input");
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it("rejects mutation while counting, with no generation or retry", async () => {
    const request = makeRequest();
    const fetcher = vi.fn<typeof fetch>(async () => {
      request.system += " mutation";
      return reply();
    });
    const p = createGeminiProvider({
      apiKey: key,
      requireCountedInput: true,
      fetcher,
    });
    await expect(p.countInput(request)).rejects.toThrow("invalid_input");
    expect(fetcher).toHaveBeenCalledOnce();
  });
  it("fails closed if generation reports more input than the admitted count", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(reply({ totalTokens: 29 }))
      .mockResolvedValueOnce(done());
    const p = createGeminiProvider({
      apiKey: key,
      requireCountedInput: true,
      fetcher,
    });
    const r = makeRequest();
    await p.countInput(r);
    await expect(
      p.stream(r)[Symbol.asyncIterator]().next(),
    ).rejects.toMatchObject({
      code: "malformed_response",
      usage: { inputTokens: 30 },
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it.each([
    {},
    { totalTokens: 0 },
    { totalTokens: -1 },
    { totalTokens: 1.5 },
    { totalTokens: "30" },
    { totalTokens: 2347 },
    { totalTokens: 30, cachedContentTokenCount: 1 },
    {
      totalTokens: 30,
      promptTokensDetails: [{ modality: "IMAGE", tokenCount: 30 }],
    },
    {
      totalTokens: 30,
      promptTokensDetails: [{ modality: "TEXT", tokenCount: 29 }],
    },
    { totalTokens: 30, unknown: true },
  ])(
    "rejects missing, invalid, excessive or ambiguous counts",
    async (body) => {
      const fetcher = vi.fn<typeof fetch>().mockResolvedValue(reply(body));
      const p = createGeminiProvider({
        apiKey: key,
        requireCountedInput: true,
        fetcher,
      });
      const r = makeRequest();
      await expect(p.countInput(r)).rejects.toBeInstanceOf(Error);
      await expect(p.stream(r)[Symbol.asyncIterator]().next()).rejects.toThrow(
        "invalid_input",
      );
      expect(fetcher).toHaveBeenCalledOnce();
    },
  );
  it.each([
    '{"totalTokens":30,"totalTokens":2}',
    '{"totalTokens":30,"\\u0074otalTokens":2}',
    "not JSON",
  ])("rejects ambiguous JSON keys and malformed JSON", async (text) => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(text, { headers: { "content-type": "application/json" } }),
      );
    await expect(
      createGeminiProvider({ apiKey: key, fetcher }).countInput(makeRequest()),
    ).rejects.toMatchObject({ code: "malformed_response" });
  });
  it.each([401, 403, 404, 429, 500, 503])(
    "sanitizes provider HTTP %s without retry",
    async (status) => {
      const fetcher = vi
        .fn<typeof fetch>()
        .mockResolvedValue(new Response(key, { status }));
      const error = await createGeminiProvider({ apiKey: key, fetcher })
        .countInput(makeRequest())
        .catch((e: Error) => e);
      expect(String(error)).not.toContain(key);
      expect(fetcher).toHaveBeenCalledOnce();
    },
  );
  it("bounds uncooperative transports, cancels and releases late responses", async () => {
    vi.useFakeTimers();
    let release!: (r: Response) => void;
    const fetcher = vi.fn<typeof fetch>(
      () =>
        new Promise((r) => {
          release = r;
        }),
    );
    const p = createGeminiProvider({ apiKey: key, fetcher });
    const result = expect(p.countInput(makeRequest())).rejects.toMatchObject({
      code: "timeout",
    });
    await vi.advanceTimersByTimeAsync(20000);
    await result;
    const cancel = vi.fn();
    release(new Response(new ReadableStream({ cancel })));
    await vi.advanceTimersByTimeAsync(0);
    expect(cancel).toHaveBeenCalledOnce();
  });
  it("cancels without exposing the caller's reason and does not fetch if pre-aborted", async () => {
    const c = new AbortController();
    c.abort(key);
    const fetcher = vi.fn<typeof fetch>();
    await expect(
      createGeminiProvider({ apiKey: key, fetcher }).countInput(
        makeRequest(),
        c.signal,
      ),
    ).rejects.toMatchObject({ code: "cancelled", message: "cancelled" });
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("bounds streamed counting bodies and cancels a stalled reader", async () => {
    vi.useFakeTimers();
    const cancel = vi.fn();
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(new ReadableStream({ cancel }), {
        headers: { "content-type": "application/json" },
      }),
    );
    const p = createGeminiProvider({ apiKey: key, fetcher });
    const result = expect(p.countInput(makeRequest())).rejects.toMatchObject({
      code: "timeout",
    });
    await vi.advanceTimersByTimeAsync(20000);
    await result;
    expect(cancel).toHaveBeenCalledOnce();
  });
  it("accepts the exact allowance and rejects excessive wire bodies without leaking content", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(reply({ totalTokens: 2346 }))
      .mockResolvedValueOnce(
        new Response(key + "x".repeat(16385), {
          headers: { "content-type": "application/json" },
        }),
      );
    const p = createGeminiProvider({ apiKey: key, fetcher });
    expect(await p.countInput(makeRequest())).toBe(2346);
    const error = await p.countInput(makeRequest()).catch((e: Error) => e);
    expect(String(error)).not.toContain(key);
    expect(error).toMatchObject({ code: "malformed_response" });
  });
  it("rejects tools, schemas, media and unknown input fields before counting", async () => {
    const fetcher = vi.fn<typeof fetch>();
    await expect(
      createGeminiProvider({ apiKey: key, fetcher }).countInput({
        ...makeRequest(),
        generationConfig: { responseSchema: {} },
      } as never),
    ).rejects.toThrow("invalid_input");
    expect(fetcher).not.toHaveBeenCalled();
  });
});

describe("counting is admitted and reserved with the chat request", () => {
  const config = mvpBoundaryConfig({
    maxInputTokens: 2346,
    maxContextTokens: 2346,
  });
  function setup(
    options: { count?: number; spending?: number; contextLimit?: number } = {},
  ) {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockImplementation(async () =>
        reply({ totalTokens: options.count ?? 30 }),
      );
    const provider = createGeminiProvider({
      apiKey: key,
      requireCountedInput: true,
      fetcher,
    });
    const limiter = createDevelopmentLimiter("test");
    const run = createChatBoundary({
      environment: "test",
      config: {
        ...config,
        spendingCeilingMicrousd: options.spending ?? 5000000,
        maxContextTokens: options.contextLimit ?? 2346,
      },
      identitySecret: "synthetic-identity-key-more-than-32-chars",
      limiter,
      provider,
      providerMaxOutputTokens: 1024,
      countGenerationInput: (r, s) => provider.countInput(r, s),
      countOnly: true,
      prepare: async () => ({
        request: makeRequest(),
        context: ["Synthetic context"],
      }),
    });
    return { run, limiter, fetcher };
  }
  it("retains a full reservation for the count-only smoke and never generates", async () => {
    const s = setup();
    const result = await s.run(
      { message: "Synthetic", locale: "en-US" },
      "192.0.2.1",
    );
    expect(result.countedInputTokens).toBe(30);
    expect(result.text).toBe("");
    expect(s.limiter.snapshot().reservedMicrousd).toBe(20000);
    expect(s.fetcher).toHaveBeenCalledOnce();
  });
  it("rate and concurrent budget rejection prevent the counting call too", async () => {
    const s = setup({ spending: 20000 });
    const results = await Promise.allSettled([
      s.run({ message: "Synthetic", locale: "en-US" }, "192.0.2.1"),
      s.run({ message: "Synthetic", locale: "it-IT" }, "192.0.2.2"),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(s.fetcher).toHaveBeenCalledOnce();
    const quota = setup();
    for (let i = 0; i < 3; i++)
      await quota.run({ message: "Synthetic", locale: "pt-BR" }, "192.0.2.1");
    await expect(
      quota.run({ message: "Synthetic", locale: "it-IT" }, "192.0.2.1"),
    ).rejects.toThrow("rate_limited");
    expect(quota.fetcher).toHaveBeenCalledTimes(3);
  });
  it("enforces a stricter context budget on the whole counted input", async () => {
    const s = setup({ contextLimit: 20 });
    await expect(
      s.run({ message: "Synthetic", locale: "en-US" }, "192.0.2.1"),
    ).rejects.toThrow("token_limit");
    expect(s.fetcher).toHaveBeenCalledOnce();
    expect(s.limiter.snapshot().reservedMicrousd).toBe(20000);
  });
  it("rejects oversized/invalid requests before admission and counting", async () => {
    const s = setup();
    await expect(
      s.run({ message: "x".repeat(801), locale: "en-US" }, "192.0.2.1"),
    ).rejects.toThrow("invalid_input");
    expect(s.fetcher).not.toHaveBeenCalled();
  });
});
