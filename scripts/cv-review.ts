import { lstat, realpath, rm } from "node:fs/promises";
import { dirname, basename, resolve } from "node:path";
import { parseArgs } from "node:util";
import { ContentValidationError } from "../lib/content/validation.ts";
import { TranslationValidationError } from "../lib/cv/localize.ts";
import { canonicalJson } from "../lib/cv/normalize.ts";
import { printTemplateVersion } from "../lib/cv/print-template.ts";
import { readAllBundles } from "../lib/cv/translation-files.ts";
import { translationReview } from "../lib/cv/translation-review.ts";
import {
  type Candidate,
  decisionsSchema,
  inputsSchema,
  prepareCandidate,
  validateDecisions,
} from "./cv-review/candidate.ts";
import {
  candidatePdfDirectory,
  prepareReviewPdfs,
  verifyReviewPdfs,
} from "./cv-review/pdfs.ts";
import {
  isOutside,
  makeWorkspace,
  openWorkspace,
  presentationFiles,
  presentationIdentity,
  readPrivateJson,
  readRegular,
  servePreview,
  textDiff,
  writePrivate,
} from "./cv-review/workspace.ts";

const sourcePaths = {
  beforeCv: "before/cv.md",
  beforeManifest: "before/sources.yaml",
  cv: "proposed/cv.md",
  manifest: "proposed/sources.yaml",
};
const json = (value: unknown) => JSON.stringify(value, null, 2) + "\n";
const filesReceipt = ({ id, content, baselineSha256 }: Candidate) => ({
  id,
  content,
  baselineSha256,
});
const emptyDecisions = {
  editorialApproval: null,
  releaseAuthorization: null,
};
const indent = (value: string) =>
  value
    .split("\n")
    .map((line) => "    " + line)
    .join("\n");

function handoff(
  workspace: string,
  candidate: Candidate,
  summary: string,
  records: ReturnType<typeof decisionsSchema.parse>,
  port: number,
  pdfs?: Awaited<ReturnType<typeof verifyReviewPdfs>>,
) {
  const { synthetic } = candidate.content;
  const sourceDiff = [
    textDiff(workspace, sourcePaths.beforeCv, sourcePaths.cv),
    textDiff(workspace, sourcePaths.beforeManifest, sourcePaths.manifest),
  ].filter(Boolean);
  return [
    "# CV editorial review",
    "",
    summary,
    "",
    `Candidate: \`${candidate.id}\``,
    "",
    synthetic
      ? `**Synthetic demonstration.** ${candidate.complete ? "All three locale versions are ready for visual review." : "Target-locale text is missing for the listed fallback fields."} Editorial approval and publication authorization are disabled.`
      : candidate.complete
        ? "**Complete.** All three locale versions are ready for visual review."
        : "**Incomplete.** Supply target-locale text for every fallback before approval.",
    "",
    `- Editorial approval: ${records.editorialApproval ? "recorded for this candidate" : "pending"}`,
    `- Publication authorization: ${records.releaseAuthorization ? "recorded separately" : "pending"}`,
    `- Proposed CV manifest state: \`${candidate.proposedEntry.visibility}/${candidate.proposedEntry.status}\``,
    "",
    "## Local CV pages",
    "",
    ...candidate.locales.map(
      ({ locale }) => `- [${locale}](http://127.0.0.1:${port}/${locale}/cv)`,
    ),
    "",
    "## Local candidate A4 PDFs",
    "",
    ...(pdfs
      ? [
          "These private review copies are separate from the public downloads. The local manifest and receipt bind all three artifacts to this review.",
          "",
          ...candidate.locales.flatMap(({ locale }) => {
            const entry = pdfs.manifest.locales[locale];
            const path = `${candidatePdfDirectory}/${entry.filename}`;
            const disposition = pdfs.receipt.disposition[locale];
            return [
              `- [${locale}](${path}) — ${entry.pageCount} pages, ${entry.byteLength} bytes. ${
                disposition === "generated"
                  ? "Generated because no verified matching PDF was available."
                  : `Reused verified bytes from the ${disposition === "reused candidate" ? "prior candidate" : "public PDF"}; the inputs match.`
              }`,
              `  Local path: \`${workspace}/${path}\``,
              `  Input SHA-256: \`${entry.inputHash}\``,
              `  Artifact SHA-256: \`${entry.artifactSha256}\``,
              "",
            ];
          }),
          "[PDF manifest](candidate-pdfs/pdf-manifest.json) · [Candidate PDF receipt](candidate-pdfs/receipt.json)",
        ]
      : [
          candidate.complete
            ? "This snapshot predates PDF review. Prepare it again to review PDFs."
            : "Complete the target-locale translations before preparing the PDFs.",
        ]),
    "",
    "## Before and after",
    "",
    ...(sourceDiff.length
      ? sourceDiff.flatMap((diff) => [indent(diff), ""])
      : ["Canonical CV and manifest inputs are unchanged.", ""]),
    "## Translation impact",
    "",
    ...candidate.locales.flatMap(
      ({
        locale,
        changed,
        removed,
        preservedReviews,
        fallback,
        before,
        bundle,
      }) => [
        `- **${locale}** — ${changed.length} changed, ${removed.length} removed, ${preservedReviews.length} unchanged field reviews preserved.`,
        ...(fallback.length
          ? [
              `  Source-language fallback awaiting translation: ${fallback.map((key) => "\`" + key + "\`").join(", ")}.`,
            ]
          : []),
        `  [Full editorial text](reviews/cv.${locale}.md)`,
        "",
        ...[...changed, ...removed].flatMap((key) => [
          `  - \`${key}\``,
          "",
          indent(
            indent(
              "Before:\n" +
                (before.fields[key]?.text ?? "(absent)") +
                "\n\nAfter:\n" +
                (bundle.fields[key]?.text ?? "(removed)"),
            ),
          ),
          "",
        ]),
      ],
    ),
    "## Expected downstream impact",
    "",
    `- PDF input fingerprints change for: ${
      candidate.locales
        .filter(({ pdfChanged }) => pdfChanged)
        .map(({ locale }) => locale)
        .join(", ") || "none"
    }.`,
    `- Corpus: ${candidate.corpusChanged ? "canonical source or CV registration changes. Re-evaluate the exact revision in the later indexing workflow." : "canonical corpus inputs are unchanged."}`,
    "",
    "Request a correction by naming the candidate, locale and section or field. Prepare a new snapshot for changed inputs.",
    synthetic
      ? "Use this candidate to check the workflow only."
      : "To approve as owner, identify this exact candidate in your decision. If you also authorize publication, state that separately. Record the references in the private decision file.",
    "",
    `Reopen: npm run cv:review -- open "${workspace}" --port ${port}`,
    "",
  ].join("\n");
}

async function editorInput(root: string, file: string) {
  const path = resolve(file);
  const parent = await realpath(dirname(path));
  const metadata = await lstat(path);
  if (
    !isOutside(root, parent) ||
    !metadata.isFile() ||
    metadata.size > 2 * 1024 * 1024
  )
    throw new Error(
      "Provide regular input files outside the checkout, at most 2 MiB each.",
    );
  return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
    await readRegular(parent, basename(path)),
  );
}

async function loadReview(root: string, path: string) {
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
  const files = await presentationFiles(`${workspace}/presentation`, withPdfs);
  const candidate = prepareCandidate(inputs, presentationIdentity(files));
  const receipt = await readPrivateJson(workspace, "candidate.json");
  if (canonicalJson(receipt) !== canonicalJson(filesReceipt(candidate)))
    throw new Error(
      "Review snapshot changed. Prepare and review a new candidate.",
    );
  return { workspace, inputs, files, candidate, withPdfs };
}

async function main() {
  const root = await realpath(process.cwd());
  const [command, ...args] = process.argv.slice(2);
  if (command === "prepare") {
    const { values } = parseArgs({
      args,
      options: {
        cv: { type: "string" },
        manifest: { type: "string" },
        edits: { type: "string", multiple: true },
        summary: { type: "string" },
        synthetic: { type: "boolean", default: false },
        reuse: { type: "string" },
      },
    });
    if (
      !values.summary ||
      !(values.cv || values.manifest || values.edits?.length)
    )
      throw new Error(
        "Prepare requires a one-line --summary and at least one of --cv, --edits or --manifest.",
      );
    const before = {
      cv: (await readRegular(root, "content/cv.md")).toString("utf8"),
      manifest: (await readRegular(root, "content/sources.yaml")).toString(
        "utf8",
      ),
      bundles: Object.fromEntries(
        (await readAllBundles()).map(({ locale, input }) => [locale, input]),
      ),
    };
    const inputs = inputsSchema.parse({
      baseline: before,
      cv: values.cv ? await editorInput(root, values.cv) : before.cv,
      manifest: values.manifest
        ? await editorInput(root, values.manifest)
        : before.manifest,
      edits: await Promise.all(
        (values.edits ?? []).map(async (file) =>
          JSON.parse(await editorInput(root, file)),
        ),
      ),
      summary: values.summary,
      synthetic: values.synthetic,
      printTemplateVersion,
    });
    const files = await presentationFiles(root);
    const candidate = prepareCandidate(inputs, presentationIdentity(files));
    const previous = values.reuse
      ? await loadReview(root, values.reuse)
      : undefined;
    if (previous && (!previous.withPdfs || !previous.candidate.complete))
      throw new Error(
        "Select a previous review with a complete candidate PDF set.",
      );
    const workspace = await makeWorkspace(root);
    try {
      await writePrivate(workspace, sourcePaths.beforeCv, before.cv);
      await writePrivate(
        workspace,
        sourcePaths.beforeManifest,
        before.manifest,
      );
      await writePrivate(workspace, sourcePaths.cv, inputs.cv);
      await writePrivate(workspace, sourcePaths.manifest, inputs.manifest);
      await writePrivate(
        workspace,
        "inputs.json",
        json({
          bundles: before.bundles,
          edits: inputs.edits,
          summary: inputs.summary,
          synthetic: inputs.synthetic,
          printTemplateVersion: inputs.printTemplateVersion,
          pdfReview: true,
        }),
      );
      await writePrivate(
        workspace,
        "candidate.json",
        json(filesReceipt(candidate)),
      );
      await writePrivate(workspace, "decision.json", json(emptyDecisions));
      for (const [file, contents] of files)
        await writePrivate(workspace, `presentation/${file}`, contents);
      for (const { locale, bundle } of candidate.locales)
        await writePrivate(
          workspace,
          `reviews/cv.${locale}.md`,
          translationReview(bundle),
        );
      const pdfs = candidate.complete
        ? await prepareReviewPdfs(root, workspace, files, candidate, previous)
        : undefined;
      const report = handoff(
        workspace,
        candidate,
        inputs.summary,
        emptyDecisions,
        3414,
        pdfs,
      );
      await writePrivate(workspace, "handoff.md", report);
      console.log(report);
    } catch (error) {
      await rm(workspace, { recursive: true, force: true });
      throw error;
    }
    return;
  }

  if (command !== "status" && command !== "open")
    throw new Error(
      "Use cv:review -- prepare, status <directory>, or open <directory>.",
    );
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: { port: { type: "string", default: "3414" } },
  });
  const port = Number(values.port);
  if (
    positionals.length !== 1 ||
    !/^\d{4,5}$/.test(values.port) ||
    port < 1024 ||
    port > 65535
  )
    throw new Error(
      "Provide a review directory and optional unprivileged --port.",
    );
  const { workspace, inputs, files, candidate, withPdfs } = await loadReview(
    root,
    positionals[0],
  );
  const records = validateDecisions(
    candidate,
    await readPrivateJson(workspace, "decision.json"),
  );
  const pdfs =
    withPdfs && candidate.complete
      ? await verifyReviewPdfs(workspace, candidate)
      : undefined;
  console.log(
    handoff(workspace, candidate, inputs.summary, records, port, pdfs),
  );
  if (command === "open")
    await servePreview(root, workspace, files, candidate, port);
}

try {
  await main();
} catch (error) {
  const diagnostic =
    error instanceof ContentValidationError
      ? error.issues
          .map(({ line, message }) => `Line ${line}: ${message}`)
          .join(" ")
      : error instanceof TranslationValidationError
        ? error.message
        : error instanceof Error &&
            error.constructor === Error &&
            !("code" in error)
          ? error.message
          : "Check the review command, private files and candidate inputs.";
  console.error(`CV review stopped. ${diagnostic}`);
  process.exitCode = 1;
}
