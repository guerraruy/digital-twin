import { describe, expect, it } from "vitest";
import { answerSupportFailure } from "../../lib/rag/answer-policy";
import type { Citation } from "../../lib/rag/citation-schema";
import type { RetrievedEvidence } from "../../lib/rag/types";
import technicalDraft from "../fixtures/chat/employment-technical-draft.json";

const projectEvidence = {
  source_type: "project",
  evidence_kind: "project_technical",
  chunk_version_id: "00000000-0000-4000-8000-000000000001",
} as const;
const cvEvidence = {
  source_type: "cv",
  evidence_kind: "employment",
  chunk_version_id: "00000000-0000-4000-8000-000000000002",
} as const;
const retrieved = [projectEvidence, cvEvidence] as RetrievedEvidence[];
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
