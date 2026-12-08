import { z } from "zod";
import { canonicalJson } from "../../lib/cv/normalize.ts";
import { pdfInputHash } from "../../lib/cv/pdf.ts";
import { reviewPrintTemplateVersion } from "../../lib/cv/print-template.ts";
import { stableIdSchema } from "../../lib/cv/schema.ts";
import { cvLocales, hashSchema } from "../../lib/cv/translation-schema.ts";
import {
  assertCvProjectSelection,
  isPublicApproved,
  parseManifest,
  parseRegisteredProject,
} from "../../lib/rag/manifest.ts";
import { mediaPath, readProjectMedia } from "../../lib/projects/media.ts";
import { projectFields } from "../../lib/projects/parse.ts";
import {
  byteHash,
  requirePrivateContactExcluded,
} from "../cv-review/candidate.ts";
import {
  openWorkspace,
  presentationFiles,
  presentationIdentity,
  readPrivate,
  readPrivateJson,
} from "../cv-review/workspace.ts";
import { sourcePaths } from "../cv-review/snapshot.ts";
import { parseCv } from "../../lib/cv/parse.ts";
import { validateBundle } from "../../lib/cv/localize.ts";

export const projectReviewContent = z.strictObject({
  domain: z.literal("project-editorial-candidate-v1"),
  canonicalJsonVersion: z.literal(1),
  synthetic: z.boolean(),
  slug: stableIdSchema,
  sourceSha256: hashSchema.nullable(),
  baselineSha256: hashSchema.nullable(),
  manifestSha256: hashSchema,
  cvPdfFingerprints: z.record(z.enum(cvLocales), hashSchema),
  presentation: z.record(z.string(), hashSchema),
  assets: z.record(z.string(), hashSchema),
});
const settings = z.strictObject({
  slug: stableIdSchema,
  synthetic: z.boolean(),
  remove: z.boolean(),
  summary: z.string().min(1).max(500),
  port: z.number().int().min(1024).max(65535),
  printTemplateVersion: z.number().int().positive(),
  bundles: z.record(z.enum(cvLocales), z.unknown()),
});
export const projectPath = (slug: string) =>
  `content/projects/${stableIdSchema.parse(slug)}.md`;

export async function deriveProjectReview(
  workspace: string,
  presentation: Awaited<ReturnType<typeof presentationFiles>>,
) {
  const options = settings.parse(
    await readPrivateJson(workspace, "inputs.json"),
  );
  const path = projectPath(options.slug);
  const [cvBytes, beforeBytes, afterBytes] = await Promise.all([
    readPrivate(workspace, sourcePaths.beforeCv),
    readPrivate(workspace, sourcePaths.beforeManifest),
    readPrivate(workspace, sourcePaths.manifest),
  ]);
  const before = parseManifest(beforeBytes.toString()).sources;
  const after = parseManifest(afterBytes.toString()).sources;
  const original = before.find((entry) => entry.path === path);
  const proposed = after.find((entry) => entry.path === path);
  if (
    canonicalJson(before.filter((entry) => entry.path !== path)) !==
      canonicalJson(after.filter((entry) => entry.path !== path)) ||
    (original && proposed && original.id !== proposed.id)
  )
    throw new Error(
      "Change only the selected project's registration and preserve its identity.",
    );
  if (
    options.remove
      ? !original || (proposed && proposed.status !== "revoked")
      : !proposed
  )
    throw new Error("The project proposal and manifest are inconsistent.");
  if (options.synthetic && proposed && isPublicApproved(proposed))
    throw new Error("A synthetic candidate cannot propose public approval.");
  const baseline = original
    ? await readPrivate(workspace, `before/${path}`)
    : null;
  const source = options.remove
    ? null
    : await readPrivate(workspace, `proposed/${path}`);
  requirePrivateContactExcluded(options.summary);
  if (source) requirePrivateContactExcluded(source.toString());
  const project =
    source && proposed
      ? parseRegisteredProject(proposed, source.toString())
      : null;
  const media = new Map<string, Buffer>();
  for (const image of project?.meta.screenshots ?? []) {
    const file = mediaPath(options.slug, image.file);
    const { bytes } = await readProjectMedia(
      `${workspace}/proposed`,
      options.slug,
      image,
    );
    if (!bytes.equals(await readPrivate(workspace, `proposed/${file}`)))
      throw new Error("A review image changed while being read.");
    media.set(file, bytes);
  }
  const cv = parseCv(cvBytes.toString());
  assertCvProjectSelection(cv, after);
  const bundles = cvLocales.map((locale) =>
    validateBundle(cv, options.bundles[locale]),
  );
  if (bundles.some((bundle, i) => bundle.locale !== cvLocales[i]))
    throw new Error("The review CV locale does not match its bundle.");
  const presentationHashes = presentationIdentity(presentation);
  const content = projectReviewContent.parse({
    domain: "project-editorial-candidate-v1",
    canonicalJsonVersion: 1,
    synthetic: options.synthetic,
    slug: options.slug,
    sourceSha256: source && byteHash(source),
    baselineSha256: baseline && byteHash(baseline),
    manifestSha256: byteHash(afterBytes),
    cvPdfFingerprints: Object.fromEntries(
      bundles.map((bundle) => [
        bundle.locale,
        pdfInputHash({
          sourceHash: cv.contentHash,
          translationHash: bundle.translationHash,
          locale: bundle.locale,
          printTemplateVersion: reviewPrintTemplateVersion(
            options.printTemplateVersion,
            bundle.locale,
            presentationHashes,
          ),
        }),
      ]),
    ),
    presentation: presentationHashes,
    assets: Object.fromEntries(
      [...media].map(([file, bytes]) => [file, byteHash(bytes)]),
    ),
  });
  const oldFields: Record<string, string> =
    baseline && original && isPublicApproved(original)
      ? projectFields(parseRegisteredProject(original, baseline.toString()))
      : {};
  const newFields: Record<string, string> = project
    ? projectFields(project)
    : {};
  const changedFields = [
    ...new Set([...Object.keys(oldFields), ...Object.keys(newFields)]),
  ].filter((key) => oldFields[key] !== newFields[key]);
  return {
    candidate: { id: byteHash(canonicalJson(content)), content },
    source,
    project,
    media,
    options,
    bundles,
    presentation,
    changedFields,
  };
}

export async function loadProjectReview(root: string, directory: string) {
  const workspace = await openWorkspace(root, directory);
  const presentation = await presentationFiles(
    `${workspace}/presentation`,
    "projects",
  );
  const result = await deriveProjectReview(workspace, presentation);
  if (
    canonicalJson(result.candidate) !==
    canonicalJson(await readPrivateJson(workspace, "candidate.json"))
  )
    throw new Error("Project review inputs changed. Prepare a new candidate.");
  return { workspace, ...result };
}
