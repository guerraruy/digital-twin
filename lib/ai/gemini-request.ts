import "server-only";
import { LLMError, llmRequestSchema, type LLMRequest } from "./llm-provider";

/** The only input serializer for counting AND generation. No schemas/tools/cache,
 * files, labels, extra instructions or unknown fields can enter this wire shape.
 * Generation controls are not input text; output/thinking is reserved separately. */
export function serializeGeminiRequest(
  request: LLMRequest,
  maxOutputTokens: number,
  maxInputBytes: number,
): string {
  const result = llmRequestSchema.safeParse(request);
  if (!result.success) throw new LLMError("invalid_input");
  const { system, messages } = result.data;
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
      // Gemini 3.8 rejects candidateCount; the API defaults to one candidate.
      maxOutputTokens,
      thinkingConfig: { thinkingLevel: "LOW", includeThoughts: false },
    },
  });
}
