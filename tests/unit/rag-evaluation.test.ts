import { describe, expect, it, vi } from "vitest";
import { createGeminiProvider } from "../../lib/ai/gemini";
import type { LLMRequest } from "../../lib/ai/llm-provider";
import {
  answerSchema,
  geminiPair,
  geminiTransport,
  plan,
} from "../../scripts/rag-evaluation/experiment";

const request: LLMRequest = {
  system: "Synthetic instruction",
  messages: [{ role: "user", text: "Synthetic question" }],
  responseFormat: { kind: "answer-draft", evidenceIds: ["e1", "e2"] },
};
const abort = new AbortController();
describe("private generator comparison", () => {
  it("balances three blocks and assigns independent unique labels", () => {
    const jobs = plan();
    expect(new Set(jobs.map((j) => j.label)).size).toBe(9);
    for (let i = 0; i < 3; i++) {
      expect(
        jobs
          .filter((j) => j.block === i + 1)
          .map((j) => j.arm)
          .sort(),
      ).toEqual(["A", "B", "C"]);
      expect(
        jobs
          .filter((_, idx) => idx % 3 === i)
          .map((j) => j.arm)
          .sort(),
      ).toEqual(["A", "B", "C"]);
    }
  });
  it.each(["A", "B"] as const)(
    "counts the exact projected Gemini body once for %s",
    async (arm) => {
      const pair = geminiPair(request, arm);
      const bodies: string[] = [];
      const transport = geminiTransport(pair, async (_, init) => {
        bodies.push(String(init?.body));
        if (bodies.length === 1) return Response.json({ totalTokens: 100 });
        const chunk = {
          candidates: [
            {
              finishReason: "STOP",
              content: { parts: [{ text: '{"answer":"","evidenceIds":[]}' }] },
            },
          ],
          usageMetadata: {
            promptTokenCount: 110,
            candidatesTokenCount: 7,
            thoughtsTokenCount: 14,
            totalTokenCount: 131,
          },
        };
        return new Response("data: " + JSON.stringify(chunk) + "\n\n", {
          headers: { "Content-Type": "text/event-stream" },
        });
      });
      const p = createGeminiProvider({
        apiKey: "synthetic",
        fetcher: transport,
        requireCountedInput: true,
      });
      expect(await p.countInput(request)).toBe(100 + pair.schemaReserve);
      const events = [];
      for await (const event of p.stream(request, abort.signal))
        events.push(event);
      expect(events.at(-1)).toMatchObject({
        type: "done",
        usage: { thinkingTokens: 14, totalTokens: 131 },
      });
      expect(bodies).toEqual([pair.count, pair.generation]);
      const wire = JSON.parse(pair.generation);
      expect(JSON.parse(pair.count).generateContentRequest).toEqual({
        ...wire,
        model: "models/gemini-3.5-flash-lite",
      });
      expect(wire.generationConfig).toMatchObject({
        thinkingConfig: {
          thinkingLevel: arm === "A" ? "MINIMAL" : "MEDIUM",
          includeThoughts: false,
        },
        responseJsonSchema: answerSchema(request),
        maxOutputTokens: 1024,
      });
      expect(
        JSON.parse(pair.original).generationConfig.responseJsonSchema.anyOf,
      ).toHaveLength(2);
      await expect(p.countInput(request)).rejects.toThrow();
      expect(bodies).toHaveLength(2);
    },
  );
  it("refuses body drift before sending", async () => {
    const send = vi.fn();
    const transport = geminiTransport(geminiPair(request, "A"), send);
    await expect(
      transport(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:countTokens",
        { method: "POST", redirect: "error", signal: abort.signal, body: "{}" },
      ),
    ).rejects.toThrow();
    expect(send).not.toHaveBeenCalled();
  });
});

import {
  lunaAttempt,
  lunaPair,
  lunaUsage,
  readLunaStream,
} from "../../scripts/rag-evaluation/luna";

const usage = {
  input_tokens: 1000,
  input_tokens_details: { cached_tokens: 100, cache_write_tokens: 200 },
  output_tokens: 150,
  output_tokens_details: { reasoning_tokens: 120 },
  total_tokens: 1150,
};
function stream(status = "completed", extra: Record<string, unknown> = {}) {
  const response = {
    model: "gpt-6-luna",
    service_tier: "default",
    status,
    usage,
    output: [
      { type: "reasoning" },
      {
        type: "message",
        role: "assistant",
        status: "completed",
        content: [
          { type: "output_text", text: '{"answer":"","evidenceIds":[]}' },
        ],
      },
    ],
    ...extra,
  };
  return new Response(
    'data: {"type":"response.output_text.delta","delta":"provisional"}\n\nevent: response.' +
      status +
      "\r\ndata: " +
      JSON.stringify({ type: "response." + status, response }) +
      "\r\n\r\n",
    { headers: { "Content-Type": "text/event-stream" } },
  );
}

describe("offline Luna preparation", () => {
  it("binds counting and streaming to identical inputs and the same schema as Gemini", async () => {
    const pair = lunaPair(request);
    const c = JSON.parse(pair.count);
    expect(JSON.parse(pair.generation)).toEqual({
      ...c,
      store: false,
      stream: true,
      background: false,
      service_tier: "default",
      max_output_tokens: 1024,
    });
    expect(c).toMatchObject({
      model: "gpt-6-luna",
      tools: [],
      tool_choice: "none",
      truncation: "disabled",
      reasoning: { effort: "medium" },
      instructions: request.system,
      input: [{ role: "user", content: request.messages[0].text }],
    });
    expect(c.text.format.schema).toEqual(
      JSON.parse(geminiPair(request, "A").generation).generationConfig
        .responseJsonSchema,
    );
    const calls: string[] = [];
    const result = await lunaAttempt(
      request,
      abort.signal,
      false,
      async (path, body) => {
        calls.push(path);
        expect(body).toBe(calls.length === 1 ? pair.count : pair.generation);
        return calls.length === 1
          ? Response.json({
              object: "response.input_tokens",
              input_tokens: 1000,
            })
          : stream();
      },
    );
    expect(calls).toEqual(["/v1/responses/input_tokens", "/v1/responses"]);
    expect(result).toMatchObject({
      status: "draft",
      text: '{"answer":"","evidenceIds":[]}',
      usage: { outputTokens: 30, thinkingTokens: 120, totalTokens: 1150 },
      billedOutput: 150,
      costTenthsNanoUSD: 1710000,
    });
    expect(lunaUsage(usage, true).costTenthsNanoUSD).toBe(1881000);
  });
  it("keeps reasoning exhaustion as an outcome and discards partial text", async () => {
    const result = await readLunaStream(
      stream("incomplete", {
        incomplete_details: { reason: "max_output_tokens" },
        output: [],
        usage: {
          ...usage,
          output_tokens: 1024,
          output_tokens_details: { reasoning_tokens: 1024 },
          total_tokens: 2024,
        },
      }),
      abort.signal,
      false,
    );
    expect(result).toMatchObject({
      status: "incomplete",
      billedOutput: 1024,
      usage: { outputTokens: 0, thinkingTokens: 1024 },
    });
    expect(result).not.toHaveProperty("text");
  });
  it("rejects count overflow without generating", async () => {
    const post = vi.fn(async () =>
      Response.json({ object: "response.input_tokens", input_tokens: 4097 }),
    );
    await expect(
      lunaAttempt(request, abort.signal, false, post),
    ).rejects.toThrow();
    expect(post).toHaveBeenCalledOnce();
  });
  it.each([
    { total_tokens: 1200 },
    { output_tokens_details: { reasoning_tokens: 151 } },
    { input_tokens_details: { cached_tokens: 900, cache_write_tokens: 200 } },
    { output_tokens: 1025, total_tokens: 2025 },
    {
      input_tokens_details: {
        cached_tokens: 0,
        cache_write_tokens: 2,
        cache_write_tokens_details: { ttl_30m_tokens: 1, ttl_12h_tokens: 1 },
      },
    },
  ])("rejects inconsistent, excessive or unplanned usage", (patch) => {
    expect(() => lunaUsage({ ...usage, ...patch }, false)).toThrow();
  });
  it("rejects interrupted or failed streams and unexpected tiers", async () => {
    for (const r of [
      new Response('data: {"type":"response.created"}\n\n', {
        headers: { "Content-Type": "text/event-stream" },
      }),
      stream("failed"),
      stream("completed", { service_tier: "priority" }),
    ])
      await expect(readLunaStream(r, abort.signal, false)).rejects.toThrow();
  });
  it("cancels a pending reader on deadline", async () => {
    const controller = new AbortController(),
      cancel = vi.fn();
    const pending = readLunaStream(
      new Response(new ReadableStream({ cancel }), {
        headers: { "Content-Type": "text/event-stream" },
      }),
      controller.signal,
      false,
    );
    controller.abort();
    await expect(pending).rejects.toThrow();
    expect(cancel).toHaveBeenCalledOnce();
  });
});

import { terra } from "../../scripts/rag-evaluation/responses";

describe("isolated Terra profile", () => {
  it.each([1, 2, 3, 4])(
    "counts and decodes once with %i local IDs",
    async (size) => {
      const ids = Array.from({ length: size }, (_, i) => "e" + (i + 1));
      const input = {
        ...request,
        responseFormat: { kind: "answer-draft" as const, evidenceIds: ids },
      };
      const pair = terra.pair(input);
      const count = JSON.parse(pair.count);
      expect(count).toEqual({
        ...JSON.parse(lunaPair(input).count),
        model: "gpt-6.1-terra",
      });
      expect(
        count.text.format.schema.properties.evidenceIds.items.enum,
      ).toEqual(ids);
      expect(JSON.parse(pair.generation)).toEqual({
        ...count,
        stream: true,
        store: false,
        background: false,
        service_tier: "default",
        max_output_tokens: 1024,
      });
      const post = vi.fn(async (path: string, body: string) => {
        if (path === "/v1/responses/input_tokens") {
          expect(body).toBe(pair.count);
          return Response.json({
            object: "response.input_tokens",
            input_tokens: 1000,
          });
        }
        expect(path).toBe("/v1/responses");
        expect(body).toBe(pair.generation);
        return stream("completed", { model: "gpt-6.1-terra" });
      });
      const output = await terra.attempt(input, abort.signal, false, post);
      expect(post).toHaveBeenCalledTimes(2);
      expect(output).toMatchObject({
        status: "draft",
        official: 1000,
        billedOutput: 150,
        usage: { thinkingTokens: 120, outputTokens: 30 },
        costTenthsNanoUSD: 17050000,
      });
    },
  );
  it("rejects terminal model substitution and invalid ID sets", async () => {
    await expect(
      terra.readStream(stream(), abort.signal, false),
    ).rejects.toThrow();
    for (const evidenceIds of [
      [],
      ["e2"],
      ["e1", "e1"],
      ["e1", "e2", "e3", "e4", "e5"],
    ])
      expect(() =>
        terra.pair({
          ...request,
          responseFormat: { kind: "answer-draft", evidenceIds },
        }),
      ).toThrow();
  });
});
