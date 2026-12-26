import { randomInt } from "node:crypto";
import { answerSchema, boundedBody } from "../../lib/ai/responses-wire";
export { answerSchema, boundedBody };
import { GEMINI_MODEL } from "../../lib/ai/gemini";
import { serializeGeminiRequest } from "../../lib/ai/gemini-request";
import type { LLMRequest } from "../../lib/ai/llm-provider";

export type Arm = "A" | "B" | "C";
function shuffled<T>(values: T[]) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

// Balance positions in three logical blocks. Defer C within each block until
// authorized, retaining the original independent labels across both sessions.
export function plan() {
  const arms = shuffled<Arm>(["A", "B", "C"]);
  const labels = shuffled(Array.from("ABCDEFGHI"));
  return shuffled([0, 1, 2]).flatMap((offset, block) =>
    arms.map((_, position) => ({
      arm: arms[(position + offset) % 3],
      block: block + 1,
      label: labels.pop()!,
    })),
  );
}

// The existing adapter retains its one-use proof and larger schema reserve.
// Pin both original bodies before projecting count and stream to the same wire format.
export function geminiPair(request: LLMRequest, arm: Exclude<Arm, "C">) {
  const original = serializeGeminiRequest(request, 1024, 16384);
  const target = JSON.parse(original);
  const config = target.generationConfig;
  const reserve = () =>
    Buffer.byteLength(
      JSON.stringify({
        responseMimeType: config.responseMimeType,
        responseJsonSchema: config.responseJsonSchema,
      }),
    );
  const schemaReserve = reserve();
  config.responseJsonSchema = answerSchema(request);
  if (reserve() > schemaReserve) throw Error("Schema reserve exceeded");
  config.thinkingConfig.thinkingLevel = arm === "A" ? "MINIMAL" : "MEDIUM";
  const count = (body: string) =>
    boundedBody({
      generateContentRequest: {
        model: "models/" + GEMINI_MODEL,
        ...JSON.parse(body),
      },
    });
  const generation = boundedBody(target);
  return {
    generation,
    count: count(generation),
    original,
    originalCount: count(original),
    schemaReserve,
  };
}

// Construct once per admission. Reject any unplanned endpoint, changed input,
// repeated count, missing count or replacement generation before network I/O.
export function geminiTransport(
  pair: ReturnType<typeof geminiPair>,
  send: typeof fetch,
): typeof fetch {
  let phase: "count" | "pending" | "generate" | "closed" = "count";
  return async (url, init) => {
    const base =
      "https://generativelanguage.googleapis.com/v1beta/models/" +
      GEMINI_MODEL +
      ":";
    const count = phase === "count";
    if (
      (!count && phase !== "generate") ||
      url !==
        base + (count ? "countTokens" : "streamGenerateContent?alt=sse") ||
      init?.method !== "POST" ||
      init.redirect !== "error" ||
      !init.signal ||
      init.body !== (count ? pair.originalCount : pair.original)
    )
      throw Error("Unexpected experimental operation");
    init.signal.throwIfAborted();
    phase = count ? "pending" : "closed";
    const response = await send(url, {
      ...init,
      body: count ? pair.count : pair.generation,
    });
    if (count && response.ok) phase = "generate";
    return response;
  };
}
