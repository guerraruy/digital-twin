import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createGeminiProvider,
  createServerLLMProvider,
  GEMINI_MODEL,
} from "../../lib/ai/gemini";
import {
  LLMError,
  type LLMEvent,
  type LLMRequest,
} from "../../lib/ai/llm-provider";

const key = "synthetic-test-key";
const request = {
  system: "Synthetic test only.",
  messages: [{ role: "user" as const, text: "Reply OK." }],
};
const usage = {
  promptTokenCount: 10,
  candidatesTokenCount: 2,
  thoughtsTokenCount: 3,
  totalTokenCount: 15,
};
const candidate = (text = "OK", finishReason: string | null = "STOP") => ({
  candidates: [
    {
      index: 0,
      content: { role: "model", parts: [{ text }] },
      ...(finishReason ? { finishReason } : {}),
    },
  ],
});
const final = () => ({
  ...candidate(),
  usageMetadata: usage,
  modelVersion: GEMINI_MODEL,
});
const frame = (chunk: unknown) => `data: ${JSON.stringify(chunk)}\n\n`;
function response(chunks: unknown[] = [final()], split = 0, crlf = false) {
  let text = chunks.map(frame).join("");
  if (crlf) text = text.replaceAll("\n", "\r\n");
  const encoded = new TextEncoder().encode(text);
  return new Response(
    new ReadableStream({
      start(controller) {
        for (let i = 0; i < encoded.length; i += split || encoded.length)
          controller.enqueue(encoded.slice(i, i + (split || encoded.length)));
        controller.close();
      },
    }),
    { headers: { "content-type": "text/event-stream; charset=utf-8" } },
  );
}
function setup(reply = response(), options = {}) {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(reply);
  return {
    fetcher,
    provider: createGeminiProvider({ apiKey: key, fetcher, ...options }),
  };
}
async function collect(
  provider: ReturnType<typeof createGeminiProvider>,
  input: LLMRequest = request,
  signal?: AbortSignal,
) {
  const result: LLMEvent[] = [];
  for await (const event of provider.stream(input, signal)) result.push(event);
  return result;
}
afterEach(() => vi.useRealTimers());

describe("Gemini LLM provider contract (offline)", () => {
  it("generates text and normalized final usage", async () => {
    const { provider } = setup();
    expect(await collect(provider)).toEqual([
      { type: "text", text: "OK" },
      {
        type: "done",
        model: GEMINI_MODEL,
        usage: {
          inputTokens: 10,
          outputTokens: 2,
          thinkingTokens: 3,
          totalTokens: 15,
        },
      },
    ]);
  });
  it("sends Flash-Lite, minimal thinking, token cap, headers and role mapping once", async () => {
    const { provider, fetcher } = setup(response(), { maxOutputTokens: 128 });
    const messages = [
      { role: "user" as const, text: "First" },
      { role: "assistant" as const, text: "Second" },
      ...request.messages,
    ];
    await collect(provider, { ...request, messages });
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:streamGenerateContent?alt=sse",
    );
    expect(url).not.toContain(key);
    expect(init).toMatchObject({
      method: "POST",
      redirect: "error",
      cache: "no-store",
      headers: { "x-goog-api-key": key, Accept: "text/event-stream" },
    });
    expect(JSON.parse(init!.body as string)).toEqual({
      systemInstruction: { parts: [{ text: request.system }] },
      contents: messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.text }],
      })),
      generationConfig: {
        maxOutputTokens: 128,
        thinkingConfig: { thinkingLevel: "MINIMAL", includeThoughts: false },
      },
    });
    const config = JSON.parse(init!.body as string).generationConfig;
    for (const name of [
      "candidateCount",
      "candidate_count",
      "temperature",
      "topP",
      "top_p",
      "topK",
      "top_k",
      "frequencyPenalty",
      "presencePenalty",
      "thinkingBudget",
    ])
      expect(config).not.toHaveProperty(name);
    expect(config.thinkingConfig).not.toHaveProperty("thinkingBudget");
  });
  it.each([false, true])(
    "parses byte-split UTF-8 and SSE line endings (CRLF=%s)",
    async (crlf) => {
      const { provider } = setup(
        response([{ ...candidate("Olá 世界"), usageMetadata: usage }], 1, crlf),
      );
      expect((await collect(provider))[0]).toEqual({
        type: "text",
        text: "Olá 世界",
      });
    },
  );
  it("assembles structured JSON across SSE frames, text parts and UTF-8 byte splits", async () => {
    const first = candidate('{"answer":"Olá 🧪', null);
    first.candidates[0].content.parts.push({ text: " " }, { text: "\\" });
    const { provider } = setup(
      response(
        [first, candidate('u00ea"}'), { usageMetadata: usage }],
        1,
        true,
      ),
    );
    const events = await collect(provider, {
      ...request,
      responseFormat: { kind: "answer-draft", evidenceIds: ["e1"] },
    });
    const text = events
      .flatMap((event) => (event.type === "text" ? [event.text] : []))
      .join("");
    expect(text).toBe('{"answer":"Olá 🧪 \\u00ea"}');
    expect(JSON.parse(text)).toEqual({ answer: "Olá 🧪 ê" });
    expect(events.at(-1)?.type).toBe("done");
  });
  it("reports cumulative usage once rather than summing chunks; suppresses thoughts", async () => {
    const { provider } = setup(
      response([
        {
          candidates: [
            {
              content: {
                parts: [{ text: "hidden", thought: true }, { text: "O" }],
              },
            },
          ],
          usageMetadata: {
            ...usage,
            candidatesTokenCount: 1,
            totalTokenCount: 14,
          },
        },
        { ...candidate("K"), usageMetadata: usage },
      ]),
    );
    expect(await collect(provider)).toEqual([
      { type: "text", text: "O" },
      { type: "text", text: "K" },
      {
        type: "done",
        model: GEMINI_MODEL,
        usage: {
          inputTokens: 10,
          outputTokens: 2,
          thinkingTokens: 3,
          totalTokens: 15,
        },
      },
    ]);
  });
  it("accepts a separate final usage frame", async () => {
    expect(
      (
        await collect(
          setup(response([candidate(), { usageMetadata: usage }])).provider,
        )
      ).at(-1)?.type,
    ).toBe("done");
  });
  it("rejects a disconnected stream without a successful finish marker", async () => {
    await expect(
      collect(
        setup(
          response([{ ...candidate("partial", null), usageMetadata: usage }]),
        ).provider,
      ),
    ).rejects.toThrow("malformed_response");
  });
  it("rejects an error frame after provisional output", async () => {
    await expect(
      collect(setup(response([final(), { error: { message: key } }])).provider),
    ).rejects.toThrow("malformed_response");
  });
  it("preserves prompt whitespace exactly", async () => {
    const { provider, fetcher } = setup();
    await collect(provider, {
      system: "  synthetic\n",
      messages: [{ role: "user", text: "\nOK?  " }],
    });
    const body = JSON.parse(fetcher.mock.calls[0][1]!.body as string);
    expect(body.systemInstruction.parts[0].text).toBe("  synthetic\n");
    expect(body.contents[0].parts[0].text).toBe("\nOK?  ");
  });
  it("does not write keys, prompts or provider errors to logs", async () => {
    const spies = [
      vi.spyOn(console, "log"),
      vi.spyOn(console, "error"),
      vi.spyOn(console, "warn"),
    ];
    try {
      const { provider } = setup(
        new Response(`private prompt ${key}`, { status: 500 }),
      );
      await expect(collect(provider)).rejects.toThrow("provider_failure");
      for (const spy of spies) expect(spy).not.toHaveBeenCalled();
    } finally {
      for (const spy of spies) spy.mockRestore();
    }
  });
  it("cancels a late response from a transport that ignored cancellation", async () => {
    const controller = new AbortController();
    const cancel = vi.fn();
    let resolve!: (response: Response) => void;
    const fetcher = vi.fn<typeof fetch>().mockImplementation(
      () =>
        new Promise((r) => {
          resolve = r;
        }),
    );
    const task = collect(
      createGeminiProvider({ apiKey: key, fetcher }),
      request,
      controller.signal,
    );
    const assertion = expect(task).rejects.toThrow("cancelled");
    await vi.waitFor(() => expect(fetcher).toHaveBeenCalledOnce());
    controller.abort();
    await assertion;
    resolve(new Response(new ReadableStream({ cancel })));
    await vi.waitFor(() => expect(cancel).toHaveBeenCalledOnce());
  });
  it.each([
    {},
    { apiKey: "" },
    { apiKey: "bad\nkey" },
    { model: "other-model" },
    { maxOutputTokens: 0 },
    { maxOutputTokens: 8193 },
    { timeoutMs: 0 },
    { timeoutMs: 60_001 },
    { maxInputBytes: 0 },
    { maxInputBytes: 32_769 },
  ])("rejects configuration without exposing values %j", (options) => {
    const input = Object.keys(options).length
      ? { apiKey: key, ...options }
      : {};
    expect(() => createGeminiProvider(input as { apiKey: string })).toThrow(
      "invalid_configuration",
    );
  });
  it.each([
    { ...request, system: " " },
    { ...request, messages: [] },
    { ...request, messages: Array(14).fill(request.messages[0]) },
    { ...request, extra: key },
    { ...request, messages: [{ role: "system", text: "Bad" }] },
    { ...request, messages: [{ role: "assistant", text: "Bad" }] },
    { ...request, system: "é".repeat(9000) },
  ])("rejects invalid/oversized input before transport %j", async (input) => {
    const { provider, fetcher } = setup();
    await expect(collect(provider, input as LLMRequest)).rejects.toThrow(
      "invalid_input",
    );
    expect(fetcher).not.toHaveBeenCalled();
  });
  it.each([
    [401, "authentication_failure"],
    [403, "authentication_failure"],
    [404, "model_unavailable"],
    [429, "rate_limited"],
    [400, "provider_failure"],
    [500, "provider_failure"],
    [503, "provider_failure"],
  ])("maps HTTP %s and never retries or leaks bodies", async (status, code) => {
    const { provider, fetcher } = setup(
      new Response(`private-prompt ${key}`, { status: status as number }),
    );
    const error = await collect(provider).catch((e) => e);
    expect(error).toBeInstanceOf(LLMError);
    expect(error.code).toBe(code);
    expect(JSON.stringify(error)).not.toContain(key);
    expect(error.cause).toBeUndefined();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("sanitizes network exceptions", async () => {
    const { provider, fetcher } = setup();
    fetcher.mockRejectedValue(new Error(`private-prompt ${key}`));
    await expect(collect(provider)).rejects.toThrow("provider_failure");
  });
  it.each(
    [
      [],
      [{}],
      [candidate()],
      [{ ...final(), candidates: [] }],
      [
        {
          ...final(),
          candidates: [
            { content: { parts: [{ text: " " }] }, finishReason: "STOP" },
          ],
        },
      ],
      [{ ...final(), modelVersion: "gemini-other" }],
      [{ ...final(), modelVersion: "gemini-3.8-flash" }],
      [{ ...final(), usageMetadata: { ...usage, totalTokenCount: 1 } }],
      [{ ...final(), usageMetadata: { ...usage, promptTokenCount: -1 } }],
      [
        {
          ...final(),
          candidates: [
            {
              content: { parts: [{ functionCall: { name: "unsafe" } }] },
              finishReason: "STOP",
            },
          ],
        },
      ],
      [final(), candidate()],
      [
        { ...candidate("O", null), usageMetadata: usage },
        {
          ...final(),
          usageMetadata: {
            promptTokenCount: 1,
            candidatesTokenCount: 1,
            totalTokenCount: 2,
          },
        },
      ],
    ].map((chunks) => ({ chunks })),
  )("rejects empty/malformed/incomplete responses %#", async ({ chunks }) => {
    await expect(collect(setup(response(chunks)).provider)).rejects.toThrow(
      "malformed_response",
    );
  });
  it.each(["SAFETY", "RECITATION", "OTHER"])(
    "rejects blocked finish %s",
    async (reason) => {
      await expect(
        collect(setup(response([candidate("", reason)])).provider),
      ).rejects.toThrow("blocked");
    },
  );
  it("rejects blocked prompt", async () => {
    await expect(
      collect(
        setup(response([{ promptFeedback: { blockReason: "SAFETY" } }]))
          .provider,
      ),
    ).rejects.toThrow("blocked");
  });
  it("preserves available usage on output truncation", async () => {
    const error = await collect(
      setup(
        response([
          { ...candidate("partial", "MAX_TOKENS"), usageMetadata: usage },
        ]),
      ).provider,
    ).catch((e) => e);
    expect(error.code).toBe("output_limit");
    expect(error.usage.totalTokens).toBe(15);
  });
  it("counts thinking against configured output limit", async () => {
    await expect(
      collect(setup(response(), { maxOutputTokens: 4 }).provider),
    ).rejects.toThrow("output_limit");
  });
  it("bounds output bytes independently of reported tokens", async () => {
    await expect(
      collect(
        setup(
          response([{ ...candidate("a".repeat(161)), usageMetadata: usage }]),
          { maxOutputTokens: 5 },
        ).provider,
      ),
    ).rejects.toThrow("output_limit");
  });
  it.each(["data: invalid\n\n", "data: {}", "data: " + "a".repeat(2_097_153)])(
    "rejects invalid framing/JSON/oversized streams %#",
    async (text) => {
      await expect(
        collect(
          setup(
            new Response(text, {
              headers: { "content-type": "text/event-stream" },
            }),
          ).provider,
        ),
      ).rejects.toBeInstanceOf(LLMError);
    },
  );
  it.each([
    new Response("{}"),
    new Response(null, { headers: { "content-type": "text/event-stream" } }),
  ])("rejects non-SSE/missing bodies %#", async (reply) => {
    await expect(collect(setup(reply).provider)).rejects.toThrow(
      "malformed_response",
    );
  });
  it("times out a transport that ignores AbortSignal", async () => {
    vi.useFakeTimers();
    const fetcher = vi
      .fn<typeof fetch>()
      .mockImplementation(() => new Promise(() => {}));
    const task = collect(
      createGeminiProvider({ apiKey: key, fetcher, timeoutMs: 10 }),
    );
    const assertion = expect(task).rejects.toThrow("timeout");
    await vi.advanceTimersByTimeAsync(11);
    await assertion;
    expect((fetcher.mock.calls[0][1]!.signal as AbortSignal).aborted).toBe(
      true,
    );
  });
  it("deadline covers a stalled stream body and cancels it", async () => {
    vi.useFakeTimers();
    const cancel = vi.fn();
    const reply = new Response(new ReadableStream({ cancel }), {
      headers: { "content-type": "text/event-stream" },
    });
    const task = collect(setup(reply, { timeoutMs: 10 }).provider);
    const assertion = expect(task).rejects.toThrow("timeout");
    await vi.advanceTimersByTimeAsync(11);
    await assertion;
    expect(cancel).toHaveBeenCalledOnce();
  });
  it("pre-cancellation makes no request", async () => {
    const controller = new AbortController();
    controller.abort(key);
    const { provider, fetcher } = setup();
    await expect(collect(provider, request, controller.signal)).rejects.toThrow(
      "cancelled",
    );
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("cancellation during transport hides caller abort reasons", async () => {
    const controller = new AbortController();
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async () => {
      controller.abort(key);
      return response();
    });
    await expect(
      collect(
        createGeminiProvider({ apiKey: key, fetcher }),
        request,
        controller.signal,
      ),
    ).rejects.toThrow("cancelled");
  });
  it("consumer return aborts and cancels the stream", async () => {
    const cancel = vi.fn();
    const reply = new Response(
      new ReadableStream({
        start(c) {
          c.enqueue(
            new TextEncoder().encode(frame(candidate("partial", null))),
          );
        },
        cancel,
      }),
      { headers: { "content-type": "text/event-stream" } },
    );
    const { provider, fetcher } = setup(reply);
    for await (const event of provider.stream(request)) {
      expect(event.type).toBe("text");
      break;
    }
    expect(cancel).toHaveBeenCalledOnce();
    expect((fetcher.mock.calls[0][1]!.signal as AbortSignal).aborted).toBe(
      true,
    );
  });
  it("creates a Gemini-only runtime without OpenAI/admin/retrieval secrets", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(response());
    const provider = createServerLLMProvider(
      { GEMINI_API_KEY: key, LLM_MAX_OUTPUT_TOKENS: "128" },
      fetcher,
    );
    expect(fetcher).not.toHaveBeenCalled();
    expect(provider.model).toBe(GEMINI_MODEL);
    await collect(provider);
  });
  it.each([
    { LLM_PROVIDER: "openai" },
    { LLM_CHAT_MODEL: "gemini-3.8-flash" },
    { LLM_CHAT_MODEL: "other" },
    { LLM_TIMEOUT_MS: "" },
    { LLM_MAX_INPUT_BYTES: "NaN" },
    { LLM_MAX_OUTPUT_TOKENS: "1.5" },
    { GEMINI_API_KEY: "" },
  ])("rejects unsupported runtime configuration %j", (env) => {
    expect(() =>
      createServerLLMProvider({ GEMINI_API_KEY: key, ...env }),
    ).toThrow("invalid_configuration");
  });
  it("keeps provider entry points server-only and secrets out of public configuration/logging", () => {
    for (const file of ["lib/ai/llm-provider.ts", "lib/ai/gemini.ts"]) {
      const text = readFileSync(file, "utf8");
      expect(text).toContain('import "server-only"');
      expect(text).not.toMatch(/console\.|NEXT_PUBLIC_|process\.env\./);
    }
    const provider = createGeminiProvider({ apiKey: key });
    expect(JSON.stringify(provider)).not.toContain(key);
  });
});
