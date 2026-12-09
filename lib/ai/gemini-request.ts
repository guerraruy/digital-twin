import "server-only";
import { LLMError, llmRequestSchema, type LLMRequest } from "./llm-provider";

function groundedDraftOutput(evidenceIds: readonly string[]) {
  const draft = {
    type: "object",
    required: ["answer", "evidenceIds"],
    additionalProperties: false,
  };
  return {
    responseMimeType: "application/json",
    responseJsonSchema: {
      anyOf: [
        {
          ...draft,
          properties: {
            answer: { type: "string" },
            evidenceIds: {
              type: "array",
              items: { type: "string", enum: evidenceIds },
              minItems: 1,
              maxItems: evidenceIds.length,
            },
          },
        },
        {
          ...draft,
          properties: {
            answer: { type: "string", enum: [""] },
            evidenceIds: {
              type: "array",
              items: { type: "string" },
              maxItems: 0,
            },
          },
        },
      ],
    },
  };
}

/** Use the same body for counting and generation. The server builds the
 * response schema from the evidence IDs supplied for this request. */
export function serializeGeminiRequest(
  request: LLMRequest,
  maxOutputTokens: number,
  maxInputBytes: number,
): string {
  const result = llmRequestSchema.safeParse(request);
  if (!result.success) throw new LLMError("invalid_input");
  const { system, messages, responseFormat } = result.data;
  if (
    messages.at(-1)?.role !== "user" ||
    Buffer.byteLength(system + messages.map((m) => m.text).join(""), "utf8") >
      maxInputBytes
  )
    throw new LLMError("invalid_input");
  return JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: messages.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.text }],
    })),
    generationConfig: {
      maxOutputTokens,
      thinkingConfig: { thinkingLevel: "MINIMAL", includeThoughts: false },
      ...(responseFormat
        ? groundedDraftOutput(responseFormat.evidenceIds)
        : {}),
    },
  });
}
