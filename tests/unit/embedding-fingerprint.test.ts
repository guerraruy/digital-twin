import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../lib/cv/normalize.ts";

describe("shared embedding-space-v1 fixture", () => {
  it("reproduces Python's vector-space fingerprint with both request modes", () => {
    const fixture = JSON.parse(
      readFileSync("tests/fixtures/embeddings/space-v1.json", "utf8"),
    );
    const serialized = canonicalJson({
      domain: "embedding-space-v1",
      payload: fixture.space,
    });
    expect(createHash("sha256").update(serialized).digest("hex")).toBe(
      fixture.fingerprint,
    );
    expect(fixture.space.document_mode).toBe("document");
    expect(fixture.space.query_mode).toBe("query");
    expect(fixture.space.dimensions).toBe(1024);
  });
});
