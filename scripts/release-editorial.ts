import { readFile } from "node:fs/promises";
import {
  candidatePath,
  candidateSchema,
  type IndividualCandidate,
  type CandidateReceipt,
} from "./publication-candidate.ts";
import { isPublicApproved, parseManifest } from "../lib/rag/manifest.ts";
import { parseProject } from "../lib/projects/parse.ts";
import { mediaPath, readProjectMedia } from "../lib/projects/media.ts";
import { z } from "zod";
import { canonicalJson } from "../lib/cv/normalize.ts";
import { currentPdfBundles } from "../lib/cv/pdf-current.ts";
import { pdfInputHash } from "../lib/cv/pdf.ts";
import { mvpPricing, terraPricing } from "../lib/security/pricing-policy.ts";
import { byteHash, validateDecisions } from "./cv-review/candidate.ts";
import { verifyReviewPdfs } from "./cv-review/pdfs.ts";
import {
  openWorkspace,
  presentationFiles,
  presentationIdentity,
  readPrivateJson,
  readRegular,
} from "./cv-review/workspace.ts";

function fingerprints(bundles: Awaited<ReturnType<typeof currentPdfBundles>>) {
  return Object.fromEntries(
    bundles.map(({ input }) => [input.locale, pdfInputHash(input)]),
  );
}

async function verifyMember(candidate: IndividualCandidate, combined: boolean) {
  const root = process.cwd();
  const content = candidate.content;
  const course = content.domain === "course-editorial-candidate-v1";
  const project = content.domain === "project-editorial-candidate-v1";
  // Compare the entire path set as well as file bytes, including new presentation files.
  const presentation = presentationIdentity(
    await presentationFiles(
      root,
      project ? "projects" : course ? "courses" : true,
    ),
  );
  const path = candidatePath(candidate);
  if (project) {
    const source =
      content.sourceSha256 === null
        ? null
        : parseProject((await readRegular(root, path)).toString());
    const assets = Object.fromEntries(
      (source?.meta.screenshots ?? []).map(({ file, sha256 }) => [
        mediaPath(content.slug, file),
        sha256,
      ]),
    );
    if (canonicalJson(assets) !== canonicalJson(content.assets))
      throw new Error("Project media inventory differs from the review.");
    for (const image of source?.meta.screenshots ?? [])
      await readProjectMedia(root, content.slug, image);
  }
  const bundles = await currentPdfBundles(root);
  const translations = bundles
    .map(({ input }) => ({
      locale: input.locale,
      translationHash: input.translationHash,
      fallback: [],
    }))
    .sort((a, b) => a.locale.localeCompare(b.locale));
  const currentPdfs = fingerprints(bundles);
  if (
    byteHash(canonicalJson(content)) !== candidate.id ||
    canonicalJson(presentation) !== canonicalJson(content.presentation) ||
    (!combined &&
      byteHash(await readRegular(root, "content/sources.yaml")) !==
        content.manifestSha256) ||
    (content.sourceSha256 !== null &&
      byteHash(await readRegular(root, path)) !== content.sourceSha256) ||
    (course || project
      ? !combined &&
        canonicalJson(content.cvPdfFingerprints) !== canonicalJson(currentPdfs)
      : content.sourceSha256 === null ||
        content.printTemplateVersion !==
          bundles[0].input.printTemplateVersion ||
        canonicalJson(
          [...content.locales].sort((a, b) => a.locale.localeCompare(b.locale)),
        ) !== canonicalJson(translations))
  )
    throw new Error("The selected inputs differ from the editorial candidate.");
  return currentPdfs;
}

async function verifyCandidate(candidate: CandidateReceipt) {
  if ("members" in candidate.content) {
    const { content } = candidate;
    const root = process.cwd();
    const manifest = await readRegular(root, "content/sources.yaml");
    const approved = new Set(
      parseManifest(manifest.toString())
        .sources.filter(isPublicApproved)
        .map(({ path }) => path),
    );
    const paths = content.members.map(candidatePath);
    if (
      paths.length !== new Set(paths).size ||
      content.members.some(
        ({ content }, index) =>
          !content.sourceSha256 || !approved.has(paths[index]),
      ) ||
      byteHash(canonicalJson(content)) !== candidate.id ||
      byteHash(manifest) !== content.manifestSha256 ||
      byteHash(await readRegular(root, "release/pdfs/pdf-manifest.json")) !==
        content.pdfManifestSha256
    )
      throw new Error("The combined publication inputs changed.");
    const fingerprints = await Promise.all(
      content.members.map((member) => verifyMember(member, true)),
    );
    if (
      fingerprints.some(
        (current) =>
          canonicalJson(current) !== canonicalJson(content.cvPdfFingerprints),
      )
    )
      throw new Error("The combined PDF inputs changed.");
    return content.cvPdfFingerprints;
  }
  return verifyMember(candidate as IndividualCandidate, false);
}

async function main() {
  const [mode, path, ...extra] = process.argv.slice(2);
  if (mode === "technical" && !path)
    return {
      pdfFingerprints: fingerprints(await currentPdfBundles(process.cwd())),
      pricing: mvpPricing,
      terraPricing,
    };
  if (!path || extra.length)
    throw new Error("Expected an editorial input path.");
  if (mode === "export") {
    const workspace = await openWorkspace(process.cwd(), path);
    const candidate = candidateSchema.parse(
      await readPrivateJson(workspace, "candidate.json"),
    );
    const records = validateDecisions(
      { id: candidate.id, content: candidate.content, complete: true },
      await readPrivateJson(workspace, "decision.json"),
    );
    if (!records.editorialApproval || !records.releaseAuthorization)
      throw new Error("Both owner decisions are required.");
    await verifyCandidate(candidate);
    const pdfReview =
      candidate.content.domain === "cv-editorial-candidate-v1"
        ? await verifyReviewPdfs(workspace, {
            id: candidate.id,
            locales: (await currentPdfBundles(process.cwd())).map(
              ({ input }) => ({
                locale: input.locale,
                pdfInput: input,
              }),
            ),
          })
        : undefined;
    return {
      candidate,
      reviewed_pdf_manifest_sha256:
        "members" in candidate.content
          ? candidate.content.pdfManifestSha256
          : (pdfReview?.receipt.manifestSha256 ?? null),
      editorialApproval: {
        candidateId: candidate.id,
        sha256: byteHash(canonicalJson(records.editorialApproval)),
      },
      releaseAuthorization: {
        candidateId: candidate.id,
        sha256: byteHash(canonicalJson(records.releaseAuthorization)),
      },
    };
  }
  if (mode !== "verify") throw new Error("Expected export or verify.");
  const { candidate } = z
    .object({ candidate: candidateSchema })
    .parse(JSON.parse(await readFile(path, "utf8")));
  return {
    pdfFingerprints: await verifyCandidate(candidate),
    pricing: mvpPricing,
    terraPricing,
  };
}

try {
  console.log(JSON.stringify(await main()));
} catch {
  console.error(
    "Release editorial verification failed. Check the exact reviewed sources, presentation, translations and owner decisions.",
  );
  process.exitCode = 1;
}
