import "server-only";
import { z } from "zod";

const googleStatus = z.enum([
  "INVALID_ARGUMENT",
  "FAILED_PRECONDITION",
  "OUT_OF_RANGE",
  "UNAUTHENTICATED",
  "PERMISSION_DENIED",
  "NOT_FOUND",
  "ALREADY_EXISTS",
  "ABORTED",
  "RESOURCE_EXHAUSTED",
  "CANCELLED",
  "UNKNOWN",
  "INTERNAL",
  "UNIMPLEMENTED",
  "UNAVAILABLE",
  "DEADLINE_EXCEEDED",
  "DATA_LOSS",
]);
const errorBody = z.object({
  error: z.object({
    code: z.number().int().min(400).max(599).optional(),
    status: googleStatus.optional(),
  }),
});
export type GeminiHttpFailure = Readonly<{
  operation: "countTokens" | "streamGenerateContent";
  httpStatus: number;
  googleCode?: number;
  googleStatus?: z.infer<typeof googleStatus>;
  retryAfter?: string;
  requestId?: string;
}>;
export type GeminiHttpFailureObserver = (failure: GeminiHttpFailure) => void;

/** Opt-in server diagnostics only. No message/details, raw body, prompt, key or
 * arbitrary header retention. Unknown request-ID formats are deliberately omitted.
 * Reading shares the existing caller deadline; diagnostics cannot cause retries. */
export async function observeGeminiHttpFailure(
  response: Response,
  operation: GeminiHttpFailure["operation"],
  signal: AbortSignal,
  apiKey: string,
  observer?: GeminiHttpFailureObserver,
) {
  if (!observer) {
    void response.body?.cancel().catch(() => {});
    return;
  }
  const failure: {
    -readonly [K in keyof GeminiHttpFailure]: GeminiHttpFailure[K];
  } = {
    operation,
    httpStatus: response.status,
  };
  const retryAfter = response.headers.get("retry-after") ?? "";
  const seconds = /^\d{1,5}$/.test(retryAfter) && Number(retryAfter) <= 86400;
  const httpDate =
    /^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(
      retryAfter,
    ) && new Date(retryAfter).toUTCString() === retryAfter;
  if ((seconds || httpDate) && !retryAfter.includes(apiKey))
    failure.retryAfter = retryAfter;
  for (const name of ["x-goog-request-id", "x-request-id"]) {
    const id = response.headers.get(name) ?? "";
    if (
      /^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
        id,
      ) &&
      !id.includes(apiKey)
    ) {
      failure.requestId = id;
      break;
    }
  }
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
  let stop: (() => void) | undefined;
  try {
    if (
      signal.aborted ||
      response.headers
        .get("content-type")
        ?.split(";")[0]
        .trim()
        .toLowerCase() !== "application/json"
    )
      return;
    reader = response.body?.getReader();
    if (!reader) return;
    const aborted = new Promise<never>((_, reject) => {
      stop = () => {
        void reader?.cancel().catch(() => {});
        reject(new Error("Diagnostic read aborted"));
      };
      signal.addEventListener("abort", stop, { once: true });
      if (signal.aborted) stop();
    });
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await Promise.race([reader.read(), aborted]);
      if (done) break;
      size += value.byteLength;
      if (size > 4096) return;
      chunks.push(value);
    }
    const parsed = errorBody.safeParse(
      JSON.parse(
        new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)),
      ),
    );
    if (parsed.success) {
      if (parsed.data.error.code === response.status)
        failure.googleCode = parsed.data.error.code;
      if (
        parsed.data.error.status &&
        !parsed.data.error.status.includes(apiKey)
      )
        failure.googleStatus = parsed.data.error.status;
    }
  } catch {
    // Malformed/oversized/unavailable diagnostics never replace the provider error.
  } finally {
    if (stop) signal.removeEventListener("abort", stop);
    if (reader) {
      void reader.cancel().catch(() => {});
      reader.releaseLock();
    } else void response.body?.cancel().catch(() => {});
    try {
      void Promise.resolve(observer(Object.freeze(failure))).catch(() => {});
    } catch {
      // Observer failures must not change request, admission or error semantics.
    }
  }
}
