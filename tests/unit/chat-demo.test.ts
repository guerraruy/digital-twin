import { describe, expect, it } from "vitest";
import { demoFixtures, demoOrigin } from "../../scripts/lib/chat-demo";
import { chatResponseSchema } from "../../lib/rag/answer-schema";
import {
  validatePublicResponse,
  formatAnswerCitations,
} from "../../lib/chat/client";

describe("offline interactive browser fixtures", () => {
  it("does not echo malformed origin input in an error", () => {
    expect(() => demoOrigin("synthetic-sensitive-value")).toThrow(
      "Use a valid loopback origin",
    );
  });
  for (const locale of ["en-US", "it-IT", "pt-BR"] as const) {
    for (const mode of ["success", "course", "refusal"] as const) {
      it(`${locale}: ${mode} matches canonical ChatResponse and public-link associations`, () => {
        const response = demoFixtures(locale)[mode];
        expect(chatResponseSchema.parse(response)).toEqual(response);
        expect(validatePublicResponse(response, locale)).toEqual(response);
        expect(response.answer).not.toContain("Ruy");
        if (mode === "refusal") expect(response.citations).toEqual([]);
        else {
          expect(response.citations[0].sourceId).toMatch(/^synthetic-/);
          expect(formatAnswerCitations(response)).toContain("[1]");
          expect(response.citations[0].href).toMatch(
            new RegExp(`^/${locale}/`),
          );
        }
      });
    }
  }
  it.each([
    "https://external.invalid",
    "http://127.0.0.1.external.invalid",
    "file:///private/tmp/demo",
    "http://user:pass@localhost:3000",
    "http://localhost:3000/en-US",
    "http://localhost:3000?key=synthetic",
    "http://localhost:3000/#fragment",
  ])("rejects unsafe/non-origin target %s", (origin) => {
    expect(() => demoOrigin(origin)).toThrow();
  });
  it.each(["http://127.0.0.1:3000", "http://localhost:3115/"])(
    "accepts credential-free loopback %s",
    (origin) => {
      expect(demoOrigin(origin)).toBe(new URL(origin).origin);
    },
  );
});
