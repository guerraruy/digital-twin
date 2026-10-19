import { createHash } from "node:crypto";
import { cvContentSchema, type CvContent, type CvDocument } from "./schema.ts";

/** Canonical JSON v1: sorted object keys, source-ordered arrays, NFC and LF strings. */
export function canonicalJson(value: unknown): string {
  if (typeof value === "string") {
    return JSON.stringify(value.replace(/\r\n?/g, "\n").normalize("NFC"));
  }
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const object = value as Record<string, unknown>;
    return `{${Object.keys(object)
      .filter((key) => object[key] !== undefined)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonicalJson(object[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

/** Bundle sourceHash must copy this hash; never hash the enclosing bundle or corpus. */
export function normalizeCv(content: CvContent): CvDocument {
  const json = canonicalJson(cvContentSchema.parse(content));
  return {
    ...(JSON.parse(json) as CvContent),
    contentHash: createHash("sha256").update(json, "utf8").digest("hex"),
  };
}
