import { describe, expect, it, vi } from "vitest";
import {
  consumeChatStream,
  formatAnswerCitations,
  recentConversation,
  validatePublicResponse,
} from "../../lib/chat/client";
import { encodeChatEvent } from "../../lib/chat/events";
import { createChatPost } from "../../lib/chat/transport";
import { BoundaryError } from "../../lib/security/rate-limit";
import type { ChatResponse } from "../../lib/rag/answer-schema";
import { privateContactRefusal } from "../../lib/chat/refusals";
import projectProductionReplies from "../fixtures/chat/project-production-replies.json";

const id = "00000000-0000-4000-8000-000000000015";
const answer: ChatResponse = {
  answer: "Synthetic validated answer <script>never execute</script>",
  locale: "en-US",
  requestId: id,
  corpusReleaseId: "a".repeat(64),
  citations: [
    {
      sourceId: "canonical-cv",
      sourceType: "cv",
      documentId: id,
      documentRevision: "b".repeat(64),
      chunkVersionId: id,
      title: "Synthetic CV",
      sectionId: "experience",
      href: "/en-US/cv#experience",
      excerpt: "Synthetic literal evidence",
      sourceLocale: "en-US",
    },
  ],
};
it("keeps the most recent bounded exchanges and omits uncited private turns", () => {
  const normal = { question: "How do mobile sensors work?", response: answer };
  const privateTurn = {
    question: "Synthetic private phone question",
    response: {
      ...answer,
      answer: privateContactRefusal["en-US"],
      citations: [],
    },
  };
  const next = "How about phone orientation?";
  expect(
    recentConversation(
      [{ ...normal, question: "Older turn" }, normal, privateTurn],
      next,
    ),
  ).toEqual([
    { role: "user", text: normal.question },
    { role: "assistant", text: answer.answer },
  ]);
  expect(recentConversation([normal, normal], next)).toHaveLength(4);
  expect(
    recentConversation(
      [{ ...normal, response: { ...answer, answer: "x".repeat(801) } }],
      next,
    ),
  ).toEqual([]);
});
const status = 'event: status\ndata: {"status":"processing"}\n\n';
const terminal = new TextDecoder().decode(
  encodeChatEvent({ event: "response", data: answer }),
);
function stream(text: string, size = text.length) {
  const bytes = new TextEncoder().encode(text);
  return new Response(
    new ReadableStream({
      start(controller) {
        for (let offset = 0; offset < bytes.length; offset += size)
          controller.enqueue(bytes.slice(offset, offset + size));
        controller.close();
      },
    }),
    { headers: { "Content-Type": "text/event-stream; charset=utf-8" } },
  );
}
function read(
  response: Response,
  callback = vi.fn(),
  signal = new AbortController().signal,
) {
  return consumeChatStream(response, "en-US", signal, callback);
}
describe("browser SSE consumer", () => {
  it("presents real validated chunk markers as stable source-list numbers without mutating the response", () => {
    const second = "00000000-0000-4000-8000-000000000016";
    const response = {
      ...answer,
      answer: `First [${second}]\nSecond [${id}] [${second}]`,
      citations: [
        answer.citations[0],
        { ...answer.citations[0], chunkVersionId: second },
      ],
    };
    expect(formatAnswerCitations(response)).toBe("First [2]\nSecond [1] [2]");
    expect(response.answer).toContain(second);
    expect(response.citations[0].href).toBe("/en-US/cv#experience");
  });
  it("does not fabricate references or interpret literal text as links", () => {
    const text = `Unknown [00000000-0000-4000-8000-000000000099] <script>unsafe</script> [label](javascript:unsafe)`;
    expect(
      formatAnswerCitations({ answer: text, citations: answer.citations }),
    ).toBe(text);
  });
  it.each([1, 2, 7, 4096])(
    "handles byte fragmentation (%s), UTF-8 and one final answer",
    async (size) => {
      const response = { ...answer, answer: "Português — italiano à 😀" };
      const text =
        status +
        new TextDecoder().decode(
          encodeChatEvent({ event: "response", data: response }),
        );
      const processing = vi.fn();
      expect(await read(stream(text, size), processing)).toEqual(response);
      expect(processing).toHaveBeenCalledExactlyOnceWith();
    },
  );
  it.each([
    "",
    status,
    terminal,
    status + terminal.slice(0, -1),
    status + terminal + terminal,
    status + status + terminal,
    status + terminal + "extra",
    status + "event: token\ndata: {}\n\n",
    status + "event: response\ndata: not JSON\n\n",
    'event: status\ndata: {"status":"processing","answer":"unsafe"}\n\n' +
      terminal,
    status + 'event: response\ndata: {"answer":"UNVALIDATED"}\n\n',
    status + 'event: error\ndata: {"message":"provider secret"}\n\n',
  ])(
    "rejects incomplete, unknown, malformed and duplicate protocol safely (%#)",
    async (text) => {
      await expect(read(stream(text, 3))).rejects.toThrow();
    },
  );
  it("does not resolve until EOF; an extra event invalidates the entire answer", async () => {
    let controller!: ReadableStreamDefaultController<Uint8Array>;
    const response = new Response(
      new ReadableStream({
        start(c) {
          controller = c;
        },
      }),
      { headers: { "Content-Type": "text/event-stream" } },
    );
    let resolved = false;
    const result = read(response).then(() => {
      resolved = true;
    });
    controller.enqueue(new TextEncoder().encode(status + terminal));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(resolved).toBe(false);
    controller.enqueue(new TextEncoder().encode(terminal));
    await expect(result).rejects.toThrow();
  });
  it("cancels an active reader and rejects late output", async () => {
    const cancel = vi.fn();
    const controller = new AbortController();
    const response = new Response(
      new ReadableStream({
        start(c) {
          c.enqueue(new TextEncoder().encode(status));
        },
        cancel,
      }),
      { headers: { "Content-Type": "text/event-stream" } },
    );
    const result = read(response, vi.fn(), controller.signal);
    controller.abort();
    await expect(result).rejects.toThrow();
    expect(cancel).toHaveBeenCalledOnce();
  });
  it("rejects bad UTF-8 and oversized output", async () => {
    await expect(
      read(
        new Response(new Uint8Array([255]), {
          headers: { "Content-Type": "text/event-stream" },
        }),
      ),
    ).rejects.toThrow();
    await expect(read(stream("x".repeat(1_048_577)))).rejects.toThrow();
  });
  it.each([400, 429, 503])(
    "handles safe pre-stream HTTP %s without exposing the body",
    async (status) => {
      await expect(
        read(new Response("synthetic provider secret", { status })),
      ).rejects.toThrow("Chat request failed");
    },
  );
  it("handles a network reader failure", async () => {
    await expect(
      read(
        new Response(
          new ReadableStream({
            start(c) {
              c.error(Error("synthetic secret"));
            },
          }),
          { headers: { "Content-Type": "text/event-stream" } },
        ),
      ),
    ).rejects.toThrow();
  });
  it.each([
    "javascript:alert(1)",
    "//evil.invalid",
    "/en-US/cv#wrong?x=1",
    "/en-US/courses/../cv#experience",
    "/it-IT/cv#experience",
    "/en-US/courses/example#experience",
  ])("rejects unsafe/wrong association destination %s", (href) => {
    expect(() =>
      validatePublicResponse(
        { ...answer, citations: [{ ...answer.citations[0], href }] },
        "en-US",
      ),
    ).toThrow();
  });
  it.each(projectProductionReplies)(
    "$locale accepts the recorded project reply and preserves its resolved links",
    async (response) => {
      const encoded = encodeChatEvent({
        event: "response",
        data: validatePublicResponse(
          response,
          response.locale as ChatResponse["locale"],
        ),
      });
      const reply = await consumeChatStream(
        stream(status + new TextDecoder().decode(encoded)),
        response.locale as ChatResponse["locale"],
        new AbortController().signal,
        vi.fn(),
      );
      expect(reply).toEqual(response);
    },
  );
  it.each([
    { href: "/en-US/projects/digital-twin#technical-delivery" },
    { href: "/pt-BR/courses/digital-twin#technical-indexing" },
    { href: "/pt-BR/projects/digital-twin" },
    { href: "/pt-BR/projects/digital-twin#technical-delivery" },
    { href: "/pt-BR/projects/digital-twin#overview", sectionId: "overview" },
    { moduleId: "technical-indexing" },
  ])("rejects a project citation with mismatched association %j", (change) => {
    const response = projectProductionReplies[0];
    const citation = { ...response.citations[0], ...change };
    expect(() =>
      validatePublicResponse({ ...response, citations: [citation] }, "pt-BR"),
    ).toThrow();
  });
  it("still accepts a localized course module and a course detail fallback", () => {
    const course = {
      ...answer.citations[0],
      sourceType: "course",
      href: "/en-US/courses/example",
    };
    const response = {
      ...answer,
      citations: [
        course,
        {
          ...course,
          href: `${course.href}#module-one`,
          moduleId: "module-one",
          sectionId: "module-one",
        },
      ],
    };
    expect(validatePublicResponse(response, "en-US")).toEqual(response);
  });
  it("rejects mismatched course module and wrong response locale", () => {
    expect(() =>
      validatePublicResponse(
        {
          ...answer,
          citations: [
            {
              ...answer.citations[0],
              sourceType: "course",
              moduleId: "module-one",
              href: "/en-US/courses/example#module-two",
            },
          ],
        },
        "en-US",
      ),
    ).toThrow();
    expect(() => validatePublicResponse(answer, "it-IT")).toThrow();
  });
  it("consumes the real offline M1-14 transport and validated response", async () => {
    const post = createChatPost(async () => ({ run: async () => answer }));
    const response = await post(
      new Request("https://portfolio.test/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "Synthetic", locale: "en-US" }),
      }),
    );
    expect(await read(response)).toEqual(answer);
  });
  it("turns a server timeout into a recoverable failure without rendering error text", async () => {
    const post = createChatPost(async () => ({
      run: async () => {
        throw new BoundaryError("timeout");
      },
    }));
    const response = await post(
      new Request("https://portfolio.test/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "Synthetic", locale: "en-US" }),
      }),
    );
    await expect(read(response)).rejects.toThrow("Chat request failed");
  });
});
