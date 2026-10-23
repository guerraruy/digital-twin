import "next/dist/compiled/server-only/index.js";
import { createHash } from "node:crypto";
import { z } from "zod";
import spaceContract from "../../contracts/embedding-space.schema.json";
import configContract from "../../contracts/embedding-config.schema.json";
import { canonicalJson } from "../cv/normalize";
import { digestSchema, RetrievalError, vectorSchema } from "../rag/types";

export interface QueryEmbeddingProvider {
  readonly fingerprint: string;
  embedQuery(
    text: string,
    signal?: AbortSignal,
  ): Promise<{ embedding_fingerprint: string; vector: number[] }>;
}
export const queryVectorSchema = z.strictObject({
  embedding_fingerprint: digestSchema,
  vector: vectorSchema,
});
export function embeddingFingerprint(space: unknown): string {
  const parsed = z
    .fromJSONSchema(spaceContract as Parameters<typeof z.fromJSONSchema>[0])
    .safeParse(space);
  if (!parsed.success) throw new RetrievalError("invalid_configuration");
  return createHash("sha256")
    .update(
      canonicalJson({ domain: "embedding-space-v1", payload: parsed.data }),
    )
    .digest("hex");
}
export function validateEmbeddingConfig(input: unknown) {
  if (
    !z
      .fromJSONSchema(configContract as Parameters<typeof z.fromJSONSchema>[0])
      .safeParse(input).success
  )
    throw new RetrievalError("invalid_configuration");
}
