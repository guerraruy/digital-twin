import { z } from "./browser-schema";
import { chatResponseSchema, type ChatResponse } from "../rag/answer-schema";
import type { Locale } from "../../i18n/routing";
import { isContactRetry, privateContactRefusal } from "./refusals";

/** The visible transcript stays local. Never replay a refused question.
 * For an immediate indirect retry, only the fixed server reply supplies
 * context. The server screens history independently before provider use. */
export function recentConversation(
  turns: readonly { question: string; response: ChatResponse }[],
  message: string,
) {
  const last = turns.at(-1)?.response;
  if (
    last &&
    last.answer === privateContactRefusal[last.locale] &&
    isContactRetry(message)
  )
    return [
      { role: "assistant" as const, text: privateContactRefusal[last.locale] },
    ];
  return turns.slice(-2).flatMap(({ question, response }) =>
    response.citations.length && response.answer.length <= 800
      ? [
          { role: "user" as const, text: question },
          { role: "assistant" as const, text: response.answer },
        ]
      : [],
  );
}

const failureSchema = z.strictObject({
  message: z.string().min(1).max(1000),
  requestId: z.uuid(),
});
const processingSchema = z.strictObject({ status: z.literal("processing") });
export class ChatClientError extends Error {
  constructor(public kind: "unavailable" | "protocol" = "unavailable") {
    super("Chat request failed");
  }
}

/** Present validated M1-13 citation markers by their source-list number, keeping
 * the original response/history intact and never interpreting answer URLs/HTML. */
export function formatAnswerCitations(
  response: Pick<ChatResponse, "answer" | "citations">,
) {
  const positions = new Map(
    response.citations.map((citation, index) => [
      citation.chunkVersionId,
      index + 1,
    ]),
  );
  return response.answer.replace(
    /\[([0-9a-f-]{36})\]/gi,
    (marker, id: string) => {
      const position = positions.get(id);
      return position === undefined ? marker : `[${position}]`;
    },
  );
}

/** Defense in depth only: publication and evidence validation belong to M1-10/13. */
export function validatePublicResponse(
  input: unknown,
  locale: Locale,
): ChatResponse {
  const response = chatResponseSchema.parse(input);
  if (
    response.locale !== locale ||
    response.citations.some((citation) => {
      const url = new URL(citation.href, "https://portfolio.invalid");
      if (!citation.href.startsWith(`/${locale}/`)) return true;
      switch (citation.sourceType) {
        case "cv":
          return (
            url.pathname !== `/${locale}/cv` || !url.hash || !!citation.moduleId
          );
        case "course":
          return (
            !url.pathname.startsWith(`/${locale}/courses/`) ||
            (!!citation.moduleId && url.hash !== `#${citation.moduleId}`)
          );
        case "project":
          return (
            !url.pathname.startsWith(`/${locale}/projects/`) ||
            !citation.sectionId.startsWith("technical-") ||
            url.hash !== `#${citation.sectionId}` ||
            !!citation.moduleId
          );
      }
    })
  )
    throw new ChatClientError("protocol");
  return response;
}

/** Exact M1-14 protocol. Buffer the accepted terminal result until clean EOF so
 * duplicate/trailing/incomplete frames cannot become visible factual output.
 * No replay, provider tokens, client deadline or provider configuration. */
export async function consumeChatStream(
  response: Response,
  locale: Locale,
  signal: AbortSignal,
  onProcessing: () => void,
): Promise<ChatResponse> {
  if (
    !response.ok ||
    response.headers.get("content-type")?.split(";")[0].trim() !==
      "text/event-stream" ||
    !response.body
  ) {
    void response.body?.cancel().catch(() => {});
    throw new ChatClientError();
  }
  const reader = response.body.getReader();
  const abort = () => {
    void reader.cancel().catch(() => {});
  };
  signal.addEventListener("abort", abort, { once: true });
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let buffer = "",
    bytes = 0,
    processing = false;
  let terminal: ChatResponse | "error" | undefined;
  try {
    signal.throwIfAborted();
    for (;;) {
      const { value, done } = await reader.read();
      signal.throwIfAborted();
      bytes += value?.byteLength ?? 0;
      // Larger than the bounded server output/eight literal citation excerpts.
      if (bytes > 1_048_576) throw new ChatClientError("protocol");
      buffer += done
        ? decoder.decode()
        : decoder.decode(value, { stream: true });
      let end: number;
      while ((end = buffer.indexOf("\n\n")) !== -1) {
        const frame = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        const match = /^event: (status|response|error)\ndata: ([^\n]+)$/.exec(
          frame,
        );
        if (!match || terminal) throw new ChatClientError("protocol");
        const data: unknown = JSON.parse(match[2]);
        if (match[1] === "status") {
          if (processing) throw new ChatClientError("protocol");
          processingSchema.parse(data);
          processing = true;
          onProcessing();
        } else {
          if (!processing) throw new ChatClientError("protocol");
          if (match[1] === "error") {
            failureSchema.parse(data);
            terminal = "error";
          } else terminal = validatePublicResponse(data, locale);
        }
      }
      if (done) break;
    }
    if (buffer || !terminal) throw new ChatClientError("protocol");
    if (terminal === "error") throw new ChatClientError();
    return terminal;
  } finally {
    signal.removeEventListener("abort", abort);
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
