import { z } from "zod";

export const answerEvidenceIdSchema = z.string().regex(/^e[1-8]$/);

/** Internal model output. An empty answer and empty references signal refusal. */
export const answerDraftSchema = z.strictObject({
  answer: z.string().max(32768),
  evidenceIds: z.array(answerEvidenceIdSchema).max(8),
});
