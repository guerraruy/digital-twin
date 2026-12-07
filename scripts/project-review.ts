import { parseCv } from "../lib/cv/parse.ts";
import { parseArgs } from "node:util";
import { dirname, resolve } from "node:path";
import { parseDocument } from "yaml";
import { stableIdSchema } from "../lib/cv/schema.ts";
import { cvPrintTemplateVersion } from "../lib/cv/print-template.ts";
import { readAllBundles } from "../lib/cv/translation-files.ts";
import {
  parseProject,
  localizeProject,
  projectFields,
  projectTextHash,
  readProjectDraft,
} from "../lib/projects/parse.ts";
import { mediaPath, readProjectMedia } from "../lib/projects/media.ts";
import { parseManifest, resolvePublicSources } from "../lib/rag/manifest.ts";
import { validateDecisions } from "./cv-review/candidate.ts";
import {
  editorInput,
  makeWorkspace,
  presentationFiles,
  readPrivateJson,
  readRegular,
  serveEditorialPreview,
  writePrivate,
} from "./cv-review/workspace.ts";
import { sourcePaths } from "./cv-review/snapshot.ts";
import {
  deriveProjectReview,
  loadProjectReview,
  projectPath,
} from "./project-review/snapshot.ts";
import { inspectRevision } from "./project-review/evidence.ts";

const root = process.cwd();

async function prepare(args: string[]) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      summary: { type: "string" },
      port: { type: "string" },
      synthetic: { type: "boolean" },
      "publication-candidate": { type: "boolean" },
      remove: { type: "boolean" },
    },
  });
  if (
    positionals.length !== 1 ||
    !values.summary?.trim() ||
    (values.synthetic && values["publication-candidate"])
  )
    throw new Error(
      "Provide one private project file or removal slug, a summary and compatible review options.",
    );
  const remove = !!values.remove;
  const source = remove ? null : await editorInput(root, positionals[0]);
  const project = source === null ? null : parseProject(source);
  const slug = project?.meta.slug ?? stableIdSchema.parse(positionals[0]);
  const path = projectPath(slug);
  const before = (await readRegular(root, "content/sources.yaml")).toString();
  const original = parseManifest(before).sources.find(
    (entry) => entry.path === path,
  );
  if (remove && !original)
    throw new Error("Select an existing registered project.");
  const document = parseDocument(before);
  const index = parseManifest(before).sources.findIndex(
    (entry) => entry.path === path,
  );
  if (remove) {
    document.setIn(["sources", index, "status"], "revoked");
  } else {
    const entry = {
      id: project!.meta.id,
      path,
      source_type: "project",
      visibility: values["publication-candidate"] ? "public" : "private",
      status: values["publication-candidate"] ? "approved" : "draft",
    };
    if (original) document.setIn(["sources", index], entry);
    else document.addIn(["sources"], entry);
  }
  const workspace = await makeWorkspace(root, "project");
  const presentation = await presentationFiles(root, "projects");
  for (const [file, bytes] of presentation)
    await writePrivate(workspace, `presentation/${file}`, bytes);
  const cv = await readRegular(root, "content/cv.md");
  await writePrivate(workspace, sourcePaths.beforeCv, cv);
  await writePrivate(workspace, sourcePaths.beforeManifest, before);
  await writePrivate(workspace, sourcePaths.manifest, document.toString());
  if (original)
    await writePrivate(
      workspace,
      `before/${path}`,
      await readRegular(root, path),
    );
  if (source !== null)
    await writePrivate(workspace, `proposed/${path}`, source);
  for (const image of project?.meta.screenshots ?? []) {
    const { bytes } = await readProjectMedia(
      dirname(resolve(positionals[0])),
      slug,
      image,
    );
    await writePrivate(
      workspace,
      `proposed/${mediaPath(slug, image.file)}`,
      bytes,
    );
  }
  await writePrivate(
    workspace,
    "inputs.json",
    JSON.stringify({
      slug,
      synthetic: !!values.synthetic,
      remove,
      summary: values.summary,
      port: values.port ? Number(values.port) : 3428,
      printTemplateVersion: cvPrintTemplateVersion(parseCv(cv.toString())),
      bundles: Object.fromEntries(
        (await readAllBundles()).map(({ locale, input }) => [locale, input]),
      ),
    }),
  );
  const { candidate, changedFields } = await deriveProjectReview(
    workspace,
    presentation,
  );
  await writePrivate(
    workspace,
    "candidate.json",
    JSON.stringify(candidate, null, 2),
  );
  await writePrivate(
    workspace,
    "decision.json",
    JSON.stringify({ editorialApproval: null, releaseAuthorization: null }),
  );
  console.log(
    JSON.stringify({ workspace, ...candidate, changedFields }, null, 2),
  );
}

async function main() {
  const [mode, path, ...args] = process.argv.slice(2);
  if (mode === "inspect" && path && args.length >= 2) {
    console.log(
      JSON.stringify(
        await inspectRevision(root, path, args[0], args.slice(1)),
        null,
        2,
      ),
    );
    return;
  }
  if (mode === "fields" && path && !args.length) {
    const project = readProjectDraft(await editorInput(root, path));
    console.log(
      JSON.stringify(
        Object.fromEntries(
          Object.entries(projectFields(project)).map(([key, text]) => [
            key,
            { sourceTextHash: projectTextHash(text), text },
          ]),
        ),
        null,
        2,
      ),
    );
    return;
  }
  if (mode === "prepare") return prepare(process.argv.slice(3));
  if (!path || args.length || !["open", "status"].includes(mode))
    throw new Error("Expected inspect, fields, prepare, status or open.");
  const review = await loadProjectReview(root, path);
  const {
    workspace,
    options,
    candidate,
    bundles,
    project,
    presentation,
    media,
    changedFields,
  } = review;
  const decisions = validateDecisions(
    { ...candidate, complete: true },
    await readPrivateJson(workspace, "decision.json"),
  );
  const origin = `http://127.0.0.1:${options.port}`;
  if (mode === "status") {
    console.log(
      JSON.stringify(
        {
          ...candidate,
          summary: options.summary,
          decisions,
          changedFields,
          views: bundles.map(({ locale }) => ({
            home: `${origin}/${locale}`,
            project: `${origin}/${locale}/projects/${options.slug}`,
            cv: `${origin}/${locale}/cv`,
          })),
        },
        null,
        2,
      ),
    );
    return;
  }
  const renderFiles = new Map(presentation);
  const projects = project ? [project] : [];
  const courses = (await resolvePublicSources(root)).flatMap(({ document }) =>
    "modules" in document ? [document] : [],
  );
  for (const [file, bytes] of media)
    renderFiles.set(
      file.replace(/^content\/projects\//, "public/project-media/"),
      bytes,
    );
  console.log(`Private local project preview at ${origin}/en-US`);
  await serveEditorialPreview(root, workspace, renderFiles, options.port, {
    identity: candidate.id,
    synthetic: options.synthetic,
    complete: true,
    locales: Object.fromEntries(
      bundles.map(({ locale, content }) => [
        locale,
        { cv: content, fallback: [] },
      ]),
    ),
    projects: Object.fromEntries(
      bundles.map(({ locale }) => [
        locale,
        projects.map((item) => localizeProject(item, locale)),
      ]),
    ) as Record<
      (typeof bundles)[number]["locale"],
      ReturnType<typeof localizeProject>[]
    >,
    projectCourses: courses,
  });
}
try {
  await main();
} catch (error) {
  console.error(
    error instanceof Error ? error.message : "Project review failed.",
  );
  process.exitCode = 1;
}
