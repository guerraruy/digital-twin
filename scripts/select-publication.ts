import { lstat, mkdir, readFile, writeFile } from "node:fs/promises";
import { parseManifest } from "../lib/rag/manifest.ts";
import { canonicalJson } from "../lib/cv/normalize.ts";
import { translationDigest, validateBundle } from "../lib/cv/localize.ts";
import { readAllBundles } from "../lib/cv/translation-files.ts";
import { parseCv } from "../lib/cv/parse.ts";
import { pdfInputHash, parsePdfManifest } from "../lib/cv/pdf.ts";
import { readPdfArtifact } from "../lib/cv/pdf-files.ts";
import { byteHash, validateDecisions } from "./cv-review/candidate.ts";
import { verifyReviewPdfs } from "./cv-review/pdfs.ts";
import { loadProjectReview, projectPath } from "./project-review/snapshot.ts";
import { loadReview, sourcePaths } from "./cv-review/snapshot.ts";
import {
  openWorkspace,
  readPrivate,
  readPrivateJson,
  readRegular,
} from "./cv-review/workspace.ts";

const pdfDirectory = "release/pdfs";
const pdfManifestPath = `${pdfDirectory}/pdf-manifest.json`;

async function select(workspace: string, approve: boolean) {
  const root = process.cwd();
  const review = await openWorkspace(root, workspace);
  const raw = (await readPrivateJson(review, "candidate.json")) as {
    id: string;
    content: {
      domain: string;
      slug: string;
      cvPdfFingerprints: Record<string, string>;
      synthetic: boolean;
      sourceSha256: string;
    };
  };
  const records = validateDecisions(
    { ...raw, complete: true },
    await readPrivateJson(review, "decision.json"),
  );
  const before = await readPrivate(review, sourcePaths.beforeManifest);
  const manifest = await readPrivate(review, sourcePaths.manifest);
  const files = new Map<string, Buffer>();
  const cv = raw.content.domain === "cv-editorial-candidate-v1";
  const project = raw.content.domain === "project-editorial-candidate-v1";
  if (
    !cv &&
    ((!project && raw.content.domain !== "course-editorial-candidate-v1") ||
      !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(raw.content.slug) ||
      !raw.content.sourceSha256)
  )
    throw new Error(
      "Routine publication requires an eligible CV, course or project edit.",
    );
  if (
    raw.content.synthetic ||
    !(await readRegular(root, "content/sources.yaml")).equals(
      approve ? manifest : before,
    )
  )
    throw new Error(
      "Review another candidate against the current publication baseline.",
    );
  if (approve && (!records.editorialApproval || !records.releaseAuthorization))
    throw new Error("Both owner decisions are required.");

  const path = cv
    ? "content/cv.md"
    : project
      ? projectPath(raw.content.slug)
      : `content/courses/${raw.content.slug}.md`;
  const sources = parseManifest(manifest.toString()).sources;
  const original = parseManifest(before.toString()).sources;
  if (
    !sources.some(
      (entry) =>
        entry.path === path &&
        entry.visibility === "public" &&
        entry.status === "approved",
    ) ||
    canonicalJson(sources.filter((entry) => entry.path !== path)) !==
      canonicalJson(original.filter((entry) => entry.path !== path))
  )
    throw new Error(
      "Routine publication requires approval for the selected source alone.",
    );

  let pdfManifest: Buffer;
  let pdfFingerprints: Record<string, string>;
  if (cv) {
    const { candidate, inputs, withPdfs } = await loadReview(root, review);
    if (
      !candidate.complete ||
      !withPdfs ||
      candidate.proposedEntry.visibility !== "public" ||
      candidate.proposedEntry.status !== "approved"
    )
      throw new Error("Review the complete candidate and its three PDFs.");
    if (
      !approve &&
      (!(await readRegular(root, path)).equals(
        Buffer.from(inputs.baseline.cv),
      ) ||
        canonicalJson(
          Object.fromEntries(
            (await readAllBundles()).map(({ locale, input }) => [
              locale,
              input,
            ]),
          ),
        ) !== canonicalJson(inputs.baseline.bundles))
    )
      throw new Error(
        "The CV baseline changed since this candidate was prepared.",
      );
    const pdfs = await verifyReviewPdfs(review, candidate);
    pdfManifest = await readPrivate(review, "candidate-pdfs/pdf-manifest.json");
    if (byteHash(pdfManifest) !== pdfs.receipt.manifestSha256)
      throw new Error("Candidate PDF manifest changed.");
    pdfFingerprints = Object.fromEntries(
      candidate.locales.map(({ locale, pdfInput }) => [
        locale,
        pdfInputHash(pdfInput),
      ]),
    );
    for (const { entry, bytes } of pdfs.artifacts.values())
      files.set(`${pdfDirectory}/${entry.filename}`, bytes);
    for (const { locale, bundle } of candidate.locales) {
      if (approve && locale !== bundle.sourceLocale && !bundle.approval) {
        const evidence = `Owner editorial approval for candidate ${candidate.id}`;
        for (const field of Object.values(bundle.fields)) {
          if (field.status === "reviewed") continue;
          field.status = "reviewed";
          field.review = {
            sourceTextHash: field.sourceTextHash,
            textHash: translationDigest(field.text),
            evidence,
          };
        }
        bundle.approval = {
          reviewer: "owner",
          sourceHash: bundle.sourceHash,
          translationHash: bundle.translationHash,
          evidence,
        };
      }
      validateBundle(parseCv(inputs.cv), bundle, approve);
      files.set(
        `content/generated/cv.${locale}.json`,
        Buffer.from(JSON.stringify(bundle, null, 2) + "\n"),
      );
    }
    files.set(path, Buffer.from(inputs.cv));
  } else {
    if (
      !(await readRegular(root, "content/cv.md")).equals(
        await readPrivate(review, sourcePaths.beforeCv),
      )
    )
      throw new Error("The CV baseline changed since this content review.");
    const reviewedSource = await readPrivate(review, `proposed/${path}`);
    if (project) {
      const candidate = await loadProjectReview(root, review);
      if (
        candidate.candidate.id !== raw.id ||
        !candidate.source?.equals(reviewedSource)
      )
        throw new Error("Project review differs from the selected content.");
      for (const [file, bytes] of candidate.media) files.set(file, bytes);
    }
    if (byteHash(reviewedSource) !== raw.content.sourceSha256)
      throw new Error("Source differs from the review.");
    if (
      !approve &&
      original.some((entry) => entry.path === path) &&
      !(await readRegular(root, path)).equals(
        await readPrivate(review, `before/${path}`),
      )
    )
      throw new Error(
        "The source baseline changed since this candidate was prepared.",
      );
    files.set(path, reviewedSource);
    pdfManifest = await readRegular(root, pdfManifestPath);
    const parsed = parsePdfManifest(JSON.parse(pdfManifest.toString()));
    pdfFingerprints = raw.content.cvPdfFingerprints;
    for (const entry of Object.values(parsed.locales)) {
      if (entry.inputHash !== pdfFingerprints[entry.locale])
        throw new Error(
          "The retained PDF set does not match the reviewed content baseline.",
        );
      const { bytes } = await readPdfArtifact(root, pdfDirectory, entry);
      files.set(`${pdfDirectory}/${entry.filename}`, bytes);
    }
  }
  files.set("content/sources.yaml", manifest);
  files.set(pdfManifestPath, pdfManifest);
  if (project) {
    // All paths here come from the validated slug and approved image inventory.
    for (const directory of [
      "content",
      "content/projects",
      `content/projects/${raw.content.slug}`,
    ]) {
      if (
        directory.endsWith(`/${raw.content.slug}`) &&
        ![...files.keys()].some((file) => file.startsWith(directory + "/"))
      )
        continue;
      await mkdir(directory).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== "EEXIST") throw error;
      });
      if (!(await lstat(directory)).isDirectory())
        throw new Error("Project publication requires regular directories.");
    }
  }
  for (const [file, bytes] of files) {
    const existing = await lstat(file).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== "ENOENT") throw error;
      return null;
    });
    if (existing && !existing.isFile())
      throw new Error("Expected a regular release file.");
    if (!existing || !(await readFile(file)).equals(bytes))
      await writeFile(file, bytes);
  }
  return {
    path,
    candidate: raw.id,
    pdfFingerprints,
    pdfManifestSha256: byteHash(pdfManifest),
    files: Object.fromEntries(
      [...files].map(([file, bytes]) => [file, byteHash(bytes)]),
    ),
  };
}

try {
  const [mode, workspace, ...extra] = process.argv.slice(2);
  if (!workspace || extra.length || !["review", "approve"].includes(mode))
    throw new Error(
      "Expected review or approve and a private review directory.",
    );
  console.log(JSON.stringify(await select(workspace, mode === "approve")));
} catch {
  console.error(
    "Candidate selection failed. Check the exact review, baseline and three PDF artifacts.",
  );
  process.exitCode = 1;
}
