import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";
import releaseContract from "../../contracts/corpus-release.schema.json";
import { locales, type Locale } from "../../i18n/routing";
import { courseAnchorIds, cvAnchorIds } from "../content/anchors";
import { canonicalJson } from "../cv/normalize";
import { getPublicCv } from "../cv/public";
import type { CvContent } from "../cv/schema";
import {
  isPublicApproved,
  resolvePublicSources,
  type PublicSource,
} from "./manifest";
import { citationSchema, type Citation } from "./citation-schema";
import {
  retrievalConfigSchema,
  type RetrievalConfig,
  type RetrievedEvidence,
} from "./types";

type ReleaseDocument = {
  source: { id: string; source_type: string; path: string };
  revision: {
    source_id: string;
    source_type: string;
    source_path: string;
    source_locale: string;
    document_revision: string;
    document_content_hash: string;
    raw_source_hash: string;
    parser_fingerprint: string;
  };
  chunks: { chunk_key: string; descriptor_hash: string }[];
};
const requestSchema = z.strictObject({
  locale: z.enum(locales),
  citations: z
    .array(
      z.strictObject({
        chunkVersionId: z.uuid(),
        excerpt: z
          .string()
          .min(1)
          .max(12000)
          .refine((value) => value.trim().length > 0)
          .optional(),
      }),
    )
    .max(20),
});
export type CitationErrorCode =
  | "invalid_input"
  | "not_retrieved"
  | "invalid_evidence"
  | "source_unavailable"
  | "revision_mismatch"
  | "anchor_missing"
  | "invalid_excerpt";
export type CitationResolution = {
  citations: Citation[];
  errors: { index: number; code: CitationErrorCode }[];
};
function hash(value: unknown) {
  return createHash("sha256").update(canonicalJson(value)).digest("hex");
}
function digest(domain: string, payload: unknown) {
  return hash({ domain, payload });
}

/**
 * The server supplies the existing offline release manifest, pinned to the same
 * configuration as retrieval. No indexing, SQL, provider call or URL fetch occurs.
 * RPC readiness/current database approval remain the retriever's responsibility.
 */
export function createCitationResolver(
  config: RetrievalConfig,
  release: unknown,
  dependencies: {
    loadSources?: () => Promise<PublicSource[]>;
    loadCv?: (locale: Locale) => Promise<CvContent>;
  } = {},
) {
  const pinned = retrievalConfigSchema.parse(config);
  z.fromJSONSchema(
    releaseContract as Parameters<typeof z.fromJSONSchema>[0],
  ).parse(release);
  // The shared schema checks structure; domain hashes check immutable identity.
  // JSON Schema defaults are annotations, not stored descriptor fields. Preserve
  // omission exactly as Python's exclude_unset=True does when hashing releases.
  const snapshot = structuredClone(release) as {
    release_id: string;
    manifest: { embedding_fingerprint: string; documents: ReleaseDocument[] };
  };
  if (
    snapshot.release_id !== pinned.releaseId ||
    snapshot.manifest.embedding_fingerprint !== pinned.fingerprint ||
    digest("corpus-manifest-v1", snapshot.manifest) !== pinned.releaseId
  )
    throw new Error("citations: invalid release configuration");
  const documents = new Map<string, ReleaseDocument>();
  for (const document of snapshot.manifest.documents) {
    const { document_revision, ...descriptor } = document.revision;
    if (
      documents.has(document.source.id) ||
      document.source.id !== descriptor.source_id ||
      document.source.path !== descriptor.source_path ||
      document.source.source_type !== descriptor.source_type ||
      digest("document-revision-v1", descriptor) !== document_revision
    )
      throw new Error("citations: invalid release configuration");
    documents.set(document.source.id, document);
  }
  const loadSources =
    dependencies.loadSources ?? (() => resolvePublicSources(process.cwd()));
  const loadCv = dependencies.loadCv ?? getPublicCv;

  return async (
    input: unknown,
    retrieved: readonly RetrievedEvidence[],
    onVerified?: (sources: readonly PublicSource[]) => void,
  ): Promise<CitationResolution> => {
    const request = requestSchema.safeParse(input);
    if (!request.success)
      return { citations: [], errors: [{ index: -1, code: "invalid_input" }] };
    const result: CitationResolution = { citations: [], errors: [] };
    if (!request.data.citations.length) return result;
    let sources: PublicSource[];
    try {
      sources = await loadSources();
    } catch {
      return {
        citations: [],
        errors: request.data.citations.map((_, index) => ({
          index,
          code: "source_unavailable",
        })),
      };
    }
    let cv: Promise<CvContent> | undefined;
    for (const [index, reference] of request.data.citations.entries()) {
      const reject = (code: CitationErrorCode) => {
        result.errors.push({ index, code });
      };
      const matches = retrieved.filter(
        (row) => row.chunk_version_id === reference.chunkVersionId,
      );
      if (!matches.length) {
        reject("not_retrieved");
        continue;
      }
      if (matches.length !== 1) {
        reject("invalid_evidence");
        continue;
      }
      const row = matches[0];
      const document = documents.get(row.source_id);
      const chunk = row.metadata.chunk;
      const expected = document?.chunks.find(
        (item) => item.chunk_key === row.chunk_key,
      );
      if (
        !document ||
        row.release_id !== pinned.releaseId ||
        row.fingerprint !== pinned.fingerprint ||
        row.document_revision !== document.revision.document_revision
      ) {
        reject("revision_mismatch");
        continue;
      }
      // Reuse the offline descriptor hash, without regenerating chunks or vectors.
      if (
        !expected ||
        expected.descriptor_hash !== digest("release-chunk-v1", chunk) ||
        (
          [
            "source_id",
            "source_type",
            "source_path",
            "source_locale",
            "document_revision",
            "section_id",
            "chunk_key",
            "content",
            "evidence_kind",
          ] as const
        ).some((key) => row[key] !== chunk[key])
      ) {
        reject("invalid_evidence");
        continue;
      }
      const source = sources.find((item) => item.entry.id === row.source_id);
      if (
        !source ||
        source.entry.visibility !== "public" ||
        source.entry.status !== "approved" ||
        source.entry.path !== row.source_path ||
        source.entry.source_type !== row.source_type
      ) {
        reject("source_unavailable");
        continue;
      }
      const contentHash =
        "contentHash" in source.document
          ? source.document.contentHash
          : hash(source.document);
      if (
        contentHash !== document.revision.document_content_hash ||
        source.rawSourceHash !== document.revision.raw_source_hash ||
        source.document.meta.sourceLocale !== row.source_locale
      ) {
        reject("revision_mismatch");
        continue;
      }
      const anchor = chunk.citation.anchor;
      let anchors: string[];
      let path: string;
      let title: string;
      let moduleId: string | undefined;
      if (
        source.entry.source_type === "course" &&
        "modules" in source.document
      ) {
        const course = source.document;
        if (
          chunk.citation.kind !== "course" ||
          chunk.citation.course_slug !== course.meta.slug
        ) {
          reject("invalid_evidence");
          continue;
        }
        anchors = courseAnchorIds(course);
        path = `/${request.data.locale}/courses/${course.meta.slug}`;
        title = course.meta.title;
        moduleId = course.modules.find((item) => item.id === anchor)?.id;
      } else if (
        source.entry.source_type === "project" &&
        "claims" in source.document.meta
      ) {
        const { meta, sections } = source.document;
        if (
          chunk.citation.kind !== "project" ||
          chunk.citation.project_slug !== meta.slug ||
          anchor !== row.section_id ||
          row.evidence_kind !== "project_technical"
        ) {
          reject("invalid_evidence");
          continue;
        }
        anchors = sections
          .filter(({ id }) => Object.hasOwn(meta.claims, id))
          .map(({ id }) => id);
        path = `/${request.data.locale}/projects/${meta.slug}`;
        title = meta.title;
      } else if (
        source.entry.source_type === "cv" &&
        "experiences" in source.document
      ) {
        try {
          cv ??= loadCv(request.data.locale);
          const localized = await cv;
          const canonicalAnchors = cvAnchorIds(source.document);
          anchors = cvAnchorIds(localized).filter((id) =>
            canonicalAnchors.includes(id),
          );
          title = localized.meta.name;
        } catch {
          reject("source_unavailable");
          continue;
        }
        path = `/${request.data.locale}/cv`;
      } else {
        reject("invalid_evidence");
        continue;
      }
      if (
        !anchor ||
        !anchors.includes(anchor) ||
        !source.document.sections.some(
          (section) => section.id === row.section_id,
        )
      ) {
        reject("anchor_missing");
        continue;
      }
      const excerpt = reference.excerpt ?? row.content;
      if (!row.content.includes(excerpt)) {
        reject("invalid_excerpt");
        continue;
      }
      const citation = citationSchema.safeParse({
        sourceId: row.source_id,
        sourceType: row.source_type,
        documentId: row.document_id,
        documentRevision: row.document_revision,
        chunkVersionId: row.chunk_version_id,
        title,
        sectionId: row.section_id,
        ...(moduleId ? { moduleId } : {}),
        href: `${path}#${anchor}`,
        excerpt,
        sourceLocale: row.source_locale,
      });
      if (!citation.success) {
        reject("invalid_evidence");
        continue;
      }
      result.citations.push(citation.data);
    }
    // Reuse the same approved snapshot for request-local intent matching.
    // The final answer still reloads and revalidates its own citations.
    if (!result.errors.length && onVerified)
      onVerified(
        sources.filter(
          (s) =>
            isPublicApproved(s.entry) &&
            documents.get(s.entry.id)?.revision.raw_source_hash ===
              s.rawSourceHash,
        ),
      );
    return result;
  };
}
