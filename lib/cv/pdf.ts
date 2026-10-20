import { createHash } from "node:crypto";
import { z } from "zod";
import { canonicalJson } from "./normalize.ts";
import { hashSchema } from "./translation-schema.ts";

export const pdfLocales = ["en-US", "it-IT", "pt-BR"] as const;
export const pdfLocaleSchema = z.enum(pdfLocales);
export type PdfLocale = z.infer<typeof pdfLocaleSchema>;
export const ownedPdfName =
  /^ruy-guerra-cv-(en-US|it-IT|pt-BR)-[a-f0-9]{16}\.pdf$/;
const positiveInteger = z.number().int().positive();
export const pdfInputSchema = z.strictObject({
  sourceHash: hashSchema,
  locale: pdfLocaleSchema,
  translationHash: hashSchema,
  printTemplateVersion: positiveInteger,
});
export type PdfInput = z.infer<typeof pdfInputSchema>;

export function pdfInputHash(input: PdfInput): string {
  return createHash("sha256")
    .update(canonicalJson(pdfInputSchema.parse(input)), "utf8")
    .digest("hex");
}

export function pdfFilename(input: PdfInput): string {
  const valid = pdfInputSchema.parse(input);
  return `ruy-guerra-cv-${valid.locale}-${pdfInputHash(valid).slice(0, 16)}.pdf`;
}

export const rendererSchema = z.strictObject({
  name: z.literal("playwright-core"),
  version: z.literal("1.64.1"),
  browserVersion: z.literal("156.0.8078.4"),
  browserRevision: z.literal("1248"),
  platform: z.enum(["darwin-x64", "darwin-arm64", "linux-x64", "linux-arm64"]),
});
export type PdfRenderer = z.infer<typeof rendererSchema>;
export const pdfEntrySchema = pdfInputSchema.extend({
  inputHash: hashSchema,
  filename: z.string().regex(ownedPdfName),
  url: z
    .string()
    .regex(/^\/cv\/ruy-guerra-cv-(en-US|it-IT|pt-BR)-[a-f0-9]{16}\.pdf$/),
  artifactSha256: hashSchema,
  byteLength: positiveInteger.max(20 * 1024 * 1024),
  pageCount: positiveInteger.max(100),
  renderer: rendererSchema,
});
export type PdfEntry = z.infer<typeof pdfEntrySchema>;
export const pdfManifestSchema = z.strictObject({
  schemaVersion: z.literal(1),
  canonicalJsonVersion: z.literal(1),
  hashAlgorithm: z.literal("sha256"),
  filenameHashLength: z.literal(16),
  locales: z.strictObject({
    "en-US": pdfEntrySchema,
    "it-IT": pdfEntrySchema,
    "pt-BR": pdfEntrySchema,
  }),
});
export type PdfManifest = z.infer<typeof pdfManifestSchema>;

/** Structural parsing is followed by identity/equality checks, never path joining from a URL. */
export function parsePdfManifest(input: unknown): PdfManifest {
  const manifest = pdfManifestSchema.parse(input);
  for (const locale of pdfLocales) {
    const entry = manifest.locales[locale];
    if (
      entry.locale !== locale ||
      entry.inputHash !== pdfInputHash(inputOf(entry)) ||
      entry.filename !== pdfFilename(inputOf(entry)) ||
      entry.url !== `/cv/${entry.filename}`
    )
      throw new Error("PDF manifest identity mismatch");
  }
  return manifest;
}

export function inputOf(entry: PdfInput): PdfInput {
  return {
    sourceHash: entry.sourceHash,
    locale: entry.locale,
    translationHash: entry.translationHash,
    printTemplateVersion: entry.printTemplateVersion,
  };
}

export function makePdfManifest(entries: PdfEntry[]): PdfManifest {
  if (entries.length !== 3 || new Set(entries.map((e) => e.locale)).size !== 3)
    throw new Error("PDF manifest requires exactly three locales");
  return parsePdfManifest({
    schemaVersion: 1,
    canonicalJsonVersion: 1,
    hashAlgorithm: "sha256",
    filenameHashLength: 16,
    locales: Object.fromEntries(entries.map((entry) => [entry.locale, entry])),
  });
}

export function pdfManifestJsonSchema() {
  return {
    ...z.toJSONSchema(pdfManifestSchema, { target: "draft-2020-12" }),
    $id: "urn:digital-twin:pdf-manifest:1",
    title: "Generated public CV PDF manifest v1",
    description:
      "Structure only. Semantic validation additionally enforces input hashes, locale/name/URL equality, approved current inputs and valid local A4 artifacts. Not publication authority.",
  };
}
