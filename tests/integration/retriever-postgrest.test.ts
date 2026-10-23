import { lstatSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createRetriever } from "../../lib/rag/retriever";
import { createRetrievalRpc } from "../../lib/supabase/server";
import type { RetrievedRow } from "../../lib/rag/types";

// Run only through the separately authorized disposable harness, never npm test.
const handoffPath = process.env.M109_INTEGRATION_HANDOFF;
interface Handoff {
  scope: "M1-09-D106-disposable";
  expiresAt: string;
  mode: "initial" | "revoked" | "outage";
  url: string;
  token: string;
  invalidToken: string;
  expiredToken: string;
  forbiddenToken: string;
  releaseId: string;
  secondReleaseId: string;
  nonReadyReleaseId: string;
  fingerprint: string;
  expected: RetrievedRow[];
  secondExpected: RetrievedRow[];
}
let config: Handoff | undefined;
if (handoffPath) {
  const info = lstatSync(handoffPath);
  if (
    !info.isFile() ||
    info.isSymbolicLink() ||
    (info.mode & 0o777) !== 0o600 ||
    info.uid !== process.getuid?.()
  )
    throw new Error("Unsafe integration handoff");
  config = JSON.parse(readFileSync(handoffPath, "utf8")) as Handoff;
  if (
    config.scope !== "M1-09-D106-disposable" ||
    Date.parse(config.expiresAt) <= Date.now() ||
    new URL(config.url).hostname !== "127.0.0.1"
  )
    throw new Error("Invalid integration scope");
}

describe.skipIf(!config)(
  "real disposable TypeScript/PostgREST retrieval",
  () => {
    const c = config!;
    function make(
      options: {
        releaseId?: string;
        fingerprint?: string;
        count?: number;
        source?: string;
        token?: string;
        vector?: number[];
      } = {},
    ) {
      const fingerprint = options.fingerprint ?? c.fingerprint;
      return createRetriever(
        {
          releaseId: options.releaseId ?? c.releaseId,
          fingerprint,
          matchCount: options.count ?? 8,
          filters: options.source ? { source_id: options.source } : {},
        },
        {
          embeddings: {
            fingerprint,
            async embedQuery() {
              return {
                embedding_fingerprint: fingerprint,
                vector: options.vector ?? Array<number>(1024).fill(0),
              };
            },
          },
          rpc: createRetrievalRpc({
            url: c.url,
            runtimeToken: options.token ?? c.token,
          }),
        },
      );
    }
    function expected(rows: RetrievedRow[], count = 8) {
      return rows
        .slice(0, count)
        .map((row, index) => ({ ...row, rank: index + 1 }));
    }
    async function raw(
      token: string | undefined,
      path = "/rest/v1/rpc/retrieve_chunks",
      overrides = {},
    ) {
      return fetch(c.url + path, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          query_embedding: JSON.stringify(Array<number>(1024).fill(0)),
          corpus_release_id: c.releaseId,
          embedding_fingerprint: c.fingerprint,
          match_count: 8,
          filters: {},
          ...overrides,
        }),
        signal: AbortSignal.timeout(5000),
      });
    }

    if (c?.mode === "initial") {
      it("maps real RPC content, version citations, provenance, distance and rank exactly", async () => {
        expect(await make()({ question: "Synthetic question" })).toEqual(
          expected(c.expected),
        );
      });
      it("preserves exact L2 ordering including deterministic ties", async () => {
        const retrieve = make({ count: 20 });
        const first = await retrieve({ question: "Synthetic question" });
        expect(first).toEqual(expected(c.expected, 20));
        expect(await retrieve({ question: "Synthetic question" })).toEqual(
          first,
        );
        expect(new Set(first.map((row) => row.distance)).size).toBeGreaterThan(
          1,
        );
      });
      it("keeps original source languages for Portuguese, Italian and English questions", async () => {
        for (const question of [
          "Qual é a experiência?",
          "Qual è l’esperienza?",
          "What is the experience?",
        ])
          expect(await make()({ question })).toEqual(expected(c.expected));
      });
      it("returns no evidence for an absent source", async () => {
        expect(
          await make({ source: "absent-synthetic" })({ question: "Test" }),
        ).toEqual([]);
      });
      it("isolates the second ready release and its citation versions", async () => {
        expect(
          await make({ releaseId: c.secondReleaseId, count: 20 })({
            question: "Test",
          }),
        ).toEqual(expected(c.secondExpected, 20));
      });
      it("rejects non-ready, absent and wrong-space releases safely", async () => {
        for (const options of [
          { releaseId: c.nonReadyReleaseId },
          { releaseId: "e".repeat(64) },
          { fingerprint: "0".repeat(64) },
        ])
          await expect(
            make(options)({ question: "Test" }),
          ).rejects.toMatchObject({ code: "database_failure" });
      });
      it("applies configured result counts", async () => {
        expect(await make({ count: 1 })({ question: "Test" })).toEqual(
          expected(c.expected, 1),
        );
      });
      it("rejects input overrides and invalid vectors before the gateway", async () => {
        await expect(
          make()({ question: "Test", releaseId: c.secondReleaseId }),
        ).rejects.toMatchObject({ code: "invalid_input" });
        await expect(
          make({ vector: [0] })({ question: "Test" }),
        ).rejects.toMatchObject({ code: "malformed_response" });
        expect(() => make({ count: 21 })).toThrow("invalid_configuration");
      });
      it("enforces vector dimensions and result caps in the real RPC too", async () => {
        for (const overrides of [
          { query_embedding: "[0]" },
          { match_count: 21 },
        ]) {
          const response = await raw(c.token, undefined, overrides);
          expect(response.status).toBe(400);
          expect((await response.json()).code).toBe("22023");
        }
      });
      it("rejects missing, invalid-signature and expired JWTs at the real gateway", async () => {
        for (const token of [undefined, c.invalidToken, c.expiredToken]) {
          const response = await raw(token);
          expect(response.status).toBe(401);
          await response.body?.cancel();
        }
      });
      it("rejects a correctly signed unauthorized-role JWT without fallback", async () => {
        expect(() => make({ token: c.forbiddenToken })).toThrow(
          "invalid_configuration",
        );
        const response = await raw(c.forbiddenToken);
        expect(response.status).toBe(403);
        expect((await response.json()).code).toBe("42501");
      });
      it("maps real authentication errors to fixed safe runtime failures", async () => {
        await expect(
          make({ token: c.invalidToken })({ question: "Test" }),
        ).rejects.toMatchObject({
          code: "database_failure",
          message: "retrieval: database_failure",
        });
      });
      it("denies runtime direct-table access", async () => {
        const response = await fetch(
          c.url + "/rest/v1/document_chunks?select=id",
          {
            headers: { Authorization: `Bearer ${c.token}` },
            signal: AbortSignal.timeout(5000),
          },
        );
        expect([403, 404]).toContain(response.status);
        await response.body?.cancel();
      });
    }
    if (c?.mode === "revoked") {
      it("enforces current revocation in both retained ready releases", async () => {
        for (const releaseId of [c.releaseId, c.secondReleaseId])
          expect(
            await make({ releaseId, source: "course-synthetic" })({
              question: "Test",
            }),
          ).toEqual([]);
        const remaining = await make({ count: 20 })({ question: "Test" });
        expect(remaining).toEqual(
          expected(
            c.expected.filter((row) => row.source_id !== "course-synthetic"),
            20,
          ),
        );
        expect(remaining.length).toBeGreaterThan(0);
      });
    }
    if (c?.mode === "outage") {
      it("handles a stopped real gateway without leaking details or fallback", async () => {
        await expect(make()({ question: "Test" })).rejects.toMatchObject({
          code: "database_failure",
          message: "retrieval: database_failure",
        });
      });
    }
  },
);
