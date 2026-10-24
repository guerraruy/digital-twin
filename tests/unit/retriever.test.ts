import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { describe, expect, it, vi } from "vitest";
import fixture from "../fixtures/embeddings/space-v1.json";
import { embeddingFingerprint } from "../../lib/ai/embedding-provider";
import { createVoyageProvider } from "../../lib/ai/voyage";
import { createRetrievalRpc } from "../../lib/supabase/server";
import {
  createRetriever,
  createServerRetriever,
} from "../../lib/rag/retriever";
import { retrievedRowSchema } from "../../lib/rag/types";

const fingerprint = fixture.fingerprint;
const releaseId = "c".repeat(64);
const digest = "d".repeat(64);
const vector = Array<number>(1024).fill(0);
function row(index = 1) {
  const chunk = {
    schema_version: 1,
    source_id: "test-cv",
    source_type: "cv",
    source_locale: "pt-BR",
    source_path: "content/cv.md",
    visibility: "public",
    review_status: "approved",
    document_revision: digest,
    document_content_hash: digest,
    raw_source_hash: digest,
    section_id: "summary",
    section_title: "Summary",
    unit_key: "test-cv/summary",
    chunk_key: `test-cv/summary/part-${index}`,
    section_position: 0,
    evidence_kind: "cv_section",
    citation: { kind: "cv", anchor: "summary" },
    body: "Synthetic evidence",
    content: "Synthetic evidence",
    token_count: 5,
    tokenizer_fingerprint: digest,
    attribution: {
      source_id: "test-cv",
      source_type: "cv",
      source_locale: "pt-BR",
      section_title: "Summary",
      evidence_kind: "cv_section",
    },
    provenance: { normalized_refs: ["/summary"] },
    content_hash: digest,
    group_key: `test-cv/summary/group-${index}`,
    group_position: 0,
    context_group_hash: digest,
    embedding_input_hash: digest,
  };
  return {
    chunk_version_id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
    document_id: "10000000-0000-4000-8000-000000000000",
    source_id: chunk.source_id,
    release_id: releaseId,
    fingerprint,
    document_revision: digest,
    chunk_key: chunk.chunk_key,
    content: chunk.content,
    source_locale: chunk.source_locale,
    source_path: chunk.source_path,
    source_type: chunk.source_type,
    section_id: chunk.section_id,
    evidence_kind: chunk.evidence_kind,
    metadata: {
      chunk,
      context_group: {
        schema_version: 1,
        source_id: chunk.source_id,
        group_key: chunk.group_key,
        unit_key: chunk.unit_key,
        grouping_policy_version: "semantic-unit-v1",
        ordered_chunk_keys: [chunk.chunk_key],
        tokenizer_fingerprint: digest,
        preprocessing_fingerprint: digest,
        context_group_hash: digest,
      },
    },
    distance: 0.25,
  };
}
function setup(data: unknown = [row()], config = {}) {
  const embedQuery = vi
    .fn()
    .mockResolvedValue({ embedding_fingerprint: fingerprint, vector });
  const retrieveChunks = vi.fn().mockResolvedValue(data);
  const embeddings = { fingerprint, embedQuery };
  const rpc = { retrieveChunks };
  return {
    embeddings,
    rpc,
    retrieve: createRetriever(
      { releaseId, fingerprint, ...config },
      { embeddings, rpc },
    ),
  };
}
const token = (role = "digital_twin_runtime") =>
  `e30.${Buffer.from(JSON.stringify({ role })).toString("base64url")}.c2ln`;
const fetchResponse = (body: unknown) =>
  vi.fn<typeof fetch>().mockResolvedValue(Response.json(body));

describe("TypeScript evidence retrieval", () => {
  it("consumes the shared fingerprint fixture", () => {
    expect(embeddingFingerprint(fixture.space)).toBe(fingerprint);
    expect(() =>
      embeddingFingerprint({ ...fixture.space, model: "other" }),
    ).toThrow("invalid_configuration");
  });
  it.each([
    "Qual é a experiência?",
    "Qual è l’esperienza?",
    "What is the experience?",
  ])("retrieves original-language evidence for %s", async (question) => {
    const { retrieve, rpc, embeddings } = setup();
    expect(await retrieve({ question })).toEqual([{ ...row(), rank: 1 }]);
    expect(embeddings.embedQuery).toHaveBeenCalledWith(question, undefined);
    expect(rpc.retrieveChunks).toHaveBeenCalledWith(
      {
        query_embedding: JSON.stringify(vector),
        corpus_release_id: releaseId,
        embedding_fingerprint: fingerprint,
        match_count: 8,
        filters: {},
      },
      undefined,
    );
  });
  it("preserves citation identity, exact metadata and distances", async () => {
    const result = (await setup().retrieve({ question: "Test" }))[0];
    expect(result.chunk_version_id).toBe(row().chunk_version_id);
    expect(result.metadata).toEqual(row().metadata);
    expect(result.distance).toBe(0.25);
  });
  it("returns empty evidence", async () =>
    expect(await setup([]).retrieve({ question: "Test" })).toEqual([]));
  it.each([
    {},
    { question: " " },
    { question: "a".repeat(801) },
    { question: "Test", releaseId },
    { question: "Test", filters: { source_locale: "en-US" } },
  ])(
    "rejects invalid/visitor-controlled configuration %j before embedding",
    async (input) => {
      const s = setup();
      await expect(s.retrieve(input)).rejects.toThrow("invalid_input");
      expect(s.embeddings.embedQuery).not.toHaveBeenCalled();
    },
  );
  it.each([0, -1, 21, 1.5, "8", null])(
    "rejects invalid result limit %s",
    (matchCount) =>
      expect(() => setup([], { matchCount })).toThrow("invalid_configuration"),
  );
  it.each([1, 5, 8, 20])("passes bounded limit %s", async (matchCount) => {
    const s = setup([], { matchCount });
    await s.retrieve({ question: "Test" });
    expect(s.rpc.retrieveChunks.mock.calls[0][0].match_count).toBe(matchCount);
  });
  it("rejects excess rows without truncation", async () =>
    expect(
      setup([row(1), row(2)], { matchCount: 1 }).retrieve({ question: "Test" }),
    ).rejects.toThrow("malformed_response"));
  it.each([
    { releaseId: "" },
    { fingerprint: "e".repeat(64) },
    { filters: { locale: "en-US" } },
  ])("rejects configuration mismatch %j", (config) =>
    expect(() => setup([], config)).toThrow("invalid_configuration"),
  );
  it.each([
    [],
    [0],
    Array(1025).fill(0),
    [...vector.slice(1), NaN],
    [...vector.slice(1), Infinity],
    [...vector.slice(1), 1e100],
    [...vector.slice(1), "0"],
  ])("rejects invalid vectors", async (bad) => {
    const s = setup();
    s.embeddings.embedQuery.mockResolvedValue({
      embedding_fingerprint: fingerprint,
      vector: bad,
    });
    await expect(s.retrieve({ question: "Test" })).rejects.toThrow(
      "malformed_response",
    );
    expect(s.rpc.retrieveChunks).not.toHaveBeenCalled();
  });
  it("rejects provider fingerprint drift before RPC", async () => {
    const s = setup();
    s.embeddings.embedQuery.mockResolvedValue({
      embedding_fingerprint: digest,
      vector,
    });
    await expect(s.retrieve({ question: "Test" })).rejects.toThrow(
      "release_mismatch",
    );
    expect(s.rpc.retrieveChunks).not.toHaveBeenCalled();
  });
  it.each(["release_id", "fingerprint"])(
    "rejects result %s mismatch",
    async (key) =>
      expect(
        setup([{ ...row(), [key]: digest }]).retrieve({ question: "Test" }),
      ).rejects.toThrow("release_mismatch"),
  );
  it.each([
    null,
    {},
    { data: [] },
    [{ ...row(), distance: -1 }],
    [{ ...row(), distance: Infinity }],
    [{ ...row(), chunk_version_id: "invalid" }],
    [{ ...row(), metadata: {} }],
    [{ ...row(), content: "different" }],
  ])("fails closed on malformed results", async (data) =>
    expect(setup(data).retrieve({ question: "Test" })).rejects.toThrow(
      "malformed_response",
    ),
  );
  it("rejects private and mismatched provenance metadata", async () => {
    for (const modify of [
      (r: ReturnType<typeof row>) => {
        r.metadata.chunk.visibility = "private";
      },
      (r: ReturnType<typeof row>) => {
        r.metadata.chunk.attribution.source_id = "other";
      },
      (r: ReturnType<typeof row>) => {
        r.metadata.context_group.ordered_chunk_keys = [];
      },
    ]) {
      const r = row();
      modify(r);
      await expect(setup([r]).retrieve({ question: "Test" })).rejects.toThrow(
        "malformed_response",
      );
    }
  });
  it("preserves deterministic ties and rejects unsorted/duplicate rows", async () => {
    const s = setup([row(1), row(2)]);
    expect((await s.retrieve({ question: "Test" })).map((r) => r.rank)).toEqual(
      [1, 2],
    );
    expect(await s.retrieve({ question: "Test" })).toEqual(
      await s.retrieve({ question: "Test" }),
    );
    for (const data of [
      [row(2), row(1)],
      [row(1), row(1)],
      [{ ...row(1), distance: 2 }, row(2)],
    ])
      await expect(setup(data).retrieve({ question: "Test" })).rejects.toThrow(
        "malformed_response",
      );
  });
  it.each(["provider", "database"])(
    "redacts %s failures and does not retry",
    async (kind) => {
      const s = setup();
      const mock =
        kind === "provider" ? s.embeddings.embedQuery : s.rpc.retrieveChunks;
      mock.mockRejectedValue(new Error("secret question credential"));
      await expect(s.retrieve({ question: "Test" })).rejects.toThrow(
        kind === "provider" ? "embedding_failure" : "database_failure",
      );
      expect(mock).toHaveBeenCalledTimes(1);
    },
  );
  it("propagates cancellation through both dependencies", async () => {
    const signal = new AbortController().signal;
    const s = setup();
    await s.retrieve({ question: "Test" }, signal);
    expect(s.embeddings.embedQuery.mock.calls[0][1]).toBe(signal);
    expect(s.rpc.retrieveChunks.mock.calls[0][1]).toBe(signal);
  });
  it("validates synthetic fixtures against shared chunk/group schemas", () =>
    expect(retrievedRowSchema.safeParse(row()).success).toBe(true));
});

describe("server transports", () => {
  const providerBody = () => ({
    model: "voyage-context-4",
    usage: { total_tokens: 8 },
    data: [{ index: 0, data: [{ index: 0, embedding: vector }] }],
  });
  it("uses contextual query mode with the approved vector space", async () => {
    const fetcher = fetchResponse(providerBody());
    const onUsage = vi.fn();
    const provider = createVoyageProvider({
      space: fixture.space,
      apiKey: "synthetic",
      fetcher,
      onUsage,
    });
    expect(await provider.embedQuery("Test")).toEqual({
      embedding_fingerprint: fingerprint,
      vector,
    });
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe("https://api.voyageai.com/v1/contextualizedembeddings");
    expect(JSON.parse(String(init?.body))).toEqual({
      inputs: [["Test"]],
      model: "voyage-context-4",
      input_type: "query",
      output_dimension: 1024,
      output_dtype: "float",
      enable_auto_chunking: false,
    });
    expect(init).toMatchObject({ cache: "no-store", redirect: "error" });
    expect(onUsage).toHaveBeenCalledExactlyOnceWith({ inputTokens: 8 });
  });
  it("does not report invented usage for malformed embeddings", async () => {
    const onUsage = vi.fn();
    const provider = createVoyageProvider({
      space: fixture.space,
      apiKey: "synthetic",
      fetcher: fetchResponse({ ...providerBody(), usage: {} }),
      onUsage,
    });
    await expect(provider.embedQuery("Synthetic query")).rejects.toMatchObject({
      code: "embedding_failure",
    });
    expect(onUsage).not.toHaveBeenCalled();
  });
  it.each([
    {},
    { ...providerBody(), model: "other" },
    { ...providerBody(), data: [] },
  ])("rejects malformed provider data", async (body) => {
    await expect(
      createVoyageProvider({
        space: fixture.space,
        apiKey: "synthetic",
        fetcher: fetchResponse(body),
      }).embedQuery("Test"),
    ).rejects.toThrow("embedding_failure");
  });
  it("calls only the public RPC with a restricted runtime token", async () => {
    const fetcher = fetchResponse([row()]);
    const rpc = createRetrievalRpc({
      url: "https://example.test",
      runtimeToken: token(),
      fetcher,
    });
    const retriever = createRetriever(
      { releaseId, fingerprint },
      { embeddings: setup().embeddings, rpc },
    );
    expect(await retriever({ question: "Test" })).toEqual([
      { ...row(), rank: 1 },
    ]);
    expect(fetcher.mock.calls[0][0]).toBe(
      "https://example.test/rest/v1/rpc/retrieve_chunks",
    );
    expect(fetcher.mock.calls[0][1]).toMatchObject({
      method: "POST",
      headers: {
        Authorization: `Bearer ${token()}`,
        "Content-Profile": "public",
      },
      cache: "no-store",
      redirect: "error",
    });
  });
  it.each([
    "anon",
    "authenticated",
    "service_role",
    "digital_twin_indexer",
    "postgres",
  ])("rejects %s credentials", (role) =>
    expect(() =>
      createRetrievalRpc({
        url: "https://example.test",
        runtimeToken: token(role),
      }),
    ).toThrow("invalid_configuration"),
  );
  it.each([
    "http://example.test",
    "https://user:password@example.test",
    "https://example.test/other",
    "https://example.test?key=secret",
  ])("rejects unsafe endpoint %s", (url) =>
    expect(() => createRetrievalRpc({ url, runtimeToken: token() })).toThrow(
      "invalid_configuration",
    ),
  );
  it("rejects service/secret gateway keys", () =>
    expect(() =>
      createRetrievalRpc({
        url: "https://example.test",
        runtimeToken: token(),
        apiKey: "sb_secret_synthetic",
      }),
    ).toThrow("invalid_configuration"));
  it.each([401, 403, 429, 500])(
    "redacts HTTP %s and performs no retry",
    async (status) => {
      const fetcher = vi
        .fn<typeof fetch>()
        .mockResolvedValue(new Response("secret", { status }));
      await expect(
        createVoyageProvider({
          space: fixture.space,
          apiKey: "synthetic",
          fetcher,
        }).embedQuery("Test"),
      ).rejects.toThrow("embedding_failure");
      expect(fetcher).toHaveBeenCalledTimes(1);
    },
  );
  it("bounds streamed responses", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response("x".repeat(2_097_153)));
    await expect(
      createVoyageProvider({
        space: fixture.space,
        apiKey: "synthetic",
        fetcher,
      }).embedQuery("Test"),
    ).rejects.toThrow("embedding_failure");
  });
  it("requires complete server configuration without public fallbacks", () => {
    expect(() =>
      createServerRetriever({ NEXT_PUBLIC_RAG_CORPUS_RELEASE_ID: releaseId }),
    ).toThrow("invalid_configuration");
    expect(() =>
      createServerRetriever({
        EMBEDDING_SPACE_JSON: JSON.stringify(fixture.space),
        EMBEDDING_FINGERPRINT: digest,
      }),
    ).toThrow("invalid_configuration");
  });
  it("keeps executable adapters behind Next's server-only poison marker", () => {
    for (const path of [
      "lib/ai/embedding-provider.ts",
      "lib/ai/http.ts",
      "lib/ai/voyage.ts",
      "lib/rag/retriever.ts",
      "lib/supabase/server.ts",
    ])
      expect(readFileSync(path, "utf8")).toContain(
        'import "next/dist/compiled/server-only/index.js"',
      );
    expect(() =>
      execFileSync(
        process.execPath,
        ["-e", "require('next/dist/compiled/server-only/index.js')"],
        { stdio: "pipe" },
      ),
    ).toThrow();
  });
});

describe("additional contract boundaries", () => {
  it("preserves course syllabus attribution without treating it as employment", async () => {
    const base = row();
    const source = {
      source_id: "test-course",
      source_type: "course",
      source_path: "content/courses/test-course.md",
      evidence_kind: "syllabus",
    };
    const course = {
      ...base,
      ...source,
      metadata: {
        chunk: {
          ...base.metadata.chunk,
          ...source,
          citation: {
            kind: "course",
            anchor: "summary",
            course_slug: "test-course",
          },
          attribution: {
            source_id: "test-course",
            source_type: "course",
            source_locale: "pt-BR",
            section_title: "Summary",
            evidence_kind: "syllabus",
            course_id: "test-course",
            course_slug: "test-course",
            course_title: "Synthetic course",
            provider: "Udemy",
            instructor: "Synthetic instructor",
            source_url: "https://example.test/course",
            course_status: "in_progress",
          },
        },
        context_group: {
          ...base.metadata.context_group,
          source_id: "test-course",
        },
      },
    };
    expect(
      (await setup([course]).retrieve({ question: "What is covered?" }))[0]
        .metadata,
    ).toEqual(course.metadata);
  });
  it("snapshots server config and does not permit mutation to repin a release", async () => {
    const config = {
      releaseId,
      fingerprint,
      filters: { source_id: "test-cv" },
    };
    const s = setup();
    const retrieve = createRetriever(config, {
      embeddings: s.embeddings,
      rpc: s.rpc,
    });
    config.releaseId = digest;
    config.filters.source_id = "other";
    await retrieve({ question: "Test" });
    expect(s.rpc.retrieveChunks.mock.calls[0][0]).toMatchObject({
      corpus_release_id: releaseId,
      filters: { source_id: "test-cv" },
    });
  });
  it("fails closed when returned server filters do not match", async () => {
    await expect(
      setup([row()], { filters: { source_id: "other" } }).retrieve({
        question: "Test",
      }),
    ).rejects.toThrow("malformed_response");
  });
  it("constructs from a matching server release handoff without connecting", () => {
    const fetcher = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValue(new Error("Unexpected network"));
    try {
      expect(
        typeof createServerRetriever({
          EMBEDDING_SPACE_JSON: JSON.stringify(fixture.space),
          EMBEDDING_FINGERPRINT: fingerprint,
          RAG_CORPUS_RELEASE_ID: releaseId,
          EMBEDDING_PROVIDER: "voyage",
          EMBEDDING_MODEL: "voyage-context-4",
          EMBEDDING_DIMENSIONS: "1024",
          VOYAGE_API_KEY: "synthetic",
          SUPABASE_URL: "https://example.test",
          SUPABASE_RUNTIME_TOKEN: token(),
        }),
      ).toBe("function");
      expect(fetcher).not.toHaveBeenCalled();
    } finally {
      fetcher.mockRestore();
    }
  });
  it.each([
    new Response("credential", { status: 503 }),
    new Response("not json"),
    Response.json({ data: [] }),
  ])("handles RPC HTTP/JSON/envelope failures safely", async (response) => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(response);
    const rpc = createRetrievalRpc({
      url: "https://example.test",
      runtimeToken: token(),
      fetcher,
    });
    const retrieve = createRetriever(
      { releaseId, fingerprint },
      { embeddings: setup().embeddings, rpc },
    );
    await expect(retrieve({ question: "Test" })).rejects.toThrow(
      response.ok &&
        response.headers.get("content-type")?.includes("application/json")
        ? "malformed_response"
        : "database_failure",
    );
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("passes aborted signals and redacts timeout/cancellation transport failures", async () => {
    const controller = new AbortController();
    controller.abort();
    const fetcher = vi
      .fn<typeof fetch>()
      .mockRejectedValue(new DOMException("secret", "AbortError"));
    await expect(
      createVoyageProvider({
        space: fixture.space,
        apiKey: "synthetic",
        fetcher,
      }).embedQuery("Test", controller.signal),
    ).rejects.toThrow("embedding_failure");
    expect(fetcher.mock.calls[0][1]?.signal?.aborted).toBe(true);
  });
});
