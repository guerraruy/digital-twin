import { describe, expect, it, vi } from "vitest";
import { createTerraProvider } from "../../lib/ai/terra";
import type { LLMRequest } from "../../lib/ai/llm-provider";
import { terraCost, terraSpending } from "../../lib/security/terra-spending";
import { mvpBoundaryConfig } from "../../lib/security/rate-limit";
import { terraPricing } from "../../lib/security/pricing-policy";
import { configuredProvider, terraModel } from "../../lib/ai/chat-profile";
import { responsesBytes, responsesPair } from "../../lib/ai/responses-wire";

const request = (): LLMRequest => ({
  system: "Synthetic instruction",
  messages: [{ role: "user", text: "Synthetic prompt" }],
  responseFormat: { kind: "answer-draft", evidenceIds: ["e1", "e2"] },
});
const usage = {
  input_tokens: 1000,
  input_tokens_details: { cached_tokens: 100, cache_write_tokens: 200 },
  output_tokens: 150,
  output_tokens_details: { reasoning_tokens: 120 },
  total_tokens: 1150,
};
const count = () =>
  Response.json({ object: "response.input_tokens", input_tokens: 1000 });
const stream = (patch: Record<string, unknown> = {}) => {
  const response = {
    model: terraModel,
    service_tier: "default",
    status: "completed",
    usage,
    output: [
      {
        type: "message",
        role: "assistant",
        status: "completed",
        content: [
          { type: "output_text", text: '{"answer":"","evidenceIds":[]}' },
        ],
      },
    ],
    ...patch,
  };
  return new Response(
    'data: {"type":"response.output_text.delta","delta":"provisional"}\n\ndata: ' +
      JSON.stringify({ type: "response." + response.status, response }) +
      "\n\n",
    { headers: { "Content-Type": "text/event-stream" } },
  );
};
const adapter = (fetcher: typeof fetch) =>
  createTerraProvider({
    apiKey: "synthetic",
    maxInputBytes: 16384,
    maxOutputTokens: 1024,
    fetcher,
  });
describe("Terra transport", () => {
  it("binds the proof once to the exact admitted payload and emits only terminal text", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(count())
      .mockResolvedValueOnce(stream());
    const provider = adapter(fetcher),
      r = request(),
      s = new AbortController().signal;
    const events = [];
    expect(await provider.countInput(r, s)).toBe(1000);
    for await (const ev of provider.stream(r, s)) events.push(ev);
    expect(events).toEqual([
      { type: "text", text: '{"answer":"","evidenceIds":[]}' },
      {
        type: "done",
        model: terraModel,
        usage: {
          inputTokens: 1000,
          outputTokens: 30,
          thinkingTokens: 120,
          totalTokens: 1150,
          cache: { read: 100, write: 200 },
        },
      },
    ]);
    await expect(
      provider.stream(r, s)[Symbol.asyncIterator]().next(),
    ).rejects.toThrow("invalid_input");
    expect(fetcher.mock.calls.map(([url]) => url)).toEqual([
      "https://api.openai.com/v1/responses/input_tokens",
      "https://api.openai.com/v1/responses",
    ]);
    const [c, g] = fetcher.mock.calls.map(([, init]) =>
      JSON.parse(String(init?.body)),
    );
    expect(c).toMatchObject({
      model: terraModel,
      reasoning: { effort: "medium" },
      tools: [],
      tool_choice: "none",
      parallel_tool_calls: false,
      truncation: "disabled",
    });
    expect(g).toEqual({
      ...c,
      store: false,
      background: false,
      stream: true,
      service_tier: "default",
      max_output_tokens: 1024,
    });
    expect(responsesBytes(terraModel, r, 1024)).toBe(
      Buffer.byteLength(JSON.stringify(g)),
    );
  });
  it.each(["body", "signal", "clone"])(
    "rejects changed %s without generation",
    async (change) => {
      const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(count());
      const provider = adapter(fetcher),
        r = request(),
        s = new AbortController().signal;
      await provider.countInput(r, s);
      if (change === "body") r.messages[0].text += "!";
      await expect(
        provider
          .stream(
            change === "clone" ? structuredClone(r) : r,
            change === "signal" ? new AbortController().signal : s,
          )
          [Symbol.asyncIterator]()
          .next(),
      ).rejects.toThrow();
      expect(fetcher).toHaveBeenCalledOnce();
    },
  );
  it.each([
    { model: "different" },
    { service_tier: "priority" },
    { usage: null },
    { usage: { ...usage, input_tokens_details: { cached_tokens: 0 } } },
    { usage: { ...usage, total_tokens: 1151 } },
    { usage: { ...usage, input_tokens: 1001, total_tokens: 1151 } },
    { usage: { ...usage, output_tokens: 1025, total_tokens: 2025 } },
    {
      usage: {
        ...usage,
        input_tokens_details: {
          cached_tokens: 0,
          cache_write_tokens: 3,
          cache_write_tokens_details: { ttl_30m_tokens: 0, ttl_12h_tokens: 3 },
        },
      },
    },
    {
      status: "incomplete",
      incomplete_details: { reason: "max_output_tokens" },
    },
    {
      output: [
        {
          type: "message",
          role: "assistant",
          status: "completed",
          content: [{ type: "refusal" }],
        },
      ],
    },
  ])(
    "blocks invalid or incomplete terminal data before emitting any text",
    async (patch) => {
      const fetcher = vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(count())
        .mockResolvedValueOnce(stream(patch));
      const provider = adapter(fetcher),
        r = request(),
        s = new AbortController().signal;
      await provider.countInput(r, s);
      await expect(
        provider.stream(r, s)[Symbol.asyncIterator]().next(),
      ).rejects.toThrow();
      expect(fetcher).toHaveBeenCalledTimes(2);
    },
  );
  it("cancels a pending count body and grants no proof", async () => {
    const cancel = vi.fn(),
      controller = new AbortController(),
      s = controller.signal;
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(new ReadableStream({ cancel }), {
        headers: { "Content-Type": "application/json" },
      }),
    );
    const p = adapter(fetcher),
      r = request();
    const pending = p.countInput(r, s);
    await Promise.resolve();
    await Promise.resolve();
    controller.abort();
    await expect(pending).rejects.toThrow();
    expect(cancel).toHaveBeenCalledOnce();
    expect(fetcher).toHaveBeenCalledOnce();
  });
  it("rejects oversize input, bad IDs and missing keys before transport", async () => {
    const f = vi.fn(),
      r = request();
    expect(() =>
      createTerraProvider({
        apiKey: "",
        maxInputBytes: 16384,
        maxOutputTokens: 1024,
        fetcher: f,
      }),
    ).toThrow();
    r.system = "x".repeat(12288);
    await expect(
      adapter(f).countInput(r, new AbortController().signal),
    ).rejects.toThrow();
    expect(() =>
      responsesPair(terraModel, {
        ...request(),
        responseFormat: { kind: "answer-draft", evidenceIds: ["e2"] },
      }),
    ).toThrow();
    expect(f).not.toHaveBeenCalled();
  });
});
describe("Terra staged cost controls", () => {
  const config = mvpBoundaryConfig({
    maxInputTokens: 4096,
    maxContextTokens: 4096,
  });
  const guard = terraSpending(config);
  it("preserves the default and requires exact explicit Standard configuration", () => {
    expect(configuredProvider({})).toBe("gemini");
    expect(() => configuredProvider({ LLM_PROVIDER: "openai" })).toThrow();
    expect(() =>
      configuredProvider({
        LLM_PROVIDER: "openai",
        LLM_CHAT_MODEL: terraModel,
        LLM_SERVICE_TIER: "priority",
      }),
    ).toThrow();
    expect(
      configuredProvider({
        LLM_PROVIDER: "openai",
        LLM_CHAT_MODEL: terraModel,
        LLM_SERVICE_TIER: "default",
      }),
    ).toBe("openai");
  });
  it("uses the full Voyage hold at admission then checks count and generation affordability", () => {
    expect(guard.admission().costMicrousd).toBe(14400);
    expect(() => guard.beforeCount(120000, [], request())).toThrow(
      "spending_limit",
    );
    expect(guard.beforeCount(12, [], request())).toBe(12288);
    expect(guard.beforeGeneration(12, [4096]).costMicrousd).toBe(15362);
    expect(() => guard.beforeGeneration(1, [4097, 4096])).toThrow(
      "spending_limit",
    );
    expect(() => guard.beforeCount(12, [12000], request())).toThrow(
      "spending_limit",
    );
    expect(guard.beforeGeneration(12, [4097, 1000]).costMicrousd).toBeLessThan(
      20000,
    );
  });
  it("stops exactly over the admission limit and rejects missing usage", () => {
    expect(guard.beforeGeneration(38666, [4096]).costMicrousd).toBe(20000);
    expect(() => guard.beforeGeneration(38667, [4096])).toThrow(
      "spending_limit",
    );
    const usage = {
      inputTokens: 1000,
      outputTokens: 30,
      thinkingTokens: 120,
      totalTokens: 1150,
    };
    expect(() => terraCost(8, [1000], usage)).toThrow();
    expect(
      terraCost(8, [1000], { ...usage, cache: { read: 100, write: 200 } }),
    ).toEqual({ costMicrousd: 2956, pricingVersion: terraPricing.version });
  });
});
