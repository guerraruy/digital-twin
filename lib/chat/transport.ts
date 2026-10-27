import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { chatPayloadSchema, type ChatPayload } from "../security/chat-boundary";
import { BoundaryError } from "../security/rate-limit";
import { publicBoundaryError } from "../security/privacy";
import { chatResponseSchema, type ChatResponse } from "../rag/answer-schema";
import { encodeChatEvent } from "./events";
import {
  localAcceptanceLimits,
  type LocalAcceptancePolicy,
} from "../security/local-acceptance";

type AnswerService = {
  /** Only M1-13 validated results. No provider/event iterator is exposed here. */
  run(
    payload: ChatPayload,
    headers: Headers,
    signal: AbortSignal,
  ): Promise<ChatResponse>;
};
const limitsSchema = z.strictObject({
  maxRequestBytes: z.number().int().min(1).max(16384).default(16384),
  timeoutMs: z.number().int().min(1).max(20000).default(20000),
});

/** Narrow injectable HTTP adapter. The actual route supplies the gated M1-13
 * production factory, never a memory limiter or another generation pipeline. */
export function createChatPost(
  loadService: (signal: AbortSignal) => Promise<AnswerService>,
  limits: z.input<typeof limitsSchema> = {},
  executionPolicy?: LocalAcceptancePolicy,
) {
  const parsed = limitsSchema.safeParse(limits);
  if (!parsed.success) throw new BoundaryError("invalid_configuration");
  const config = parsed.data;
  localAcceptanceLimits(executionPolicy);
  return async (request: Request): Promise<Response> => {
    const execution = localAcceptanceLimits(executionPolicy);
    const controller = new AbortController();
    const requestId = randomUUID(); // Safe fallback for errors before M1-12 admission.
    let locale: ChatPayload["locale"] = "en-US";
    let stream: ReadableStreamDefaultController<Uint8Array> | undefined;
    let closed = false;
    let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
    function cleanup() {
      clearTimeout(timer);
      request.signal.removeEventListener("abort", disconnected);
      void reader?.cancel().catch(() => {});
    }
    function close() {
      if (closed) return;
      closed = true;
      if (stream) {
        try {
          stream.close();
        } catch {
          /* Already cancelled by reader. */
        }
      }
      cleanup();
    }
    function disconnected() {
      controller.abort(new BoundaryError("cancelled"));
      close(); // No late error/answer events to a disconnected client.
    }
    const timer = setTimeout(
      () => controller.abort(new BoundaryError("timeout")),
      execution?.deadlineMs ?? config.timeoutMs,
    );
    request.signal.addEventListener("abort", disconnected, { once: true });
    if (request.signal.aborted) disconnected();
    async function bounded<T>(operation: () => Promise<T>): Promise<T> {
      controller.signal.throwIfAborted();
      return new Promise<T>((resolve, reject) => {
        const stop = () => reject(controller.signal.reason);
        controller.signal.addEventListener("abort", stop, { once: true });
        Promise.resolve()
          .then(() => {
            controller.signal.throwIfAborted();
            return operation();
          })
          .then(resolve, reject)
          .finally(() => controller.signal.removeEventListener("abort", stop));
      });
    }
    function safeError(error: unknown) {
      const safe = controller.signal.aborted ? controller.signal.reason : error;
      const code =
        safe instanceof BoundaryError ? safe.code : "provider_failure";
      // Never spread errors, abort reasons, provider messages or user fields.
      const id =
        error instanceof BoundaryError &&
        "requestId" in error &&
        typeof error.requestId === "string" &&
        z.uuid().safeParse(error.requestId).success
          ? error.requestId
          : requestId;
      return publicBoundaryError(code, locale, id);
    }
    try {
      controller.signal.throwIfAborted();
      if (
        request.method !== "POST" ||
        request.headers
          .get("content-type")
          ?.split(";")[0]
          .trim()
          .toLowerCase() !== "application/json" ||
        (request.headers.has("content-encoding") &&
          request.headers.get("content-encoding") !== "identity")
      )
        throw new BoundaryError("invalid_input");
      const length = request.headers.get("content-length");
      if (
        length !== null &&
        (!/^\d+$/.test(length) ||
          !Number.isSafeInteger(Number(length)) ||
          Number(length) > config.maxRequestBytes)
      )
        throw new BoundaryError("invalid_input");
      reader = request.body?.getReader();
      if (!reader) throw new BoundaryError("invalid_input");
      const chunks: Uint8Array[] = [];
      let bytes = 0;
      for (;;) {
        const next = await bounded(() => reader!.read());
        if (next.done) break;
        bytes += next.value.byteLength;
        if (bytes > config.maxRequestBytes)
          throw new BoundaryError("invalid_input");
        chunks.push(next.value);
      }
      let raw: unknown;
      try {
        raw = JSON.parse(
          new TextDecoder("utf-8", { fatal: true }).decode(
            Buffer.concat(chunks),
          ),
        );
      } catch {
        throw new BoundaryError("invalid_input");
      }
      // A valid locale can safely localize even an otherwise invalid payload.
      const requestedLocale = chatPayloadSchema.shape.locale.safeParse(
        typeof raw === "object" && raw !== null && "locale" in raw
          ? raw.locale
          : undefined,
      );
      if (requestedLocale.success) locale = requestedLocale.data;
      const payload = chatPayloadSchema.safeParse(raw);
      if (!payload.success) throw new BoundaryError("invalid_input");
      locale = payload.data.locale;
      const service = await bounded(() => loadService(controller.signal)); // Offline config/artifact checks only.
      controller.signal.throwIfAborted();
      const body = new ReadableStream<Uint8Array>({
        start(output) {
          stream = output;
          if (closed || controller.signal.aborted) {
            output.close();
            close();
            return;
          }
          output.enqueue(
            encodeChatEvent({
              event: "status",
              data: { status: "processing" },
            }),
          );
          // Exactly one call; no retry, draft tokens, artificial typing delay or
          // second model invocation. Settlement stays inside M1-13/M1-12.
          void bounded(() =>
            service.run(payload.data, request.headers, controller.signal),
          )
            .then((result) => {
              if (closed) return;
              controller.signal.throwIfAborted();
              const validated = chatResponseSchema.safeParse(result);
              if (!validated.success || validated.data.locale !== locale)
                throw new BoundaryError("provider_failure");
              output.enqueue(
                encodeChatEvent({ event: "response", data: validated.data }),
              );
            })
            .catch((error) => {
              if (closed) return;
              const safe = safeError(error);
              output.enqueue(
                encodeChatEvent({ event: "error", data: safe.body }),
              );
            })
            .finally(close);
        },
        cancel() {
          disconnected();
        },
      });
      return new Response(body, {
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "private, no-store, no-transform",
          "X-Content-Type-Options": "nosniff",
          "X-Accel-Buffering": "no",
        },
      });
    } catch (error) {
      const safe = safeError(error);
      controller.abort(new BoundaryError("cancelled"));
      close();
      return Response.json(safe.body, {
        status: safe.status,
        headers: { ...safe.headers, "X-Content-Type-Options": "nosniff" },
      });
    }
  };
}
