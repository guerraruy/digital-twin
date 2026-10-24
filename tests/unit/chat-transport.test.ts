import { afterEach, describe, expect, it, vi } from "vitest";
import { createChatPost } from "../../lib/chat/transport";
import { encodeChatEvent } from "../../lib/chat/events";
import { BoundaryError } from "../../lib/security/rate-limit";
import {
  chatResponseSchema,
  type ChatResponse,
} from "../../lib/rag/answer-schema";

const secret = "synthetic-private-provider-key-and-prompt";
const id = "00000000-0000-4000-8000-000000000014";
const answer: ChatResponse = {
  answer: "Synthetic validated answer",
  locale: "en-US",
  citations: [],
  corpusReleaseId: "a".repeat(64),
  requestId: id,
};
const payload = { message: "Synthetic question", locale: "en-US" };
const invalidHeaders: Record<string, string>[] = [
  { "Content-Type": "text/plain" },
  { "Content-Type": "application/json", "Content-Encoding": "gzip" },
  { "Content-Type": "application/json", "Content-Length": "not-an-integer" },
  { "Content-Type": "application/json", "Content-Length": "16385" },
];
function request(
  body: BodyInit | null = JSON.stringify(payload),
  options: RequestInit = {},
) {
  return new Request("https://portfolio.test/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    duplex: "half",
    ...options,
  } as RequestInit);
}
function events(text: string) {
  return text
    .trim()
    .split("\n\n")
    .map((frame) => {
      const lines = frame.split("\n");
      expect(lines).toHaveLength(2);
      expect(lines[0]).toMatch(/^event: (status|response|error)$/);
      expect(lines[1]).toMatch(/^data: /);
      return { event: lines[0].slice(7), data: JSON.parse(lines[1].slice(6)) };
    });
}
function setup(run = vi.fn(async () => answer)) {
  const load = vi.fn(async () => ({ run }));
  return { post: createChatPost(load), run, load };
}
afterEach(() => vi.useRealTimers());
describe("POST validated answer SSE transport", () => {
  it("emits processing then an unchanged canonical response, once, with no caching", async () => {
    const s = setup();
    const response = await s.post(request());
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("text/event-stream");
    expect(response.headers.get("Cache-Control")).toBe(
      "private, no-store, no-transform",
    );
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
    const frames = events(await response.text());
    expect(frames).toEqual([
      { event: "status", data: { status: "processing" } },
      { event: "response", data: answer },
    ]);
    expect(chatResponseSchema.safeParse(frames[1].data).success).toBe(true);
    expect(s.load).toHaveBeenCalledOnce();
    expect(s.run).toHaveBeenCalledOnce();
  });
  it.each(["pt-BR", "it-IT", "en-US"] as const)(
    "%s: transports the matching locale and no-answer contract",
    async (locale) => {
      const run = vi.fn(async () => ({ ...answer, locale }));
      const s = setup(run);
      const response = await s.post(
        request(JSON.stringify({ ...payload, locale })),
      );
      expect(events(await response.text())[1].data).toEqual({
        ...answer,
        locale,
      });
      expect(run).toHaveBeenCalledOnce();
    },
  );
  it("JSON encoding cannot inject extra SSE frames", () => {
    const data = {
      ...answer,
      answer: 'line\n\nevent: error\ndata: {"fake":true}\r\n🧪',
    };
    const encoded = new TextDecoder().decode(
      encodeChatEvent({ event: "response", data }),
    );
    expect(events(encoded)).toEqual([{ event: "response", data }]);
  });
  it.each([
    "not json",
    "{}",
    JSON.stringify({ ...payload, message: "x".repeat(801) }),
    JSON.stringify({ ...payload, locale: "invalid" }),
    JSON.stringify({ ...payload, apiKey: secret }),
    JSON.stringify({
      ...payload,
      conversation: Array(13).fill({ role: "user", text: "x" }),
    }),
  ])(
    "rejects malformed/invalid payload before loading services",
    async (body) => {
      const s = setup();
      const response = await s.post(request(body));
      expect(response.status).toBe(400);
      const bodyText = await response.text();
      expect(bodyText).not.toContain(secret);
      expect(bodyText).not.toContain("stack");
      expect(JSON.parse(bodyText).requestId).toMatch(/^[0-9a-f-]{36}$/);
      expect(s.load).not.toHaveBeenCalled();
      expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    },
  );
  it.each(invalidHeaders)(
    "rejects unsupported request framing before costly work",
    async (headers) => {
      const s = setup();
      expect((await s.post(request(undefined, { headers }))).status).toBe(400);
      expect(s.load).not.toHaveBeenCalled();
    },
  );
  it("uses a safely validated locale even when the rest of the payload is invalid", async () => {
    const s = setup();
    const response = await s.post(
      request(JSON.stringify({ locale: "pt-BR", message: "" })),
    );
    expect(response.status).toBe(400);
    expect(await response.text()).toContain("solicitação");
    expect(s.load).not.toHaveBeenCalled();
  });
  it("bounds actual bytes despite a forged content-length and cancels oversized bodies", async () => {
    const cancel = vi.fn();
    const body = new ReadableStream({
      start(c) {
        c.enqueue(new Uint8Array(16385));
      },
      cancel,
    });
    const s = setup();
    const result = await s.post(
      request(body, {
        headers: { "Content-Type": "application/json", "Content-Length": "1" },
      }),
    );
    expect(result.status).toBe(400);
    expect(s.load).not.toHaveBeenCalled();
    expect(cancel).toHaveBeenCalledOnce();
  });
  it("rejects malformed UTF-8 and an absent body", async () => {
    const s = setup();
    expect((await s.post(request(new Uint8Array([0xff])))).status).toBe(400);
    expect((await s.post(request(null))).status).toBe(400);
    expect(s.load).not.toHaveBeenCalled();
  });
  it("honors stricter byte bounds and refuses invalid configuration", async () => {
    const load = vi.fn();
    const post = createChatPost(load, { maxRequestBytes: 16 });
    expect((await post(request())).status).toBe(400);
    expect(load).not.toHaveBeenCalled();
    for (const limits of [
      { timeoutMs: 20001 },
      { maxRequestBytes: 16385 },
      { timeoutMs: 0 },
      { maxRequestBytes: NaN },
    ])
      expect(() => createChatPost(load, limits)).toThrow(
        "invalid_configuration",
      );
  });
  it("sanitizes pre-stream configuration failure using the validated locale", async () => {
    const load = vi.fn(async () => {
      throw new Error(secret);
    });
    const post = createChatPost(load);
    const response = await post(
      request(JSON.stringify({ ...payload, locale: "it-IT" })),
    );
    expect(response.status).toBe(503);
    const text = await response.text();
    expect(text).toContain("richiesta");
    expect(text).not.toContain(secret);
    expect(text).not.toContain("Error:");
  });
  it.each([
    "rate_limited",
    "concurrency_limit",
    "spending_limit",
    "timeout",
    "cancelled",
    "unavailable",
    "provider_failure",
  ] as const)(
    "%s after status is one safe terminal error and no retry",
    async (code) => {
      const error = Object.assign(new BoundaryError(code), {
        requestId: id,
        cause: new Error(secret),
      });
      const run = vi.fn(async () => {
        throw error;
      });
      const s = setup(run);
      const frames = events(await (await s.post(request())).text());
      expect(frames.map((f) => f.event)).toEqual(["status", "error"]);
      expect(frames[1].data.requestId).toBe(id);
      expect(JSON.stringify(frames)).not.toContain(secret);
      expect(frames[1].data).not.toHaveProperty("code");
      expect(run).toHaveBeenCalledOnce();
    },
  );
  it.each([
    null,
    {},
    { ...answer, locale: "it-IT" },
    { ...answer, secret },
    { ...answer, citations: [{ href: "https://attacker.invalid" }] },
  ])(
    "malformed service output never becomes a response event",
    async (value) => {
      const s = setup(vi.fn(async () => value as ChatResponse));
      const frames = events(await (await s.post(request())).text());
      expect(frames.map((f) => f.event)).toEqual(["status", "error"]);
      expect(JSON.stringify(frames)).not.toContain(secret);
    },
  );
  it("rejects a raw draft followed by service failure without exposing it", async () => {
    const s = setup(
      vi.fn(async () => {
        throw new Error("provisional " + secret);
      }),
    );
    const text = await (await s.post(request())).text();
    expect(text).not.toContain(secret);
    expect(text).not.toContain("provisional");
    expect(events(text).map((e) => e.event)).toEqual(["status", "error"]);
  });
  it("pre-aborted requests never load a service or expose the abort reason", async () => {
    const c = new AbortController();
    c.abort(secret);
    const s = setup();
    const response = await s.post(request(undefined, { signal: c.signal }));
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain(secret);
    expect(s.load).not.toHaveBeenCalled();
  });
  it("client request abort closes a started stream, propagates cancellation and suppresses late results", async () => {
    let complete!: (v: ChatResponse) => void;
    let signal: AbortSignal | undefined;
    const run = vi.fn(async (_p: unknown, _h: Headers, s: AbortSignal) => {
      signal = s;
      return new Promise<ChatResponse>((r) => {
        complete = r;
      });
    });
    const load = vi.fn(async () => ({ run }));
    const c = new AbortController();
    const response = await createChatPost(load)(
      request(undefined, { signal: c.signal }),
    );
    const reader = response.body!.getReader();
    expect(
      events(new TextDecoder().decode((await reader.read()).value))[0].event,
    ).toBe("status");
    await vi.waitFor(() => expect(signal).toBeDefined());
    c.abort(secret);
    expect(signal!.aborted).toBe(true);
    expect(await reader.read()).toMatchObject({ done: true });
    complete(answer);
    await Promise.resolve();
    expect(run).toHaveBeenCalledOnce();
  });
  it("response reader cancellation aborts the service even without a request abort", async () => {
    let signal: AbortSignal | undefined;
    const run = vi.fn(async (_p: unknown, _h: Headers, s: AbortSignal) => {
      signal = s;
      return new Promise<ChatResponse>(() => {});
    });
    const response = await createChatPost(async () => ({ run }))(request());
    const reader = response.body!.getReader();
    await reader.read();
    await vi.waitFor(() => expect(signal).toBeDefined());
    await reader.cancel(secret);
    expect(signal!.aborted).toBe(true);
    expect((signal!.reason as Error).message).toBe("cancelled");
  });
  it("body read timeout is bounded and cancels the request reader without service work", async () => {
    vi.useFakeTimers();
    const cancel = vi.fn();
    const s = setup();
    const pending = s.post(request(new ReadableStream({ cancel })));
    await vi.advanceTimersByTimeAsync(20000);
    const response = await pending;
    expect(response.status).toBe(503);
    expect(cancel).toHaveBeenCalledOnce();
    expect(s.load).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
  it("configuration timeout never starts a late service", async () => {
    vi.useFakeTimers();
    let release!: (s: { run: () => Promise<ChatResponse> }) => void;
    const run = vi.fn(async () => answer);
    const post = createChatPost(
      () =>
        new Promise((r) => {
          release = r;
        }),
    );
    const pending = post(request());
    await vi.advanceTimersByTimeAsync(20000);
    expect((await pending).status).toBe(503);
    release({ run });
    await Promise.resolve();
    expect(run).not.toHaveBeenCalled();
  });
  it("a noncooperative service times out, aborts, emits one error, and cannot publish a late answer", async () => {
    vi.useFakeTimers();
    let finish!: (r: ChatResponse) => void;
    let signal: AbortSignal | undefined;
    const run = vi.fn(async (_p: unknown, _h: Headers, s: AbortSignal) => {
      signal = s;
      return new Promise<ChatResponse>((r) => {
        finish = r;
      });
    });
    const response = await createChatPost(async () => ({ run }))(request());
    const reading = response.text();
    await vi.advanceTimersByTimeAsync(20000);
    const frames = events(await reading);
    expect(frames.map((f) => f.event)).toEqual(["status", "error"]);
    expect(signal!.aborted).toBe(true);
    finish({ ...answer, answer: secret });
    await vi.advanceTimersByTimeAsync(1);
    expect(run).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });
});
