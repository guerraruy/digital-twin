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
import { answerSupportFailure, prompt } from "../../lib/rag/answer-policy";
import { claimVocabulary } from "../../lib/rag/employment-support";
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
  "RAG-09 scopes comparative guidance to distinct retained employers in %s",
  (locale) => {
    const available = rows(actual);
    const job = (id: string) => available.find((row) => row.section_id === id)!;
    const first = job("experience-chegg");
    const second = job("experience-help-lightning");
    const system = (...rows: RetrievedEvidence[]) =>
      prompt({ locale, message: "Compare", conversation: [] }, rows).system;
    const comparison = system(first, second);
    expect(comparison).toContain("distinct documented action per employer");
    expect(comparison).toContain("Skip product summaries");
    expect(comparison).toContain("up to 80 words");
    expect(comparison).toContain("State stack use separately");
    expect(comparison).toBe(system(second, first));
    expect(system(first)).not.toContain("Skip product summaries");
    expect(system(first, first)).toBe(system(first));
    expect(system(first, job("technical-flight"))).not.toContain(
      "Skip product summaries",
    );
    expect(system(job("technical-flight"))).not.toContain(
      "lead with relevant employment",
    );
  },
);

it("checks multilingual claims against only their resolved approved citations", async () => {
  const sources = await resolvePublicSources(process.cwd());
  const available = rows(actual);
  const evidence = [
    "experience-chegg",
    "experience-help-lightning",
    "skills-frontend",
    "summary",
    "project-museumlens-ai/technical-frontend",
    "project-aerotest-lab/technical-flight",
    "project-museumlens-ai/technical-retrieval",
    "project-digital-twin/technical-retrieval",
    "project-aerotest-lab/technical-mobile",
  ].map((section) =>
    available.find(
      (row) =>
        row.section_id === section ||
        row.source_id + "/" + row.section_id === section,
    )!,
  );
  const verified = await resolver(actual, async () => sources)(
    {
      locale: "pt-BR",
      citations: evidence.map((row) => ({
        chunkVersionId: row.chunk_version_id,
      })),
    },
    evidence,
  );
  expect(verified.errors).toEqual([]);
  const [chegg, help, skills, summary, museum, flight, catalog, twin, mobile] =
    verified.citations;
  const vocabulary = claimVocabulary(sources);
  function check(answer: string, ...citations: typeof verified.citations) {
    return expect.soft(
      answerSupportFailure(answer, citations, evidence, vocabulary),
      answer,
    );
  }
  const comparison =
    "MuseumLens AI uses cosine ranking. Digital Twin checks the query embedding.";
  // Illustrative drafts only. Contributions and stack membership stay separate.
  for (const draft of [
    "Na Chegg, Next.js fazia parte da stack. Ruy desenvolveu interfaces de avaliação com IA. Na Help Lightning, orientou desenvolvedores juniores.",
    "In Chegg, Ruy ha sviluppato interfacce per le valutazioni basate sull’IA. In Help Lightning ha ottimizzato componenti esistenti e affiancato sviluppatori junior.",
    "In Chegg, Next.js faceva parte dello stack. Ruy ha sviluppato interfacce di valutazione basate sull’IA. In Help Lightning ha affiancato sviluppatori junior.",
    "Chegg used Next.js. Ruy developed interfaces for AI assessments. At Help Lightning he mentored junior developers.",
  ]) {
    check(draft, chegg, help).toBeUndefined();
    check(draft, chegg).toBe("missing_cv_support");
  }
  check(comparison, catalog, twin).toBeUndefined();
  check(comparison, twin).toBe("missing_project_support");
  check(comparison, catalog).toBe("missing_project_support");
  check("MuseumLens AI uses TypeScript.", catalog, twin).toBe(
    "missing_project_support",
  );
  check(
    "Na Help Lightning, orientou desenvolvedores juniores.",
    help,
  ).toBeUndefined();
  check("Na Help Lightning, orientou desenvolvedores juniores.", chegg).toBe(
    "missing_cv_support",
  );
  for (const claim of [
    "AeroTest Lab limits roll to ±32° and pitch to ±10°.",
    "A inclinação define os alvos de rolagem (até ±32°) e arfagem (até ±10°).",
    "Os limites são ±32° de rolagem e ±10° de arfagem.",
    "Rollio ±32 gradi, beccheggio ±10 gradi.",
    "Pitch ±10.0°, roll ±32,0°.",
    "Roll rate is ±6°/s.",
  ])
    check(claim, mobile, flight).toBeUndefined();
  for (const claim of [
    "AeroTest Lab limits roll to ±36° and pitch to ±10°.",
    "A inclinação define os alvos de rolagem (até ±36°) e arfagem (até ±10°).",
    "A inclinação define os alvos de rolagem (até ±32°) e arfagem (até ±12°).",
    "Roll ±10°, pitch ±32°.",
    "O limite é ±36° de rolagem.",
    "Il limite è ±12° di beccheggio.",
  ])
    check(claim, mobile, flight).toBe("missing_project_support");
  for (const claim of [
    "Na Chegg, usou Next.js.",
    "Trabalhou na Chegg com Next.js.",
    "Presso Chegg ha usato Next.js.",
    "Ha lavorato per Chegg con Next.js.",
    "At Chegg he used Next.js.",
    "He used Next.js at Chegg.",
  ]) {
    check(claim, chegg).toBeUndefined();
    for (const wrong of [skills, summary, help, museum])
      check(claim, wrong).toBe("missing_cv_support");
  }
  for (const claim of [
    "At Chegg he used the Next.js App Router.",
    "At Chegg client components handle search.",
    "Na Chegg implementou o app router do Next.js.",
    "Ha usato App Router presso Chegg.",
    "He worked at Chegg as a Product Manager.",
    "He worked as a Junior Software Engineer at Chegg.",
    "Trabalhou na Chegg de 2020 a 2025.",
    "Ha lavorato presso Chegg da gennaio 2023 a dicembre 2025.",
    "He currently works at Chegg.",
    "He never worked at Chegg.",
    "Ele não trabalhou na Chegg.",
    "Non ha lavorato per Chegg.",
    "He worked at Unlisted Company.",
    "He used Next.js at Chegg and the sources do not confirm dates. At Chegg he used C++.",
  ])
    check(claim, chegg, museum).toBe("missing_cv_support");
  for (const claim of [
    "He worked at Chegg as a Senior Software Engineer from 2023 to 2025.",
    "Na Chegg foi engenheiro de software sênior de setembro de 2023 a dezembro de 2025.",
    "Presso Chegg ha usato Next.js e nel progetto MuseumLens AI ha usato App Router.",
    "At Chegg he modernized frontend components. MuseumLens AI uses Next.js App Router.",
  ])
    check(claim, chegg, museum).toBeUndefined();
  check(
    "At Chegg he used Next.js and at Help Lightning he used SCSS.",
    chegg,
    help,
  ).toBeUndefined();
  check("At Chegg he used Next.js App Router.", chegg).toBe(
    "missing_cv_support",
  );
  check(
    "At Help Lightning he mentored junior developers.",
    help,
  ).toBeUndefined();
  for (const claim of [
    "At Chegg he used SCSS and at Help Lightning he used Next.js.",
    "He used Next.js at Chegg and Help Lightning.",
    "At Chegg he mentored junior developers.",
    "Na Help Lightning usou Next.js.",
  ])
    check(claim, chegg, help).toBe("missing_cv_support");
  for (const claim of [
    "He has experience with C# through the independent project AeroTest Lab.",
    "Trabalhou no projeto independente AeroTest Lab. Não há evidência de uso profissional.",
    "O AeroTest Lab usa C#, mas as fontes nao comprovam experiencia profissional.",
    "AeroTest Lab usa C#. Le fonti non confermano un'esperienza professionale.",
    "AeroTest Lab uses C#. The evidence does not establish employment.",
  ])
    check(claim, flight).toBeUndefined();
  check("He has professional experience with C#.", flight, chegg).toBe(
    "missing_cv_support",
  );
  check("He worked for AeroTest Lab.", flight).toBe("missing_cv_support");
  check("Na Chegg usou C# e as fontes não confirmam datas.", flight).toBe(
    "missing_cv_support",
  );
  check("He was a software engineer.", summary).toBe("missing_cv_support");
  check("The CV lists Next.js as a skill.", skills).toBeUndefined();
  check("He built MuseumLens AI.", flight).toBe("missing_project_support");
  check("AeroTest Lab uses the Next.js App Router.", flight, museum).toBe(
    "missing_project_support",
  );
  check("MuseumLens AI uses SCSS.", help, museum).toBe(
    "missing_project_support",
  );
  check("He used Next.js at Chegg. MuseumLens AI uses App Router.", chegg).toBe(
    "missing_project_support",
  );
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
it("keeps academic facts separate from employment, project and course instructions", () => {
  const degree = rows(actual).find(
    (row) => row.section_id === "education-master-physics",
  )!;
  const request = prompt(
    {
      locale: "pt-BR",
      message: "Qual é a formação acadêmica?",
      conversation: [],
    },
    [degree],
  );
  expect(request.system).toContain(
    "Distinguish study, skills, jobs and projects",
  );
  expect(request.system).not.toMatch(
    /lead with relevant employment|For named projects|Syllabi/,
  );
  expect(request.messages[0].text).toContain("UNICAMP");
});

// D135 retained the aggregate sizes, not the original order. RAG-01 uses
// the measured candidate order with a synthetic question and local row IDs.
const reactSections = [
  "skills-frontend",
  "experience-chegg",
  "experience-help-lightning",
  "experience-rsp-technology-do-brasil",
];
it.each([
  ...locales.map((locale) => ({
    label: "D135 React",
    locale,
    message:
      "What does Ruy's published CV say about his professional experience with React?",
    sections: reactSections,
    expectedRanks: [2, 3, 4, 1],
  })),
  {
    label: "RAG-01 technology experience",
    locale: "pt-BR",
    message: "Qual é a experiência com Next.js?",
    sections: [
      "skills-frontend",
      "project-museumlens-ai/technical-frontend",
      "summary",
      "experience-chegg",
      "experience-rsp-technology-do-brasil",
      "project-museumlens-ai/technical-architecture",
      "project-digital-twin/technical-architecture",
      "experience-avatria",
    ],
    expectedRanks: [4, 1, 2, 3],
  },
  {
    label: "RAG-01 project-only technology experience",
    locale: "en-US",
    message: "What experience is documented with C# and .NET?",
    sections: [
      "skills-frontend",
      "project-aerotest-lab/technical-flight",
      "experience-chegg",
      "project-aerotest-lab/technical-architecture",
      "project-aerotest-lab/technical-concurrency",
    ],
    expectedRanks: [2, 4, 5],
  },
  {
    label: "RAG-03 named implementation",
    locale: "it-IT",
    message: "Come gestisce i ritardi AeroTest Lab?",
    sections: [
      "project-aerotest-lab/technical-concurrency",
      "experience-chegg",
      "project-aerotest-lab/technical-flight",
      "project-aerotest-lab/technical-architecture",
    ],
    expectedRanks: [1, 3, 4],
  },
  {
    label: "RAG-01 comparison with only one chunk per source",
    locale: "pt-BR",
    message: "Compare Digital Twin e MuseumLens AI.",
    sections: [
      "project-museumlens-ai/technical-frontend",
      "experience-chegg",
      "project-digital-twin/technical-architecture",
    ],
    expectedRanks: [1, 3],
  },
  {
    label: "RAG-01 project comparison",
    locale: "it-IT",
    message: "Confronta Digital Twin e MuseumLens AI.",
    sections: [
      "skills-frontend",
      "project-museumlens-ai/technical-frontend",
      "project-museumlens-ai/technical-architecture",
      "experience-chegg",
      "project-digital-twin/technical-architecture",
      "project-digital-twin/technical-decisions",
    ],
    expectedRanks: [2, 5, 3, 6],
  },
] as const)(
  "$locale: $label preserves complete priority evidence through reduction",
  async ({ locale, sections, message, expectedRanks }) => {
    const available = rows(actual);
    const evidence = sections.map((section, i) => ({
      ...available.find(
        (r) =>
          r.section_id === section ||
          r.source_id + "/" + r.section_id === section,
      )!,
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
    const payload = { message, locale, conversation: [] };
    const count = vi.fn(async (request: LLMRequest): Promise<number> => {
      const selected: { id: string; text: string }[] = JSON.parse(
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
      const expected = expectedRanks.slice(
        0,
        count.mock.calls.length === 1 ? expectedRanks.length : -1,
      );
      const retained = expected.map((rank) => evidence[rank - 1]);
      expect(request.system).toContain("Reply in " + locale);
      expect(request.system).toContain("up to 80 words of plain text");
      expect(request.system).toContain(
        "only supplied IDs directly supporting each claim",
      );
      expect(request.system).toContain(
        "A stack alone cannot establish tasks or techniques",
      );
      expect(request.system.includes("lead with relevant employment")).toBe(
        retained.some((row) => row.evidence_kind === "employment"),
      );
      expect(
        request.system.includes("For named projects focus on mechanisms"),
      ).toBe(retained.some((row) => row.source_type === "project"));
      if (retained.some((row) => row.source_type === "project")) {
        expect(request.system).toContain("independent work, never employment");
        expect(request.system).toContain("supported differences");
        expect(request.system).toContain("partial comparisons");
      }
      expect(selected.map((d) => d.id)).toEqual(
        expected.map((_, i) => "e" + (i + 1)),
      );
      expect(selected.map((d) => d.text)).toEqual(
        expected.map((rank) => evidence[rank - 1].metadata.chunk.body),
      );
      // Simulated overflow exercises both paths and stops before generation.
      return 4097;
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
    expect(count).toHaveBeenCalledTimes(2);
    expect(stream).not.toHaveBeenCalled();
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

import { selectEvidence } from "../../lib/rag/evidence-selection";
it("RAG-06 keeps degree, job, course and project support tied to the final IDs", async () => {
  const sources = await resolvePublicSources(process.cwd());
  const vocabulary = claimVocabulary(sources);
  const all = rows(actual);
  const at = (section: string, source?: string) =>
    all.find(
      (r) => r.section_id === section && (!source || r.source_id === source),
    )!;
  const master = at("education-master-physics"),
    bachelor = at("education-bachelor-physics");
  const job = at("experience-chegg"),
    summary = at("summary"),
    project = at("technical-architecture", "project-aerotest-lab"),
    flight = at("technical-flight", "project-aerotest-lab"),
    store = at("technical-storage", "project-aerotest-lab");
  const syllabus = all.find((r) => r.evidence_kind === "syllabus")!;
  const progress = all.find(
    (r) =>
      r.evidence_kind === "learning_progress" &&
      r.metadata.chunk.attribution.source_type === "course" &&
      r.metadata.chunk.attribution.module_status === "completed",
  )!;
  const generation = at("technical-generation", "project-museumlens-ai");
  const candidates = [
    master,
    bachelor,
    job,
    summary,
    project,
    store,
    syllabus,
    progress,
    generation,
    flight,
  ];
  const resolved = await resolver(actual, async () => sources)(
    {
      locale: "it-IT",
      citations: candidates.map((r) => ({
        chunkVersionId: r.chunk_version_id,
        excerpt: r.metadata.chunk.body,
      })),
    },
    candidates,
  );
  expect(resolved.errors).toEqual([]);
  const check = (text: string, ...refs: RetrievedEvidence[]) =>
    answerSupportFailure(
      text,
      refs.map((r) => resolved.citations[candidates.indexOf(r)]),
      candidates,
      vocabulary,
    );
  expect(master.metadata.chunk.body).toEqual(bachelor.metadata.chunk.body);
  expect(resolved.citations[0].href).not.toEqual(resolved.citations[1].href);
  for (const degree of [
    "He earned a master's degree in physics.",
    "Ele tem mestrado em Física.",
    "Ha una laurea magistrale in fisica.",
  ]) {
    expect(check(degree, master)).toBeUndefined();
    expect(check(degree, bachelor)).toBe("missing_cv_support");
    expect(check(degree, summary, project)).toBe("missing_cv_support");
  }
  expect(check("He has a bachelor's and a master's degree.", master)).toBe(
    "missing_cv_support",
  );
  expect(
    check("He has a bachelor's and a master's degree.", master, bachelor),
  ).toBeUndefined();
  expect(check("The module is completed.", progress)).toBeUndefined();
  expect(check("The course is completed.", syllabus, store)).toBe(
    "missing_completion_support",
  );
  expect(check("He completed it.", syllabus, store)).toBe(
    "missing_completion_support",
  );
  expect(
    check("Il test può essere completato senza salvare il rapporto.", store),
  ).toBeUndefined();
  expect(
    check("Ele usou a Responses API na Chegg.", job, syllabus, generation),
  ).toBe("missing_cv_support");
  for (const claim of [
    "He has ten years of Next.js experience.",
    "Tem dez anos de experiência com Next.js.",
    "Ha dieci anni di esperienza con Next.js.",
  ]) {
    expect(check(claim, job, summary)).toBe("missing_cv_support");
  }
  expect(
    check(
      "AeroTest Lab uses .NET. The evidence does not establish paid employment.",
      project,
    ),
  ).toBeUndefined();
  expect(check("AeroTest Lab was a paid job.", project)).toBe(
    "missing_cv_support",
  );
  expect(check("AeroTest Lab was a paid job.", project, job)).toBe(
    "missing_cv_support",
  );
  expect(check("AeroTest Lab uses C# and .NET.", project)).toBe(
    "missing_project_support",
  );
  expect(check("He wrote the model in C#.", project)).toBe(
    "missing_project_support",
  );
  expect(check("He wrote the model in C#.", flight)).toBeUndefined();
  expect(
    check("AeroTest Lab uses C# and .NET.", project, flight),
  ).toBeUndefined();
  expect(
    selectEvidence(
      "Qual API o Ruy usou nas interfaces de avaliação com IA da Chegg e como era a troca de mensagens?",
      [generation, syllabus, progress],
      sources,
    ),
  ).toEqual([]);
  const mixed = [
    at("experience-rsp-technology-do-brasil"),
    project,
    at("experience-help-lightning"),
    at("experience-avatria"),
    job,
    syllabus,
    at("technical-frontend", "project-museumlens-ai"),
    at("technical-architecture", "project-digital-twin"),
  ];
  expect(
    selectEvidence(
      "What did Ruy actually build with C# and .NET, and was it part of a paid job?",
      mixed,
      sources,
    ),
  ).toEqual([project]);
  expect(
    selectEvidence(
      "What did Ruy build with C# and .NET in a paid job?",
      mixed,
      sources,
    ),
  ).toEqual([]);
}, 60000);

it("RAG-08 reuses one query and only packs newly supported tools from the scoped RPC", async () => {
  const sources = await resolvePublicSources(process.cwd());
  const all = rows(actual);
  const project = "project-aerotest-lab";
  const section = (id: string) =>
    all.find((r) => r.source_id === project && r.section_id === id)!;
  const architecture = section("technical-architecture");
  const flight = section("technical-flight");
  const initial = [
    all.find(
      (row) => row.section_id === "experience-rsp-technology-do-brasil",
    )!,
    architecture,
    ...all.filter((r) => r.source_type === "course").slice(0, 6),
  ];
  const fingerprint = actual.release.manifest.embedding_fingerprint;
  const payload = {
    message: "What did he build with C# and .NET, and was it paid work?",
    locale: "en-US",
  };
  const raw = (list: RetrievedEvidence[]) =>
    list.map(({ rank, ...row }, i) => {
      expect(rank).toBeGreaterThan(0);
      return { ...row, distance: i / 100 };
    });
  const embedQuery = vi.fn(async () => ({
    embedding_fingerprint: fingerprint,
    vector: Array(1024).fill(0.01),
  }));
  const count = vi.fn(async (request: LLMRequest) => {
    const data = JSON.parse(
      request.messages
        .at(-1)!
        .text.split("EVIDENCE_JSON\n")[1]
        .split("\nEND_EVIDENCE_JSON")[0],
    );
    expect(data.map((r: { text: string }) => r.text)).toEqual(
      (count.mock.calls.length === 1
        ? [architecture, flight]
        : [architecture]
      ).map((r) => r.metadata.chunk.body),
    );
    return 4097;
  });
  const stream = vi.fn(async function* () {
    throw Error("Unexpected generation");
  });
  const list = raw([architecture, section("technical-storage"), flight]);
  list[0].distance = initial.indexOf(architecture) / 100;
  list[1].distance = 0.08;
  list[2].distance = 0.09;
  const rpc = vi
    .fn<import("../../lib/rag/types").RetrievalRpc["retrieveChunks"]>()
    .mockResolvedValueOnce(raw(initial))
    .mockResolvedValueOnce(list);
  const run = createDevelopmentAnswerGenerator({
    release: actual.release,
    retrieval: { releaseId: actual.release.release_id, fingerprint },
    rpc: { retrieveChunks: rpc },
    citations: { loadSources: async () => sources, loadCv: getPublicCv },
    createQueryProvider: () => ({ fingerprint, embedQuery }),
    boundary: {
      environment: "test",
      config: mvpBoundaryConfig({
        maxInputTokens: 4096,
        maxContextTokens: 4096,
      }),
      identitySecret: "synthetic-offline-search-secret-at-least-32",
      limiter: createDevelopmentLimiter("test"),
      provider: { model: "synthetic", stream },
      providerMaxOutputTokens: 1024,
      countGenerationInput: count,
    },
  });
  await expect(run(payload, "192.0.2.1")).rejects.toThrow("token_limit");
  expect(embedQuery).toHaveBeenCalledTimes(1);
  expect(rpc).toHaveBeenCalledTimes(2);
  const [[base, signal], [scoped, secondSignal]] = rpc.mock.calls;
  expect(base.match_count).toBe(8);
  expect(scoped).toEqual({
    ...base,
    match_count: 20,
    filters: { source_id: project, evidence_kind: "project_technical" },
  });
  expect(secondSignal).toBe(signal);
  expect(count).toHaveBeenCalledTimes(2);
  expect(stream).not.toHaveBeenCalled();

  for (const invalid of [
    { ...list[2], release_id: "0".repeat(64) },
    { ...list[2], document_id: initial[0].document_id },
    raw([initial[0]])[0],
  ]) {
    rpc.mockResolvedValueOnce(raw(initial)).mockResolvedValueOnce([invalid]);
    await expect(run(payload, "192.0.2.2")).rejects.toThrow("provider_failure");
  }
  const cancel = new AbortController();
  rpc.mockResolvedValueOnce(raw(initial)).mockImplementationOnce(async () => {
    cancel.abort();
    return list;
  });
  await expect(run(payload, "192.0.2.3", cancel.signal)).rejects.toThrow(
    "cancelled",
  );
  expect(count).toHaveBeenCalledTimes(2);
  expect(stream).not.toHaveBeenCalled();
}, 60000);
