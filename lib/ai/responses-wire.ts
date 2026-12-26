import "server-only";
import { z } from "zod";
import { answerContextBudget } from "../rag/answer-policy";
import { llmRequestSchema, type LLMRequest } from "./llm-provider";

export function answerSchema(request: LLMRequest) {
  const ids = llmRequestSchema.parse(request).responseFormat?.evidenceIds;
  if (
    !ids ||
    ids.length > answerContextBudget.maxChunks ||
    ids.some((id, i) => id !== "e" + (i + 1))
  )
    throw Error("Invalid evidence IDs");
  // Empty arrays allow abstention. The existing validator enforces the
  // relationship between answer text, IDs and the cited employment records.
  return {
    type: "object",
    required: ["answer", "evidenceIds"],
    additionalProperties: false,
    properties: {
      answer: { type: "string" },
      evidenceIds: {
        type: "array",
        items: { type: "string", enum: ids },
        minItems: 0,
        maxItems: ids.length,
      },
    },
  };
}

export function boundedBody(payload: unknown) {
  const body = JSON.stringify(payload);
  if (Buffer.byteLength(body) > answerContextBudget.maxSerializedRequestBytes)
    throw Error("Request too large");
  return body;
}

// Pure request construction only. No credentials, host, client or live switch.
function payloads(model: string, request: LLMRequest, output: number) {
  const count = {
    model,
    instructions: request.system,
    input: request.messages.map(({ role, text }) => ({ role, content: text })),
    reasoning: { effort: "medium" },
    text: {
      format: {
        type: "json_schema",
        name: "answer",
        strict: true,
        schema: answerSchema(request),
      },
    },
    tools: [],
    tool_choice: "none",
    parallel_tool_calls: false,
    truncation: "disabled",
  };
  return {
    count,
    generation: {
      ...count,
      store: false,
      background: false,
      stream: true,
      service_tier: "default",
      max_output_tokens: output,
    },
  };
}

export function responsesBytes(
  model: string,
  request: LLMRequest,
  output: number,
) {
  return Buffer.byteLength(
    JSON.stringify(payloads(model, request, output).generation),
  );
}

export function responsesPair(
  model: string,
  request: LLMRequest,
  output = 1024,
) {
  const pair = payloads(model, request, output);
  return {
    count: boundedBody(pair.count),
    generation: boundedBody(pair.generation),
  };
}

export const countResult = z.strictObject({
  object: z.literal("response.input_tokens"),
  input_tokens: z.number().int().min(1),
});

const tokens = z.number().int().nonnegative();
const usageSchema = z.object({
  input_tokens: tokens.min(1).max(4096),
  input_tokens_details: z.object({
    cached_tokens: tokens,
    cache_write_tokens: tokens,
    cache_write_tokens_details: z
      .object({ ttl_30m_tokens: tokens, ttl_12h_tokens: tokens })
      .optional(),
  }),
  output_tokens: tokens.max(1024),
  output_tokens_details: z.object({ reasoning_tokens: tokens }),
  total_tokens: tokens,
});

export function responsesUsage(raw: unknown) {
  const u = usageSchema.parse(raw);
  const {
    cached_tokens: read,
    cache_write_tokens: write,
    cache_write_tokens_details: ttl,
  } = u.input_tokens_details;
  const ordinary = u.input_tokens - read - write;
  const thinkingTokens = u.output_tokens_details.reasoning_tokens;
  if (
    ordinary < 0 ||
    thinkingTokens > u.output_tokens ||
    u.total_tokens !== u.input_tokens + u.output_tokens ||
    (ttl && (ttl.ttl_12h_tokens !== 0 || ttl.ttl_30m_tokens !== write))
  )
    throw Error("Inconsistent or unplanned Responses usage");
  return {
    usage: {
      inputTokens: u.input_tokens,
      outputTokens: u.output_tokens - thinkingTokens,
      thinkingTokens,
      totalTokens: u.total_tokens,
    },
    billedOutput: u.output_tokens,
    cachedInput: read,
    writtenInput: write,
  };
}
const terminal = z.object({
  model: z.string(),
  service_tier: z.literal("default"),
  status: z.enum(["completed", "incomplete"]),
  error: z.nullish(z.never()),
  usage: usageSchema,
  incomplete_details: z
    .object({ reason: z.enum(["max_output_tokens", "content_filter"]) })
    .nullish(),
  output: z.array(
    z.object({ type: z.enum(["message", "reasoning"]) }).passthrough(),
  ),
});
const message = z.object({
  type: z.literal("message"),
  role: z.literal("assistant"),
  status: z.literal("completed"),
  content: z.tuple([
    z.discriminatedUnion("type", [
      z.object({
        type: z.literal("output_text"),
        text: z.string().min(1).max(32768),
      }),
      z.object({ type: z.literal("refusal") }),
    ]),
  ]),
});

// Ignore deltas and reasoning. Only a terminal response may supply a draft
// for the unchanged application validator. Nothing here publishes a draft.
function finish(model: string, raw: unknown, type: string) {
  const r = terminal.parse(raw);
  if (r.model !== model || type !== "response." + r.status)
    throw Error("Mismatched terminal event");
  const metrics = responsesUsage(r.usage);
  if (r.status === "incomplete") {
    if (!r.incomplete_details) throw Error("Missing incomplete reason");
    return {
      ...metrics,
      status: "incomplete" as const,
      reason: r.incomplete_details.reason,
    };
  }
  const messages = r.output.filter((o) => o.type === "message");
  if (
    r.incomplete_details ||
    messages.length !== 1 ||
    !metrics.usage.outputTokens
  )
    throw Error("Unexpected completed output");
  const part = message.parse(messages[0]).content[0];
  return part.type === "refusal"
    ? { ...metrics, status: "refusal" as const }
    : { ...metrics, status: "draft" as const, text: part.text };
}

// Caller supplies the same admitted deadline signal to fetch and to this
// decoder. Foreground only, no polling, resume or cancellation endpoint.
export async function readResponsesStream(
  model: string,
  response: Response,
  signal: AbortSignal,
) {
  if (
    !response.ok ||
    response.headers.get("content-type")?.split(";")[0].trim() !==
      "text/event-stream" ||
    !response.body
  ) {
    await response.body?.cancel();
    throw Error("Invalid Responses transport");
  }
  const reader = response.body.getReader();
  const cancel = () => {
    void reader.cancel().catch(() => {});
  };
  signal.addEventListener("abort", cancel, { once: true });
  try {
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let pending = "",
      bytes = 0;
    let result: ReturnType<typeof finish> | undefined;
    for (;;) {
      signal.throwIfAborted();
      const { done, value } = await reader.read();
      signal.throwIfAborted();
      bytes += value?.byteLength ?? 0;
      if (bytes > 524288) throw Error("Oversized event stream");
      pending += decoder.decode(value, { stream: !done });
      const frames = pending.split(/\r?\n\r?\n/);
      pending = frames.pop()!;
      for (const frame of frames) {
        const data = frame
          .split(/\r?\n/)
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5).trimStart())
          .join("\n");
        if (!data || data === "[DONE]") continue;
        const event = JSON.parse(data);
        if (
          result ||
          typeof event.type !== "string" ||
          !event.type.startsWith("response.") ||
          event.type === "response.failed" ||
          event.type === "response.error"
        )
          throw Error("Unexpected Responses event");
        if (
          event.type === "response.completed" ||
          event.type === "response.incomplete"
        )
          result = finish(model, event.response, event.type);
      }
      if (done) break;
    }
    if (!result || pending.trim()) throw Error("Interrupted Responses stream");
    return result;
  } finally {
    signal.removeEventListener("abort", cancel);
    cancel();
  }
}
