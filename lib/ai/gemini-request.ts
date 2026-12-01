import "server-only";
import { z } from "zod";
import { chatResponseSchema } from "../rag/answer-schema";
import { LLMError, llmRequestSchema, type LLMRequest } from "./llm-provider";

const responseJsonSchema = z.toJSONSchema(chatResponseSchema, {
  override({ jsonSchema }) {
    // Send only structural constraints supported by Gemini. The full Zod
    // schema and evidence checks still validate the assembled response.
    for (const key of Object.keys(jsonSchema)) {
      if (
        ![
          "type",
          "properties",
          "required",
          "additionalProperties",
          "items",
          "maxItems",
        ].includes(key)
      )
        delete jsonSchema[key];
    }
  },
});
delete responseJsonSchema.$schema;
const structuredOutput = {
  responseMimeType: "application/json",
  responseJsonSchema,
};

// countTokens can omit the schema. Reserve one token per serialized UTF-8 byte
// of the structured-output configuration, including its keys and delimiters.
export const GEMINI_CHAT_SCHEMA_TOKEN_RESERVE = Buffer.byteLength(
  JSON.stringify(structuredOutput),
  "utf8",
);

/** Serialize once in the same shape for counting and generation. Only a fixed
 * server-owned response schema can enter generationConfig. */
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
      ...(responseFormat === "chat-response" ? structuredOutput : {}),
    },
  });
}
