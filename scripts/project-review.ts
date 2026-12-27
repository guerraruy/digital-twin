import { validateBundle } from "../lib/cv/localize.ts";
import { projectVideo } from "../lib/projects/video.ts";
import { parseCv } from "../lib/cv/parse.ts";
import { isDeepStrictEqual, parseArgs } from "node:util";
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
  const { sources } = parseManifest(before);
  const index = sources.findIndex((entry) => entry.path === path);
  const original = sources[index];
  if (remove && !original)
    throw new Error("Select an existing registered project.");
  const document = parseDocument(before);
  let manifest = before;
  if (remove) {
    document.setIn(["sources", index, "status"], "revoked");
    manifest = document.toString();
  } else {
    const entry = {
      id: project!.meta.id,
      path,
      source_type: "project",
      visibility: values["publication-candidate"] ? "public" : "private",
      status: values["publication-candidate"] ? "approved" : "draft",
    };
    // A text-only update must preserve the registered manifest byte for byte.
    if (!isDeepStrictEqual(original, entry)) {
      if (original) document.setIn(["sources", index], entry);
      else document.addIn(["sources"], entry);
      manifest = document.toString();
    }
  }
  const workspace = await makeWorkspace(root, "project");
  const presentation = await presentationFiles(root, "projects");
  for (const [file, bytes] of presentation)
    await writePrivate(workspace, `presentation/${file}`, bytes);
  const cv = await readRegular(root, "content/cv.md");
  await writePrivate(workspace, sourcePaths.beforeCv, cv);
  await writePrivate(workspace, sourcePaths.beforeManifest, before);
  await writePrivate(workspace, sourcePaths.manifest, manifest);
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
  if (mode === "homepage") {
    const { values } = parseArgs({
      args: process.argv.slice(3),
      options: { port: { type: "string", default: "3460" } },
    });
    const port = Number(values.port);
    if (!Number.isInteger(port) || port < 1024 || port > 65535)
      throw new Error("Provide an unprivileged preview port.");
    return previewHomepage(port);
  }
  if (mode === "prepare") return prepare(process.argv.slice(3));
  if (!path || args.length || !["open", "status"].includes(mode))
    throw new Error(
      "Expected inspect, fields, prepare, status, open or homepage.",
    );
  const review = await loadProjectReview(root, path);
  const { workspace, options, candidate, bundles, changedFields } = review;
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
  return previewHomepage(options.port, review);
}

// A presentation-only preview uses the existing approved sources. A private
// candidate can replace its own card, append a new one or show a withdrawal.
async function previewHomepage(
  port: number,
  review?: Awaited<ReturnType<typeof loadProjectReview>>,
) {
  const sources = await resolvePublicSources(root);
  const projects = sources.flatMap(({ document }) =>
    "sections" in document && "claims" in document.meta
      ? [document as ReturnType<typeof parseProject>]
      : [],
  );
  const courses = sources.flatMap(({ document }) =>
    "modules" in document ? [document] : [],
  );
  const cv = sources.find(({ entry }) => entry.source_type === "cv")?.document;
  if (!cv || !("experiences" in cv)) throw new Error("Missing approved CV.");
  const bundles =
    review?.bundles ??
    (await readAllBundles()).map(({ input, locale }) => {
      const bundle = validateBundle(cv, input);
      if (bundle.locale !== locale)
        throw new Error("CV bundle locale mismatch.");
      return bundle;
    });
  const renderFiles = new Map(
    review?.presentation ?? (await presentationFiles(root, "projects")),
  );
  if (review) {
    const index = projects.findIndex(
      ({ meta }) => meta.slug === review.options.slug,
    );
    if (index >= 0) projects.splice(index, 1);
    if (review.project)
      projects.splice(index < 0 ? projects.length : index, 0, review.project);
  }
  for (const project of projects) {
    if (project.meta.id === projectVideo.projectId) {
      const path = `public${projectVideo.src}`;
      renderFiles.set(path, await readRegular(root, path));
    }
    for (const image of project.meta.screenshots) {
      const file = mediaPath(project.meta.slug, image.file);
      const bytes =
        review?.media.get(file) ??
        (await readProjectMedia(root, project.meta.slug, image)).bytes;
      renderFiles.set(
        file.replace(/^content\/projects\//, "public/project-media/"),
        bytes,
      );
    }
  }
  const workspace = review?.workspace ?? (await makeWorkspace(root, "project"));
  console.log(
    `Private local project preview at http://127.0.0.1:${port}/en-US#projects`,
  );
  await serveEditorialPreview(root, workspace, renderFiles, port, {
    identity: review?.candidate.id ?? "homepage-preview",
    synthetic: review?.options.synthetic ?? false,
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
