import {
  countResult,
  readResponsesStream,
  responsesPair,
  responsesUsage,
} from "../../lib/ai/responses-wire";
import type { LLMRequest } from "../../lib/ai/llm-provider";

const rates = {
  "gpt-6-luna": { input: 100, read: 10, write: 125, output: 500 },
  "gpt-6.1-terra": { input: 1000, read: 50, write: 1250, output: 5000 },
} as const;
type Model = keyof typeof rates;

export const responsesCount = countResult.extend({
  input_tokens: countResult.shape.input_tokens.max(4096),
});
function pairFor(model: Model, request: LLMRequest) {
  return responsesPair(model, request);
}

function priced<T extends ReturnType<typeof responsesUsage>>(
  model: Model,
  metrics: T,
  regional: boolean,
) {
  const { usage, cachedInput, writtenInput, billedOutput } = metrics;
  const ordinary = usage.inputTokens - cachedInput - writtenInput;
  const rate = rates[model];
  const nanoUSD =
    ordinary * rate.input +
    cachedInput * rate.read +
    writtenInput * rate.write +
    billedOutput * rate.output;
  return { ...metrics, costTenthsNanoUSD: nanoUSD * (regional ? 11 : 10) };
}
function usageFor(model: Model, raw: unknown, regional: boolean) {
  return priced(model, responsesUsage(raw), regional);
}
async function readStream(
  model: Model,
  response: Response,
  signal: AbortSignal,
  regional: boolean,
) {
  return priced(
    model,
    await readResponsesStream(model, response, signal),
    regional,
  );
}

// No default transport or account. Invoke inside a single admitted slot.
// Count supports only input-bearing fields (no store or background flag).
async function attempt(
  model: Model,
  request: LLMRequest,
  deadline: AbortSignal,
  regional: boolean,
  post: (
    path: "/v1/responses/input_tokens" | "/v1/responses",
    body: string,
    signal: AbortSignal,
  ) => Promise<Response>,
) {
  const pair = pairFor(model, request);
  const controller = new AbortController();
  const signal = AbortSignal.any([
    deadline,
    controller.signal,
    AbortSignal.timeout(20000),
  ]);
  try {
    signal.throwIfAborted();
    const counted = await post(
      "/v1/responses/input_tokens",
      pair.count,
      signal,
    );
    if (
      !counted.ok ||
      counted.headers.get("content-type")?.split(";")[0].trim() !==
        "application/json"
    )
      throw Error("Invalid Responses count response");
    const { input_tokens: official } = responsesCount.parse(
      await counted.json(),
    );
    signal.throwIfAborted();
    const result = await readStream(
      model,
      await post("/v1/responses", pair.generation, signal),
      signal,
      regional,
    );
    if (result.usage.inputTokens > official)
      throw Error("Responses input exceeded official count");
    return { official, ...result };
  } finally {
    controller.abort();
  }
}

// No runtime model parameter. Only the two offline experiment profiles
// can be used, with the terminal model identity bound to the counted one.
function profile(model: Model) {
  return {
    pair: pairFor.bind(null, model),
    usage: usageFor.bind(null, model),
    readStream: readStream.bind(null, model),
    attempt: attempt.bind(null, model),
  };
}
export const luna = profile("gpt-6-luna");
export const terra = profile("gpt-6.1-terra");
