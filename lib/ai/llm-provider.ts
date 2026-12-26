import "server-only";
import { z } from "zod";
import { answerEvidenceIdSchema } from "../rag/answer-draft";

export const llmRequestSchema = z.strictObject({
  responseFormat: z
    .strictObject({
      kind: z.literal("answer-draft"),
      evidenceIds: z.array(answerEvidenceIdSchema).min(1).max(8),
    })
    .optional(),
  system: z
    .string()
    .min(1)
    .max(32_768)
    .refine((text) => !!text.trim()),
  messages: z
    .array(
      z.strictObject({
        role: z.enum(["user", "assistant"]),
        text: z
          .string()
          .min(1)
          .max(32_768)
          .refine((text) => !!text.trim()),
      }),
    )
    .min(1)
    .max(13),
});
export type LLMRequest = z.infer<typeof llmRequestSchema>;
export type LLMUsage = {
  inputTokens: number;
  outputTokens: number;
  thinkingTokens: number;
  totalTokens: number;
  cache?: { read: number; write: number };
};
export type LLMEvent =
  | { type: "text"; text: string }
  | { type: "done"; model: string; usage: LLMUsage };
export interface LLMProvider {
  readonly model: string;
  /** Deltas are provisional. Only done indicates a complete provider response.
   * Consumers must still validate grounded answers/citations before publication. */
  stream(request: LLMRequest, signal?: AbortSignal): AsyncIterable<LLMEvent>;
}
export interface CountedProvider extends LLMProvider {
  readonly requiresCountedInput: boolean;
  countInput(request: LLMRequest, signal?: AbortSignal): Promise<number>;
}
export type LLMErrorCode =
  | "invalid_configuration"
  | "invalid_input"
  | "input_limit"
  | "authentication_failure"
  | "rate_limited"
  | "model_unavailable"
  | "provider_failure"
  | "timeout"
  | "cancelled"
  | "malformed_response"
  | "blocked"
  | "output_limit";
/** Safe operational codes only: never retain provider payloads, causes or prompts. */
export class LLMError extends Error {
  constructor(
    readonly code: LLMErrorCode,
    readonly usage?: LLMUsage,
  ) {
    super(code);
    this.name = "LLMError";
  }
}
