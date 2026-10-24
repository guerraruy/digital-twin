import { z } from "zod";
import { locales } from "../../i18n/routing";
import { citationSchema } from "./citation-schema";
import { digestSchema } from "./types";

/** Specification Section 10 response, reusing the accepted M1-10 citation contract. */
export const chatResponseSchema = z.strictObject({
  answer: z
    .string()
    .min(1)
    .max(32768)
    .refine((s) => !!s.trim()),
  locale: z.enum(locales),
  citations: z.array(citationSchema).max(8),
  corpusReleaseId: digestSchema,
  requestId: z.uuid(),
});
export type ChatResponse = z.infer<typeof chatResponseSchema>;
