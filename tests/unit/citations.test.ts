import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { createTranslator } from "next-intl";
import { locales } from "../../i18n/routing";
import { canonicalJson } from "../../lib/cv/normalize";
import {
  resolvePublicSources,
  type PublicSource,
} from "../../lib/rag/manifest";
import { createCitationResolver } from "../../lib/rag/citations";
import {
  citationHrefSchema,
  citationJsonSchema,
} from "../../lib/rag/citation-schema";
import { createRetriever } from "../../lib/rag/retriever";
import { type RetrievedEvidence } from "../../lib/rag/types";
import { CourseDetail } from "../../components/courses/CoursePages";
import CvDocument from "../../components/cv/CvDocument";
import { ProjectDetail } from "../../components/projects/Projects";
import { getLocalizedProjects } from "../../lib/projects/public";
import { courseAnchorIds, cvAnchorIds } from "../../lib/content/anchors";
import { getCourseLabels } from "../../lib/courses/labels";
import { getPublicCv } from "../../lib/cv/public";
import { createDevelopmentAnswerGenerator } from "../../lib/rag/answers";
import { serializeGeminiRequest } from "../../lib/ai/gemini-request";
import type { LLMRequest } from "../../lib/ai/llm-provider";
import { preparedRequestBytes } from "../../lib/security/chat-boundary";
import {
  BoundaryError,
  createDevelopmentLimiter,
  mvpBoundaryConfig,
} from "../../lib/security/rate-limit";
import { getPageLabels } from "../../lib/cv/page-labels";
import en from "../../messages/en-US.json";
import itMessages from "../../messages/it-IT.json";
import pt from "../../messages/pt-BR.json";

vi.mock("next-intl/server", () => ({
  getTranslations: async ({
    locale,
    namespace,
  }: {
    locale: string;
    namespace: string;
  }) => {
    const messages: Record<string, Record<string, Record<string, string>>> = {
      "en-US": en,
      "it-IT": itMessages,
      "pt-BR": pt,
    };
    return createTranslator({ locale, messages: messages[locale][namespace] });
  },
}));
const hash = (value: unknown) =>
  createHash("sha256").update(canonicalJson(value)).digest("hex");
const digest = (domain: string, payload: unknown) => hash({ domain, payload });
type Chunk = RetrievedEvidence["metadata"]["chunk"];
type Release = {
  release_id: string;
  manifest: {
    embedding_fingerprint: string;
    documents: {
      source: { id: string };
      revision: { document_revision: string };
      chunks: { chunk_key: string; descriptor_hash: string }[];
    }[];
  };
};
type Prepared = {
  release: Release;
  artifact: {
    chunks: Chunk[];
    groups: RetrievedEvidence["metadata"]["context_group"][];
  };
};
let root: string;
let synthetic: Prepared;
let actual: Prepared;
let sources: PublicSource[];
function prepare(path: string): Prepared {
  // Existing Python parser/chunker/release contract, local tokenizer only. No CLI,
  // environment credentials, network, embeddings, database or publication path.
  return JSON.parse(
    execFileSync(
      "services/knowledge/.venv/bin/python",
      [
        "-c",
        `
import json,sys
from pathlib import Path
sys.path.insert(0,'services/knowledge/src')
from knowledge.corpus_preparation import prepare_corpus
p=prepare_corpus(Path(sys.argv[1]))
print(json.dumps(dict(release=p.release.model_dump(exclude_unset=True),artifact=p.artifact)))
`,
        path,
      ],
      { encoding: "utf8", maxBuffer: 2 * 1024 * 1024 },
    ),
  );
}
function rows(prepared = synthetic): RetrievedEvidence[] {
  return prepared.artifact.chunks.map((chunk, i) => ({
    chunk_version_id: `00000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
    document_id: `10000000-0000-4000-8000-${String(prepared.release.manifest.documents.findIndex((d) => d.source.id === chunk.source_id) + 1).padStart(12, "0")}`,
    source_id: chunk.source_id,
    source_type: chunk.source_type,
    source_path: chunk.source_path,
    source_locale: chunk.source_locale,
    document_revision: chunk.document_revision,
    section_id: chunk.section_id,
    evidence_kind: chunk.evidence_kind,
    chunk_key: chunk.chunk_key,
    content: chunk.content,
    release_id: prepared.release.release_id,
    fingerprint: prepared.release.manifest.embedding_fingerprint,
    metadata: {
      chunk: structuredClone(chunk),
      context_group: structuredClone(
        prepared.artifact.groups.find((g) => g.group_key === chunk.group_key)!,
      ),
    },
    distance: i / 100,
    rank: i + 1,
  }));
}
function resolver(
  prepared = synthetic,
  loadSources = () => resolvePublicSources(root),
) {
  return createCitationResolver(
    {
      releaseId: prepared.release.release_id,
      fingerprint: prepared.release.manifest.embedding_fingerprint,
    },
    prepared.release,
    {
      loadSources,
      loadCv:
        prepared === actual
          ? getPublicCv
          : async () => {
              const source = sources.find((s) => "experiences" in s.document)!;
              if (!("experiences" in source.document)) throw Error();
              return source.document;
            },
    },
  );
}
const request = (
  row: RetrievedEvidence,
  locale = "en-US",
  excerpt?: string,
) => ({
  locale,
  citations: [
    {
      chunkVersionId: row.chunk_version_id,
      ...(excerpt === undefined ? {} : { excerpt }),
    },
  ],
});
async function code(
  row: RetrievedEvidence,
  expected: string,
  resolve = resolver(),
) {
  const result = await resolve(request(row), [row]);
  expect(result.citations).toEqual([]);
  expect(result.errors).toEqual([{ index: 0, code: expected }]);
}
// Make a semantically bad descriptor still identity-consistent to exercise anchor
// checks independently of immutable release validation.
function reseal(prepared: Prepared, row: RetrievedEvidence) {
  const entry = prepared.release.manifest.documents.find(
    (d) => d.source.id === row.source_id,
  )!;
  entry.chunks.find((c) => c.chunk_key === row.chunk_key)!.descriptor_hash =
    digest("release-chunk-v1", row.metadata.chunk);
  prepared.release.release_id = digest(
    "corpus-manifest-v1",
    prepared.release.manifest,
  );
  row.release_id = prepared.release.release_id;
}
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "digital-twin-citations-"));
  await mkdir(join(root, "content/courses"), { recursive: true });
  await writeFile(
    join(root, "content/cv.md"),
    await readFile("tests/fixtures/cv/valid.md"),
  );
  await writeFile(
    join(root, "content/courses/synthetic-course.md"),
    (await readFile("tests/fixtures/courses/valid.md", "utf8")).replace(
      /(## My Notes \{#notes\})[\s\S]*/,
      "$1\n",
    ),
  );
  await writeFile(
    join(root, "content/sources.yaml"),
    JSON.stringify({
      sources: [
        {
          id: "canonical-cv",
          source_type: "cv",
          path: "content/cv.md",
          visibility: "public",
          status: "approved",
        },
        {
          id: "course-synthetic",
          source_type: "course",
          path: "content/courses/synthetic-course.md",
          visibility: "public",
          status: "approved",
        },
      ],
    }),
  );
  synthetic = prepare(root);
  actual = prepare(process.cwd());
  sources = await resolvePublicSources(root);
}, 30000);
afterAll(async () => {
  if (root) await rm(root, { recursive: true, force: true });
});

it("shares the output JSON Schema with no generated drift", async () => {
  expect(
    JSON.parse(await readFile("contracts/citation.schema.json", "utf8")),
  ).toEqual(citationJsonSchema());
});
it.each(locales)(
  "%s: resolves every actual local corpus chunk to a rendered HTML anchor and literal excerpt",
  async (locale) => {
    const publicSources = await resolvePublicSources(process.cwd());
    const resolve = resolver(actual, async () => publicSources);
    const cv = await getPublicCv(locale);
    const cvHtml = renderToStaticMarkup(
      createElement(CvDocument, {
        cv,
        locale,
        labels: await getPageLabels(locale),
      }),
    );
    const courseLabels = await getCourseLabels(locale);
    const courses = new Map(
      publicSources.flatMap(({ entry, document: course }) =>
        "modules" in course
          ? [
              [
                entry.id,
                {
                  course,
                  path: `courses/${course.meta.slug}`,
                  html: renderToStaticMarkup(
                    createElement(CourseDetail, {
                      course,
                      locale,
                      labels: courseLabels,
                    }),
                  ),
                },
              ] as const,
            ]
          : [],
      ),
    );
    const projects = new Map(
      await Promise.all(
        (await getLocalizedProjects(locale)).map(
          async (project) =>
            [
              project.meta.id,
              {
                path: `projects/${project.meta.slug}`,
                html: renderToStaticMarkup(
                  await ProjectDetail({ locale, project }),
                ),
              },
            ] as const,
        ),
      ),
    );
    for (const row of rows(actual)) {
      const result = await resolve(request(row, locale), [row]);
      expect(result.errors).toEqual([]);
      const citation = result.citations[0];
      const coursePage = courses.get(row.source_id);
      const page =
        row.source_type === "cv"
          ? { path: "cv", html: cvHtml }
          : row.source_type === "course"
            ? coursePage
            : projects.get(row.source_id);
      if (!page) throw new Error("Missing rendered page for corpus evidence");
      expect(citation.href).toBe(
        `/${locale}/${page.path}#${row.metadata.chunk.citation.anchor}`,
      );
      expect(page.html).toContain(`id="${citation.href.split("#")[1]}"`);
      expect(citation.excerpt).toBe(row.content);
      expect(citation.chunkVersionId).toBe(row.chunk_version_id);
      expect(citation.documentId).toBe(row.document_id);
      expect(citation.documentRevision).toBe(row.document_revision);
      expect(citation.sourceLocale).toBe(row.source_locale);
      expect(citation.moduleId).toBe(
        coursePage?.course.modules.find(
          (module) => module.id === row.metadata.chunk.citation.anchor,
        )?.id,
      );
      expect(citation).not.toHaveProperty("source_url");
    }
    // Compare the shared lookup with actual emitted IDs, including omitted sections.
    for (const id of cvAnchorIds(cv)) expect(cvHtml).toContain(`id="${id}"`);
    for (const { course, html } of courses.values())
      for (const id of courseAnchorIds(course))
        expect(html).toContain(`id="${id}"`);
  },
  15_000,
);
it("resolves synthetic CV employment, skill, education and course syllabus/progress without changing evidence", async () => {
  const evidence = rows();
  const before = structuredClone(evidence);
  for (const row of evidence) {
    const result = await resolver()(request(row), evidence);
    expect(result.errors).toEqual([]);
    expect(result.citations[0].sectionId).toBe(row.section_id);
  }
  expect(evidence).toEqual(before);
});
it.each(["en-US", "it-IT", "pt-BR"] as const)(
  "%s: D135 size-matched four-chunk context receives planning headroom before final counting",
  async (locale) => {
    // These four sections uniquely match D135's retained byte aggregates.
    // Their original retrieval order was not retained; this is an offline order.
    const sections = [
      "skills-frontend",
      "experience-chegg",
      "experience-help-lightning",
      "experience-rsp-technology-do-brasil",
    ];
    const evidence = sections.map((section, i) => ({
      ...rows(actual).find((r) => r.section_id === section)!,
      distance: i / 100,
      rank: i + 1,
    }));
    const publicSources = await resolvePublicSources(process.cwd());
    const resolved = await resolver(actual, async () => publicSources)(
      {
        locale,
        citations: evidence.map((r) => ({
          chunkVersionId: r.chunk_version_id,
        })),
      },
      evidence,
    );
    expect(resolved.errors).toEqual([]);
    const payload = {
      message:
        "What does Ruy's published CV say about his professional experience with React?",
      locale,
      conversation: [],
    };
    let selected: { id: string; text: string }[] = [];
    const count = vi.fn(async (request: LLMRequest) => {
      selected = JSON.parse(
        request.messages
          .at(-1)!
          .text.split("\nEVIDENCE_JSON\n")[1]
          .split("\nEND_EVIDENCE_JSON")[0],
      );
      expect(
        Buffer.byteLength(serializeGeminiRequest(request, 1024, 16384)),
      ).toBeLessThanOrEqual(12288);
      expect(
        preparedRequestBytes({ request, context: selected.map((d) => d.text) }),
      ).toBeLessThanOrEqual(16384);
      // A deliberate offline stop, not a Gemini token measurement.
      throw new BoundaryError("token_limit");
    });
    const stream = vi.fn(async function* () {
      throw new Error("Offline generation must not run");
    });
    const run = createDevelopmentAnswerGenerator({
      retrieval: {
        releaseId: actual.release.release_id,
        fingerprint: actual.release.manifest.embedding_fingerprint,
      },
      release: actual.release,
      rpc: {
        retrieveChunks: async () =>
          evidence.map(({ rank, ...row }) => {
            expect(rank).toBeGreaterThan(0);
            return row;
          }),
      },
      citations: {
        loadSources: async () => publicSources,
        loadCv: getPublicCv,
      },
      createQueryProvider: () => ({
        fingerprint: actual.release.manifest.embedding_fingerprint,
        embedQuery: async () => ({
          embedding_fingerprint: actual.release.manifest.embedding_fingerprint,
          vector: Array(1024).fill(0),
        }),
      }),
      boundary: {
        environment: "test",
        config: mvpBoundaryConfig({
          maxInputTokens: 4096,
          maxContextTokens: 4096,
        }),
        identitySecret: "synthetic-offline-counting-secret-at-least-32",
        limiter: createDevelopmentLimiter("test"),
        provider: { model: "synthetic", stream },
        providerMaxOutputTokens: 1024,
        countGenerationInput: count,
      },
    });
    await expect(run(payload, "192.0.2.1")).rejects.toMatchObject({
      code: "token_limit",
    });
    expect(count).toHaveBeenCalledOnce();
    expect(stream).not.toHaveBeenCalled();
    expect(selected).toHaveLength(4);
    expect(selected.map((d) => d.id)).toEqual(["e1", "e2", "e3", "e4"]);
    expect(selected.map((d) => d.text)).toEqual(
      evidence.map((r) => r.metadata.chunk.body),
    );
  },
);
it("composes with the real TypeScript retriever and preserves all provenance/ranking metadata", async () => {
  const raw = rows()
    .slice(0, 8)
    .map((evidence) => {
      const row = { ...evidence };
      Reflect.deleteProperty(row, "rank");
      return row;
    });
  const retrieve = createRetriever(
    {
      releaseId: synthetic.release.release_id,
      fingerprint: synthetic.release.manifest.embedding_fingerprint,
    },
    {
      embeddings: {
        fingerprint: synthetic.release.manifest.embedding_fingerprint,
        embedQuery: async () => ({
          embedding_fingerprint:
            synthetic.release.manifest.embedding_fingerprint,
          vector: Array(1024).fill(0),
        }),
      },
      rpc: { retrieveChunks: async () => raw },
    },
  );
  const evidence = await retrieve({ question: "Synthetic question" });
  const before = structuredClone(evidence);
  const resolve = resolver();
  const input = {
    locale: "it-IT",
    citations: evidence.map((r) => ({ chunkVersionId: r.chunk_version_id })),
  };
  expect(await resolve(input, evidence)).toEqual(
    await resolve(input, evidence),
  );
  expect((await resolve(input, evidence)).citations).toHaveLength(
    evidence.length,
  );
  expect(evidence).toEqual(before);
});
it.each([
  undefined,
  {},
  { locale: "fr-FR", citations: [] },
  { locale: "../cv", citations: [] },
  { locale: "en-US", citations: [{ chunkVersionId: "" }] },
  { locale: "en-US", citations: [{ chunkVersionId: "../cv" }] },
  {
    locale: "en-US",
    citations: [
      {
        chunkVersionId: "00000000-0000-4000-8000-000000000001",
        href: "https://evil.test",
      },
    ],
  },
])(
  "rejects malformed identifiers/input or supplied URLs: %j",
  async (input) => {
    expect(await resolver()(input, rows())).toEqual({
      citations: [],
      errors: [{ index: -1, code: "invalid_input" }],
    });
  },
);
it("rejects nonretrieved IDs and ambiguous duplicate retrieved IDs", async () => {
  const row = rows()[0];
  expect((await resolver()(request(row), [])).errors).toEqual([
    { index: 0, code: "not_retrieved" },
  ]);
  expect((await resolver()(request(row), [row, row])).errors).toEqual([
    { index: 0, code: "invalid_evidence" },
  ]);
});
it("rejects fabricated quotations and preserves exact accents, newlines and original-language text", async () => {
  const row = rows().find((r) => r.section_id === "summary")!;
  const excerpt = row.metadata.chunk.body as string;
  expect(
    (await resolver()(request(row, "it-IT", excerpt), [row])).citations[0]
      .excerpt,
  ).toBe(excerpt);
  expect(row.content).toContain("Café");
  expect(
    (
      await resolver()(request(row, "en-US", excerpt.replace("Café", "Cafe")), [
        row,
      ])
    ).errors,
  ).toEqual([{ index: 0, code: "invalid_excerpt" }]);
});
it.each(["document_revision", "release_id", "fingerprint"] as const)(
  "rejects incorrect %s",
  async (key) => {
    const row = rows()[0];
    row[key] = "a".repeat(64);
    await code(row, "revision_mismatch");
  },
);
it.each(["content", "source_path", "section_id"] as const)(
  "rejects mismatched row metadata %s",
  async (key) => {
    const row = rows()[0];
    row[key] = "mismatch";
    await code(row, "invalid_evidence");
  },
);
it("rejects tampered descriptors even when anchor exists", async () => {
  const row = rows()[0];
  row.metadata.chunk.citation.anchor = "skills";
  await code(row, "invalid_evidence");
});
it.each(["unknown-section", null, "notes", "exercises"])(
  "rejects nonexistent or unrendered anchors %s",
  async (anchor) => {
    const prepared = structuredClone(synthetic);
    const row = rows(prepared).find((r) => r.source_type === "course")!;
    row.metadata.chunk.citation.anchor = anchor;
    reseal(prepared, row);
    await code(row, "anchor_missing", resolver(prepared));
  },
);
it("rejects a source section that exists but is not rendered by the CV layout", async () => {
  const prepared = structuredClone(synthetic);
  const row = rows(prepared)[0];
  row.metadata.chunk.citation.anchor = "projects";
  reseal(prepared, row);
  await code(row, "anchor_missing", resolver(prepared));
});
it.each(["private", "revoked", "draft", "missing"])(
  "rechecks current %s publication state on each resolution",
  async (state) => {
    const source = structuredClone(sources);
    const row = rows()[0];
    const selected = source.find((s) => s.entry.id === row.source_id)!;
    if (state === "private") selected.entry.visibility = "private";
    if (state === "revoked" || state === "draft") selected.entry.status = state;
    const load = vi
      .fn()
      .mockResolvedValueOnce(sources)
      .mockResolvedValue(state === "missing" ? [] : source);
    const resolve = resolver(synthetic, load);
    expect((await resolve(request(row), [row])).citations).toHaveLength(1);
    await code(row, "source_unavailable", resolve);
    expect(load).toHaveBeenCalledTimes(2);
  },
);
it("reads revocation from the real local manifest without relying on retrieved approval flags", async () => {
  const file = join(root, "content/sources.yaml");
  const original = await readFile(file, "utf8");
  try {
    const changed = JSON.parse(original);
    changed.sources[0].status = "revoked";
    await writeFile(file, JSON.stringify(changed));
    await code(rows()[0], "source_unavailable");
  } finally {
    await writeFile(file, original);
  }
});
it("fails closed for missing files or unavailable translations without leaking diagnostics", async () => {
  await code(
    rows()[0],
    "source_unavailable",
    resolver(synthetic, async () => {
      throw Error("PRIVATE PATH");
    }),
  );
  const resolve = createCitationResolver(
    {
      releaseId: synthetic.release.release_id,
      fingerprint: synthetic.release.manifest.embedding_fingerprint,
    },
    synthetic.release,
    {
      loadSources: async () => sources,
      loadCv: async () => {
        throw Error("PRIVATE TRANSLATION");
      },
    },
  );
  await code(rows()[0], "source_unavailable", resolve);
});
it("rejects changed source bytes and changed normalized content independently", async () => {
  for (const change of ["raw", "normalized"]) {
    const changed = structuredClone(sources);
    if (change === "raw") changed[0].rawSourceHash = "0".repeat(64);
    else if ("contentHash" in changed[0].document)
      changed[0].document.contentHash = "0".repeat(64);
    await code(
      rows()[0],
      "revision_mismatch",
      resolver(synthetic, async () => changed),
    );
  }
});
it.each([
  "javascript:alert(1)",
  "//evil.test/cv",
  "/en-US/cv?next=https://evil.test",
  "/en-US/cv#../x",
  "/en-US/cv#%2e%2e",
  "/en-US/courses/../cv",
  "https://example.test/en-US/cv",
  "/en-US\\evil",
  "/en-US/cv\n#summary",
  "/en-US/cv#summary\n",
  "/en-US/cv#summary\r",
  "/en-US/cv#summary\t",
])("rejects unsafe/malformed public href %s", (href) => {
  expect(citationHrefSchema.safeParse(href).success).toBe(false);
});
it.each(["../cv", "//evil.test", "https://evil.test", "%2e%2e"])(
  "never uses unsafe course slug %s",
  async (slug) => {
    const prepared = structuredClone(synthetic);
    const row = rows(prepared).find((r) => r.source_type === "course")!;
    row.metadata.chunk.citation.course_slug = slug;
    reseal(prepared, row);
    await code(row, "invalid_evidence", resolver(prepared));
  },
);
it("rejects altered or differently pinned release configuration", () => {
  const prepared = structuredClone(synthetic);
  prepared.release.manifest.documents[0].revision.document_revision =
    "a".repeat(64);
  expect(() => resolver(prepared)).toThrow();
  expect(() =>
    createCitationResolver(
      {
        releaseId: "a".repeat(64),
        fingerprint: synthetic.release.manifest.embedding_fingerprint,
      },
      synthetic.release,
    ),
  ).toThrow();
});

it("fails closed when an approved registered document is physically missing", async () => {
  const path = join(root, "content/cv.md");
  const original = await readFile(path);
  try {
    await rm(path);
    await code(rows()[0], "source_unavailable");
  } finally {
    await writeFile(path, original);
  }
});
it("keeps an untrusted external course URL out of public citation hrefs", async () => {
  const prepared = structuredClone(synthetic);
  const row = rows(prepared).find((r) => r.source_type === "course")!;
  if (row.metadata.chunk.attribution.source_type !== "course") throw Error();
  row.metadata.chunk.attribution.source_url = "javascript:alert(1)";
  reseal(prepared, row);
  const result = await resolver(prepared)(
    request(row, "pt-BR", row.metadata.chunk.body as string),
    [row],
  );
  expect(result.errors).toEqual([]);
  expect(result.citations[0].href).toMatch(
    /^\/pt-BR\/courses\/synthetic-course#/,
  );
  expect(JSON.stringify(result.citations)).not.toContain("javascript:");
});
it("returns only verified citations and explicit errors for mixed references", async () => {
  const evidence = rows();
  const result = await resolver()(
    {
      locale: "en-US",
      citations: [
        { chunkVersionId: evidence[0].chunk_version_id },
        { chunkVersionId: "99999999-9999-4999-8999-999999999999" },
      ],
    },
    evidence,
  );
  expect(result.citations).toHaveLength(1);
  expect(result.errors).toEqual([{ index: 1, code: "not_retrieved" }]);
});
