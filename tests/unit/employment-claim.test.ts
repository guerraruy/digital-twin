import { describe, expect, it } from "vitest";
import { answerSupportFailure } from "../../lib/rag/answer-policy";
import type { Citation } from "../../lib/rag/citation-schema";
import type { RetrievedEvidence } from "../../lib/rag/types";
import technicalDraft from "../fixtures/chat/employment-technical-draft.json";

const projectEvidence = {
  source_type: "project",
  evidence_kind: "project_technical",
  metadata: {
    chunk: {
      body: technicalDraft.answer,
      attribution: { source_type: "project", project_title: "Digital Twin" },
    },
  },
  chunk_version_id: "00000000-0000-4000-8000-000000000001",
} as const;
const cvEvidence = {
  source_type: "cv",
  evidence_kind: "employment",
  metadata: {
    chunk: {
      body: "React development.",
      attribution: {
        source_type: "cv",
        employment: {
          company: "Synthetic Company",
          role: "Software Engineer",
          start: "2012-01",
          end: "2023-12",
        },
      },
    },
  },
  chunk_version_id: "00000000-0000-4000-8000-000000000002",
} as const;
const retrieved = [
  projectEvidence,
  cvEvidence,
] as unknown as RetrievedEvidence[];
const projectCitation = {
  chunkVersionId: projectEvidence.chunk_version_id,
} as Citation;
const cvCitation = { chunkVersionId: cvEvidence.chunk_version_id } as Citation;

describe("draft employment evidence", () => {
  it("accepts the exact rejected technical draft with its project citation", () => {
    expect(technicalDraft.evidenceIds).toEqual(["e1"]);
    expect(
      answerSupportFailure(technicalDraft.answer, [projectCitation], retrieved),
    ).toBeUndefined();
  });

  it.each([
    "The worker performs background work before the next database job.",
    "The handler employs a cache and works at runtime with a pinned corpus.",
    "The reader experiences a timeout while parsing a response.",
    "Il lavoro di indicizzazione precede la promozione.",
    "O trabalho de indexação precede a promoção.",
  ])("allows technical statements backed by project evidence: %s", (answer) => {
    expect(
      answerSupportFailure(answer, [projectCitation], retrieved),
    ).toBeUndefined();
  });

  it.each([
    "She worked at Synthetic Company.",
    "He works as a software engineer.",
    "She worked for the same company for five years.",
    "His professional experience includes React development.",
    "He has 10 years of experience in frontend engineering.",
    "Ha lavorato presso Synthetic Company.",
    "Trabalhou como engenheira de software.",
    "A experiência profissional inclui React.",
    "Uso profissional de React.",
    "Uso professionale di React.",
    "Professional use of React.",
  ])(
    "requires a cited CV fragment for a recognized employment claim: %s",
    (answer) => {
      expect(answerSupportFailure(answer, [projectCitation], retrieved)).toBe(
        "missing_cv_support",
      );
      expect(
        answerSupportFailure(answer, [cvCitation], retrieved),
      ).toBeUndefined();
    },
  );
});

it("discounts only the project title, never another occurrence of a technique", () => {
  const subject = {
    ...projectEvidence,
    metadata: {
      chunk: {
        body: "Catalog search.",
        attribution: { source_type: "project", project_title: "OpenMap SQL" },
      },
    },
  };
  const other = {
    ...projectEvidence,
    chunk_version_id: cvEvidence.chunk_version_id,
    metadata: {
      chunk: {
        body: "Compares OpenMap SQL with a SQL implementation.",
        attribution: { source_type: "project", project_title: "Other" },
      },
    },
  };
  const check = (text: string) =>
    answerSupportFailure(text, [projectCitation, cvCitation], [
      subject,
      other,
    ] as unknown as RetrievedEvidence[]);
  expect(check("OpenMap SQL offers catalog search.")).toBeUndefined();
  expect(check("OpenMap SQL implements SQL.")).toBe("missing_project_support");
});

it("checks only unambiguous directly cited bounds for the same project and axis", () => {
  const project = (title: string, body: string, id: string) =>
    ({
      ...projectEvidence,
      chunk_version_id: id,
      metadata: {
        chunk: {
          body,
          attribution: { source_type: "project", project_title: title },
        },
      },
    }) as unknown as RetrievedEvidence;
  const a = project("Atlas", "Pitch ±8°.", projectCitation.chunkVersionId);
  const b = project("Beacon", "Pitch ±12°.", cvCitation.chunkVersionId);
  const both = [projectCitation, cvCitation];
  expect(
    answerSupportFailure("Atlas limits pitch to ±12°.", both, [a, b]),
  ).toBe("missing_project_support");
  expect(
    answerSupportFailure("Beacon limits pitch to ±12°.", both, [a, b]),
  ).toBeUndefined();
  expect(
    answerSupportFailure("Roll ±12°.", [projectCitation], [a, b]),
  ).toBeUndefined();
  const mode = project("Atlas", "Pitch ±12°.", cvCitation.chunkVersionId);
  expect(
    answerSupportFailure("Pitch ±12°.", [projectCitation], [a, mode]),
  ).toBe("missing_project_support");
  expect(answerSupportFailure("Pitch ±12°.", both, [a, mode])).toBeUndefined();
});

describe("employment and project boundaries", () => {
  it.each([
    "Digital Twin is an independent project. The sources do not establish paid employment.",
    "Digital Twin é um projeto independente. Não há registro de emprego.",
    "Digital Twin è un progetto personale. Non risulta un lavoro retribuito.",
  ])("permits project facts with a qualified gap: %s", (text) => {
    expect(
      answerSupportFailure(text, [projectCitation], retrieved),
    ).toBeUndefined();
  });
  it.each([
    "It was a paid job.",
    "Foi trabalho remunerado.",
    "Era un lavoro retribuito.",
    "He never worked with this in a paid role.",
  ])("blocks unsupported employment: %s", (text) => {
    expect(answerSupportFailure(text, [projectCitation], retrieved)).toBe(
      "missing_cv_support",
    );
  });
  it.each([
    "The test completed without saving the report.",
    "O teste foi concluído sem salvar o relatório.",
    "Il test è stato completato ma il rapporto non è stato salvato.",
  ])("recognizes technical completion: %s", (text) => {
    expect(
      answerSupportFailure(text, [projectCitation], retrieved),
    ).toBeUndefined();
  });
  it.each([
    "He completed the course.",
    "Concluiu o curso.",
    "Ha completato il modulo.",
  ])("still requires published learning progress: %s", (text) => {
    expect(answerSupportFailure(text, [projectCitation], retrieved)).toBe(
      "missing_completion_support",
    );
  });
});
