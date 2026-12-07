import { parseCv } from "../lib/cv/parse.ts";
import { realpath, rm } from "node:fs/promises";
import { parseArgs } from "node:util";
import { ContentValidationError } from "../lib/content/validation.ts";
import { parseCourse } from "../lib/courses/parse.ts";
import { TranslationValidationError } from "../lib/cv/localize.ts";
import { canonicalJson } from "../lib/cv/normalize.ts";
import { cvPrintTemplateVersion } from "../lib/cv/print-template.ts";
import { stableIdSchema } from "../lib/cv/schema.ts";
import { readAllBundles } from "../lib/cv/translation-files.ts";
import {
  baselineCoursePaths,
  coursePath,
  courseReviewSettings,
  defaultCourseManifest,
  prepareCourseCandidate,
  type CourseCandidate,
  type CourseReviewSettings,
} from "./course-review/candidate.ts";
import { emptyDecisions, validateDecisions } from "./cv-review/candidate.ts";
import {
  editorInput,
  makeWorkspace,
  openWorkspace,
  presentationFiles,
  presentationIdentity,
  readPrivate,
  readPrivateJson,
  readRegular,
  serveEditorialPreview,
  textDiff,
  writePrivate,
} from "./cv-review/workspace.ts";

const beforeManifestPath = "before/sources.yaml";
const proposedManifestPath = "proposed/sources.yaml";
const cvPath = "before/cv.md";
const json = (value: unknown) => JSON.stringify(value, null, 2) + "\n";
const receipt = ({ id, content }: CourseCandidate) => ({ id, content });

function reviewPort(value: string) {
  const port = Number(value);
  if (!/^\d{4,5}$/.test(value) || port < 1024 || port > 65535)
    throw new Error("Provide an unprivileged --port.");
  return port;
}

function handoff(
  workspace: string,
  settings: CourseReviewSettings,
  candidate: CourseCandidate,
  records: ReturnType<typeof validateDecisions>,
  port: number,
) {
  const { slug, summary, synthetic, remove } = settings;
  const path = coursePath(slug);
  const registration = candidate.proposedEntry;
  const diffs = [
    remove && registration
      ? ""
      : textDiff(
          workspace,
          candidate.before ? `before/${path}` : "/dev/null",
          remove ? "/dev/null" : `proposed/${path}`,
        ),
    textDiff(workspace, beforeManifestPath, proposedManifestPath),
  ].filter(Boolean);
  return [
    "# Private course editorial review",
    "",
    summary,
    "",
    `Candidate: \`${candidate.id}\``,
    "",
    synthetic
      ? "**Synthetic demonstration.** Editorial approval and publication authorization are disabled."
      : "**Private candidate.** Open the pages below to review this revision.",
    "",
    `- Editorial approval: ${records.editorialApproval ? "recorded for this candidate" : "pending"}`,
    `- Publication authorization: ${records.releaseAuthorization ? "recorded separately" : "pending"}`,
    `- Proposed registration: ${registration ? `\`${registration.visibility}/${registration.status}\`` : "removed from the manifest"}`,
    ...(remove && registration
      ? [
          "- The withdrawal retains the course source file and removes its public pages.",
        ]
      : []),
    "",
    "## Local course pages",
    "",
    ...candidate.locales.map(({ locale }) => {
      const listing = `http://127.0.0.1:${port}/${locale}/courses`;
      return `- ${locale} · [Listing](${listing}) · [${remove ? "Unavailable detail" : "Detail"}](${listing}/${slug})`;
    }),
    "",
    "## Expected downstream impact",
    "",
    `- Corpus: ${candidate.corpusImpact}`,
    "- All three CV PDF inputs are unchanged. No PDFs were rendered or copied.",
    ...candidate.locales.map(
      ({ locale, pdfFingerprint }) => `  - ${locale} · \`${pdfFingerprint}\``,
    ),
    "",
    "## Before and after",
    "",
    ...diffs.flatMap((diff) => [
      diff
        .split("\n")
        .map((line) => "    " + line)
        .join("\n"),
      "",
    ]),
    "Request a correction by naming the candidate and the affected course section or module. Prepare a new snapshot when inputs change.",
    synthetic
      ? "Use this candidate to check the workflow only."
      : "To approve as owner, identify this exact candidate in your decision. State any publication authorization separately. Keep the references in the private decision file.",
    "",
    `Reopen: npm run course:review -- open "${workspace}" --port ${port}`,
    "",
  ].join("\n");
}

async function prepare(root: string, args: string[]) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      course: { type: "string" },
      remove: { type: "boolean", default: false },
      manifest: { type: "string" },
      summary: { type: "string" },
      synthetic: { type: "boolean", default: false },
      port: { type: "string" },
    },
  });
  if (
    positionals.length !== 1 ||
    !values.summary ||
    Boolean(values.course) === values.remove
  )
    throw new Error(
      "Provide a course slug, one of --course <file> or --remove, and a one-line --summary.",
    );
  const slug = stableIdSchema.parse(positionals[0]);
  const path = coursePath(slug);
  const [cvBytes, manifestBytes, bundles, course, proposed, files] =
    await Promise.all([
      readRegular(root, "content/cv.md"),
      readRegular(root, "content/sources.yaml"),
      readAllBundles(),
      values.course ? editorInput(root, values.course) : null,
      values.manifest ? editorInput(root, values.manifest) : undefined,
      presentationFiles(root, "courses"),
    ]);
  const cv = cvBytes.toString("utf8");
  const beforeManifest = manifestBytes.toString("utf8");
  const beforeCourses = await readCourses(beforeManifest, slug, async (path) =>
    (await readRegular(root, path)).toString("utf8"),
  );
  const settings = courseReviewSettings.parse({
    slug,
    remove: values.remove,
    synthetic: values.synthetic,
    port: values.port ? reviewPort(values.port) : undefined,
    summary: values.summary,
    printTemplateVersion: cvPrintTemplateVersion(parseCv(cv)),
    bundles: Object.fromEntries(
      bundles.map(({ locale, input }) => [locale, input]),
    ),
  });
  const manifest =
    proposed ??
    defaultCourseManifest(
      beforeManifest,
      path,
      course === null ? null : parseCourse(course).meta,
    );
  const candidate = prepareCourseCandidate(
    settings,
    { cv, beforeManifest, manifest, beforeCourses, course },
    presentationIdentity(files),
  );
  const workspace = await makeWorkspace(root, "course");
  try {
    await writePrivate(workspace, cvPath, cv);
    await writePrivate(workspace, beforeManifestPath, beforeManifest);
    await writePrivate(workspace, proposedManifestPath, manifest);
    for (const [file, contents] of Object.entries(beforeCourses))
      await writePrivate(workspace, `before/${file}`, contents);
    if (course !== null)
      await writePrivate(workspace, `proposed/${path}`, course);
    await writePrivate(workspace, "inputs.json", json(settings));
    await writePrivate(workspace, "candidate.json", json(receipt(candidate)));
    await writePrivate(workspace, "decision.json", json(emptyDecisions));
    for (const [file, contents] of files)
      await writePrivate(workspace, `presentation/${file}`, contents);
    const report = handoff(
      workspace,
      settings,
      candidate,
      emptyDecisions,
      settings.port,
    );
    await writePrivate(workspace, "handoff.md", report);
    console.log(report);
  } catch (error) {
    await rm(workspace, { recursive: true, force: true });
    throw error;
  }
}

async function readCourses(
  manifest: string,
  slug: string,
  read: (path: string) => Promise<string>,
) {
  return Object.fromEntries(
    await Promise.all(
      baselineCoursePaths(manifest, slug).map(
        async (path) => [path, await read(path)] as const,
      ),
    ),
  );
}

async function main() {
  const root = await realpath(process.cwd());
  const [command, ...args] = process.argv.slice(2);
  if (command === "prepare") return prepare(root, args);
  if (command !== "status" && command !== "open")
    throw new Error(
      "Use course:review -- prepare <slug>, status <directory>, or open <directory>.",
    );
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: { port: { type: "string" } },
  });
  if (positionals.length !== 1)
    throw new Error(
      "Provide a review directory and optional unprivileged --port.",
    );
  const workspace = await openWorkspace(root, positionals[0]);
  const read = async (path: string) =>
    (await readPrivate(workspace, path)).toString("utf8");
  const settings = courseReviewSettings.parse(
    await readPrivateJson(workspace, "inputs.json"),
  );
  const { slug, remove, synthetic } = settings;
  const port = values.port ? reviewPort(values.port) : settings.port;
  const [cv, beforeManifest, manifest, course, files, stored] =
    await Promise.all([
      read(cvPath),
      read(beforeManifestPath),
      read(proposedManifestPath),
      remove ? null : read(`proposed/${coursePath(slug)}`),
      presentationFiles(`${workspace}/presentation`, "courses"),
      readPrivateJson(workspace, "candidate.json"),
    ]);
  const beforeCourses = await readCourses(beforeManifest, slug, (path) =>
    read(`before/${path}`),
  );
  const candidate = prepareCourseCandidate(
    settings,
    { cv, beforeManifest, manifest, beforeCourses, course },
    presentationIdentity(files),
  );
  if (canonicalJson(stored) !== canonicalJson(receipt(candidate)))
    throw new Error(
      "Review snapshot changed. Prepare and review a new candidate.",
    );
  const records = validateDecisions(
    candidate,
    await readPrivateJson(workspace, "decision.json"),
  );
  console.log(handoff(workspace, settings, candidate, records, port));
  if (command === "open")
    await serveEditorialPreview(root, workspace, files, port, {
      identity: candidate.id,
      synthetic,
      locales: Object.fromEntries(
        candidate.locales.map(({ locale, cv }) => [
          locale,
          { cv, fallback: [] },
        ]),
      ),
      courses: candidate.courses,
    });
}

try {
  await main();
} catch (error) {
  const diagnostic =
    error instanceof ContentValidationError
      ? error.issues
          .map(({ line, message }) => `Line ${line}: ${message}`)
          .join(" ")
      : error instanceof TranslationValidationError ||
          (error instanceof Error &&
            error.constructor === Error &&
            !("code" in error))
        ? error.message
        : "Check the review command, private files and candidate inputs.";
  console.error(`Course review stopped. ${diagnostic}`);
  process.exitCode = 1;
}
