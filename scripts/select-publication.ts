import { lstat, mkdir, writeFile } from "node:fs/promises";
import { parseDocument } from "yaml";
import {
  assertCvProjectSelection,
  parseManifest,
} from "../lib/rag/manifest.ts";
import {
  candidatePath,
  candidateSchema,
  combinedCandidateSchema,
  individualCandidateSchema,
  type IndividualCandidate,
} from "./publication-candidate.ts";
import { canonicalJson } from "../lib/cv/normalize.ts";
import { translationDigest, validateBundle } from "../lib/cv/localize.ts";
import { readAllBundles } from "../lib/cv/translation-files.ts";
import { parseCv } from "../lib/cv/parse.ts";
import { pdfInputHash, parsePdfManifest } from "../lib/cv/pdf.ts";
import { readPdfArtifact } from "../lib/cv/pdf-files.ts";
import { byteHash, validateDecisions } from "./cv-review/candidate.ts";
import { verifyReviewPdfs } from "./cv-review/pdfs.ts";
import { loadProjectReview } from "./project-review/snapshot.ts";
import { loadReview, sourcePaths } from "./cv-review/snapshot.ts";
import {
  makeWorkspace,
  openWorkspace,
  presentationFiles,
  presentationIdentity,
  readPrivate,
  readPrivateJson,
  readRegular,
  writePrivate,
} from "./cv-review/workspace.ts";

const pdfDirectory = "release/pdfs";
const pdfManifestPath = `${pdfDirectory}/pdf-manifest.json`;

type CombinedContext = {
  id: string;
  baselineCv: Buffer;
  finalCv: Buffer;
  replacesPdfs: boolean;
};

async function collect(
  root: string,
  review: string,
  raw: IndividualCandidate,
  approve: boolean,
  combined?: CombinedContext,
) {
  const before = await readPrivate(review, sourcePaths.beforeManifest);
  const manifest = await readPrivate(review, sourcePaths.manifest);
  const files = new Map<string, Buffer>();
  const { content } = raw;
  const cv = content.domain === "cv-editorial-candidate-v1";
  const project = content.domain === "project-editorial-candidate-v1";
  const path = candidatePath(raw);
  if (
    combined &&
    canonicalJson(content.presentation) !==
      canonicalJson(
        presentationIdentity(
          await presentationFiles(
            root,
            cv ? true : project ? "projects" : "courses",
          ),
        ),
      )
  )
    throw new Error("The combined review presentation changed.");
  if (
    !content.sourceSha256 ||
    byteHash(canonicalJson(content)) !== raw.id ||
    byteHash(manifest) !== content.manifestSha256
  )
    throw new Error("The individual review is incomplete or changed.");
  if (
    !combined &&
    !(await readRegular(root, "content/sources.yaml")).equals(
      approve ? manifest : before,
    )
  )
    throw new Error(
      "Review another candidate against the current publication baseline.",
    );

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

  let pdfManifest: Buffer | undefined;
  let pdfFingerprints: Record<string, string> | undefined;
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
        const evidence = `Owner editorial approval for candidate ${combined?.id ?? candidate.id}`;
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
    const reviewedCv = await readPrivate(review, sourcePaths.beforeCv);
    if (
      !(combined
        ? [combined.baselineCv, combined.finalCv].some((bytes) =>
            bytes.equals(reviewedCv),
          )
        : (await readRegular(root, "content/cv.md")).equals(reviewedCv))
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
    if (byteHash(reviewedSource) !== content.sourceSha256)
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
    if (!combined?.replacesPdfs) {
      pdfManifest = await readRegular(root, pdfManifestPath);
      const parsed = parsePdfManifest(JSON.parse(pdfManifest.toString()));
      pdfFingerprints = content.cvPdfFingerprints;
      for (const entry of Object.values(parsed.locales)) {
        if (entry.inputHash !== pdfFingerprints[entry.locale])
          throw new Error(
            "The retained PDF set does not match the reviewed content baseline.",
          );
        const { bytes } = await readPdfArtifact(root, pdfDirectory, entry);
        files.set(`${pdfDirectory}/${entry.filename}`, bytes);
      }
    }
  }
  if (pdfManifest) files.set(pdfManifestPath, pdfManifest);
  return {
    path,
    candidate: raw.id,
    files,
    before,
    manifest,
    original,
    sources,
    pdfFingerprints,
  };
}

async function materialize(root: string, files: Map<string, Buffer>) {
  for (const file of files.keys()) {
    if (!file.startsWith("content/projects/")) continue;
    const directory = file.slice(0, file.lastIndexOf("/"));
    for (const path of new Set(["content/projects", directory])) {
      await mkdir(`${root}/${path}`).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== "EEXIST") throw error;
      });
      if (!(await lstat(`${root}/${path}`)).isDirectory())
        throw new Error("Project publication requires regular directories.");
    }
  }
  for (const [file, bytes] of files) {
    const target = `${root}/${file}`;
    const existing = await lstat(target).catch(
      (error: NodeJS.ErrnoException) => {
        if (error.code !== "ENOENT") throw error;
        return null;
      },
    );
    if (existing && !existing.isFile())
      throw new Error("Expected a regular release file.");
    if (!existing || !(await readRegular(root, file)).equals(bytes))
      await writeFile(target, bytes);
  }
  return Object.fromEntries(
    [...files].map(([file, bytes]) => [file, byteHash(bytes)]),
  );
}

const manifestPath = "content/sources.yaml";

async function assemble(
  root: string,
  baseline: Buffer,
  baselineCv: Buffer,
  directories: string[],
  approve: boolean,
  id: string,
) {
  const reviews = await Promise.all(
    directories.map(async (directory) => {
      const review = await openWorkspace(root, directory);
      return {
        review,
        candidate: individualCandidateSchema.parse(
          await readPrivateJson(review, "candidate.json"),
        ),
      };
    }),
  );
  const paths = reviews.map(({ candidate }) => candidatePath(candidate));
  if (paths.length < 2 || new Set(paths).size !== paths.length)
    throw new Error("Select at least two different source reviews.");
  const cv = reviews.find(
    ({ candidate }) => candidatePath(candidate) === "content/cv.md",
  );
  const finalCv = cv
    ? await readPrivate(cv.review, sourcePaths.cv)
    : baselineCv;
  if (
    !(await readRegular(root, "content/cv.md")).equals(
      approve ? finalCv : baselineCv,
    )
  )
    throw new Error("Combined CV baseline changed.");
  const selections = [];
  for (const { review, candidate } of reviews)
    selections.push(
      await collect(root, review, candidate, approve, {
        id,
        baselineCv,
        finalCv,
        replacesPdfs: !!cv,
      }),
    );

  const manifest = parseDocument(baseline.toString());
  const original = parseManifest(baseline.toString()).sources;
  const proposed = new Map(original.map((entry) => [entry.path, entry]));
  for (const selection of selections) {
    const entry = selection.sources.find(
      ({ path }) => path === selection.path,
    )!;
    const index = original.findIndex(({ path }) => path === selection.path);
    if (index >= 0) {
      if (original[index].id !== entry.id)
        throw new Error("Preserve the source identity in a combined review.");
      manifest.setIn(["sources", index], entry);
    } else {
      manifest.addIn(["sources"], entry);
    }
    proposed.set(entry.path, entry);
  }
  for (const selection of selections) {
    const reviewed = new Map(
      selection.original.map((entry) => [entry.path, entry]),
    );
    for (const path of new Set([
      ...original.map((entry) => entry.path),
      ...reviewed.keys(),
    ])) {
      const current = original.find((entry) => entry.path === path);
      const previous = reviewed.get(path);
      const same =
        canonicalJson(current ?? null) === canonicalJson(previous ?? null);
      const dependency =
        path !== selection.path &&
        paths.includes(path) &&
        canonicalJson(previous ?? null) ===
          canonicalJson(proposed.get(path) ?? null);
      if (!same && !dependency)
        throw new Error(
          "A combined review includes a stale or unrelated manifest baseline.",
        );
    }
  }

  const releaseManifest = Buffer.from(manifest.toString());
  assertCvProjectSelection(
    parseCv(finalCv.toString()),
    parseManifest(releaseManifest.toString()).sources,
  );
  if (
    !(await readRegular(root, manifestPath)).equals(
      approve ? releaseManifest : baseline,
    )
  )
    throw new Error("Combined publication manifest changed.");
  const files = new Map<string, Buffer>([[manifestPath, releaseManifest]]);
  for (const selection of selections)
    for (const [path, bytes] of selection.files) {
      if (files.has(path) && !files.get(path)!.equals(bytes))
        throw new Error("Combined reviews disagree on a shared artifact.");
      files.set(path, bytes);
    }
  const pdfFingerprints = selections.find(
    (selection) => selection.pdfFingerprints,
  )?.pdfFingerprints;
  const pdf = files.get(pdfManifestPath);
  if (!pdf || !pdfFingerprints)
    throw new Error("A combined review needs all verified CV PDFs.");
  const content = {
    domain: "combined-editorial-candidate-v1",
    canonicalJsonVersion: 1,
    synthetic: false,
    beforeManifestSha256: byteHash(baseline),
    manifestSha256: byteHash(releaseManifest),
    pdfManifestSha256: byteHash(pdf),
    cvPdfFingerprints: pdfFingerprints,
    members: reviews.map(({ candidate }) => candidate),
  };
  const candidate = combinedCandidateSchema.parse({
    id: byteHash(canonicalJson(content)),
    content,
  });
  return { candidate, paths, files };
}

async function main() {
  const [mode, workspace, ...extra] = process.argv.slice(2);
  if (!workspace) throw new Error("Expected a private review directory.");
  const root = process.cwd();
  if (mode === "combine") {
    const baseline = await readRegular(root, manifestPath);
    const baselineCv = await readRegular(root, "content/cv.md");
    const directories = await Promise.all(
      [workspace, ...extra].map((path) => openWorkspace(root, path)),
    );
    const { candidate } = await assemble(
      root,
      baseline,
      baselineCv,
      directories,
      false,
      "",
    );
    const combined = await makeWorkspace(root, "publication");
    await writePrivate(combined, sourcePaths.beforeManifest, baseline);
    await writePrivate(combined, sourcePaths.beforeCv, baselineCv);
    await writePrivate(combined, "members.json", JSON.stringify(directories));
    await writePrivate(combined, "candidate.json", JSON.stringify(candidate));
    await writePrivate(
      combined,
      "decision.json",
      JSON.stringify({ editorialApproval: null, releaseAuthorization: null }),
    );
    return { workspace: combined, candidate: candidate.id };
  }
  if (extra.length || !["review", "approve"].includes(mode))
    throw new Error("Expected combine, review or approve.");
  const approve = mode === "approve";
  const review = await openWorkspace(root, workspace);
  const raw = candidateSchema.parse(
    await readPrivateJson(review, "candidate.json"),
  );
  const records = validateDecisions(
    { ...raw, complete: true },
    await readPrivateJson(review, "decision.json"),
  );
  if (approve && (!records.editorialApproval || !records.releaseAuthorization))
    throw new Error("Both owner decisions are required.");
  if ("members" in raw.content) {
    const directories = await readPrivateJson(review, "members.json");
    if (
      !Array.isArray(directories) ||
      directories.some((path) => typeof path !== "string")
    )
      throw new Error("Combined review members are invalid.");
    const { candidate, paths, files } = await assemble(
      root,
      await readPrivate(review, sourcePaths.beforeManifest),
      await readPrivate(review, sourcePaths.beforeCv),
      directories,
      approve,
      raw.id,
    );
    if (canonicalJson(candidate) !== canonicalJson(raw))
      throw new Error("The combined review changed.");
    return {
      paths,
      candidate: candidate.id,
      pdfFingerprints: candidate.content.cvPdfFingerprints,
      pdfManifestSha256: candidate.content.pdfManifestSha256,
      files: await materialize(root, files),
    };
  }
  const selected = await collect(
    root,
    review,
    individualCandidateSchema.parse(raw),
    approve,
  );
  selected.files.set(manifestPath, selected.manifest);
  return {
    path: selected.path,
    candidate: selected.candidate,
    pdfFingerprints: selected.pdfFingerprints,
    pdfManifestSha256: byteHash(selected.files.get(pdfManifestPath)!),
    files: await materialize(root, selected.files),
  };
}

try {
  console.log(JSON.stringify(await main()));
} catch {
  console.error(
    "Candidate selection failed. Check the exact review, baseline and three PDF artifacts.",
  );
  process.exitCode = 1;
}
