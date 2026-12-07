import { canonicalJson } from "../../lib/cv/normalize.ts";
import { type Candidate, inputsSchema, prepareCandidate } from "./candidate.ts";
import {
  openWorkspace,
  presentationFiles,
  presentationIdentity,
  readPrivateJson,
  readRegular,
} from "./workspace.ts";

export const sourcePaths = {
  beforeCv: "before/cv.md",
  beforeManifest: "before/sources.yaml",
  cv: "proposed/cv.md",
  manifest: "proposed/sources.yaml",
};
export const filesReceipt = ({ id, content, baselineSha256 }: Candidate) => ({
  id,
  content,
  baselineSha256,
});

export async function loadReview(root: string, path: string) {
  const workspace = await openWorkspace(root, path);
  const stored = (await readPrivateJson(workspace, "inputs.json")) as Record<
    string,
    unknown
  >;
  const source = async (path: string) =>
    (await readRegular(workspace, path)).toString("utf8");
  const inputs = inputsSchema.parse({
    baseline: {
      cv: await source(sourcePaths.beforeCv),
      manifest: await source(sourcePaths.beforeManifest),
      bundles: stored.bundles,
    },
    cv: await source(sourcePaths.cv),
    manifest: await source(sourcePaths.manifest),
    edits: stored.edits,
    summary: stored.summary,
    synthetic: stored.synthetic,
    printTemplateVersion: stored.printTemplateVersion,
  });
  const withPdfs = stored.pdfReview === true;
  const files = await presentationFiles(
    `${workspace}/presentation`,
    withPdfs,
    stored.pdfDownload === true,
  );
  const candidate = prepareCandidate(inputs, presentationIdentity(files));
  const receipt = await readPrivateJson(workspace, "candidate.json");
  if (canonicalJson(receipt) !== canonicalJson(filesReceipt(candidate)))
    throw new Error(
      "Review snapshot changed. Prepare and review a new candidate.",
    );
  return { workspace, inputs, files, candidate, withPdfs };
}
