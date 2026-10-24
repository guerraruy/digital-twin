import type { ChatResponse } from "../rag/answer-schema";

/** SSE framing of specification Section 10; response data IS ChatResponse.
 * Status is never evidence. One response OR error terminates a connected stream.
 * POST with fetch (not EventSource); no retry field or automatic replay. */
export type ChatStreamEvent =
  | { event: "status"; data: { status: "processing" } }
  | { event: "response"; data: ChatResponse }
  | { event: "error"; data: { message: string; requestId: string } };

export function encodeChatEvent(event: ChatStreamEvent): Uint8Array {
  return new TextEncoder().encode(
    `event: ${event.event}\ndata: ${JSON.stringify(event.data)}\n\n`,
  );
}
