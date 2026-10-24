import "next/dist/compiled/server-only/index.js";
import { z } from "zod";
import { canonicalJson } from "../cv/normalize";
import { questionSchema, RetrievalError, vectorSchema } from "../rag/types";
import {
  embeddingFingerprint,
  validateEmbeddingConfig,
  type QueryEmbeddingProvider,
} from "./embedding-provider";
import { postJson } from "./http";

/** Query-only runtime adapter. Document groups and index writes remain Python-owned. */
export function createVoyageProvider(options: {
  space: unknown;
  apiKey: string;
  fetcher?: typeof fetch;
  /** Request-local aggregate metering only; never pass text or keys to observers. */
  onUsage?: (usage: { inputTokens: number }) => void;
}): QueryEmbeddingProvider {
  validateEmbeddingConfig({});
  const fingerprint = embeddingFingerprint(options.space);
  const key = options.apiKey;
  if (!/^[\x21-\x7e]{1,4096}$/.test(key))
    throw new RetrievalError("invalid_configuration");
  const fetcher = options.fetcher ?? fetch;
  const schema = z.object({
    model: z.literal("voyage-context-4"),
    usage: z.strictObject({
      total_tokens: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    }),
    data: z
      .array(
        z.object({
          index: z.literal(0),
          data: z
            .array(
              z.object({
                index: z.literal(0),
                embedding: vectorSchema,
                text: z.string().optional(),
              }),
            )
            .length(1),
        }),
      )
      .length(1),
  });
  return {
    fingerprint,
    async embedQuery(input, signal) {
      if (!questionSchema.safeParse(input).success)
        throw new RetrievalError("invalid_input");
      const text: string = JSON.parse(canonicalJson(input));
      try {
        const raw = await postJson(
          fetcher,
          "https://api.voyageai.com/v1/contextualizedembeddings",
          { Authorization: `Bearer ${key}` },
          {
            inputs: [[text]],
            model: "voyage-context-4",
            input_type: "query",
            output_dimension: 1024,
            output_dtype: "float",
            enable_auto_chunking: false,
          },
          signal,
        );
        const validated = schema.parse(raw);
        const result = validated.data[0].data[0];
        if (result.text !== undefined && result.text !== text)
          throw new Error("Text mismatch");
        options.onUsage?.({ inputTokens: validated.usage.total_tokens });
        return { embedding_fingerprint: fingerprint, vector: result.embedding };
      } catch {
        throw new RetrievalError("embedding_failure");
      }
    },
  };
}
