import { lstat, readFile, realpath } from "node:fs/promises";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { z } from "zod";
import { fail, readYaml } from "../content/validation.ts";
import { parseCourse } from "../courses/parse.ts";
import type { CourseDocument } from "../courses/schema.ts";
import { parseCv } from "../cv/parse.ts";
import { parseProject } from "../projects/parse.ts";
import type { ProjectDocument } from "../projects/schema.ts";
import { readProjectMedia } from "../projects/media.ts";
import { stableIdSchema, type CvDocument } from "../cv/schema.ts";

export const sourceEntrySchema = z.strictObject({
  id: stableIdSchema,
  source_type: z.enum(["cv", "course", "project"]),
  path: z
    .string()
    .regex(
      /^content\/(?:cv\.md|(?:courses|projects)\/[a-z][a-z0-9]*(?:-[a-z0-9]+)*\.md)$/,
    ),
  visibility: z.enum(["public", "private"]),
  status: z.enum(["draft", "approved", "revoked"]),
});
export const manifestSchema = z.strictObject({
  sources: z.array(sourceEntrySchema),
});
export type SourceEntry = z.infer<typeof sourceEntrySchema>;
export type SourceManifest = z.infer<typeof manifestSchema>;
export type PublicSource = { rawSourceHash: string } & (
  | { entry: SourceEntry & { source_type: "course" }; document: CourseDocument }
  | { entry: SourceEntry & { source_type: "cv" }; document: CvDocument }
  | {
      entry: SourceEntry & { source_type: "project" };
      document: ProjectDocument;
    }
);

export function parseManifest(input: string): SourceManifest {
  const manifest = readYaml(input, manifestSchema);
  const ids = new Set<string>();
  const paths = new Set<string>();
  for (const entry of manifest.sources) {
    if (ids.has(entry.id) || paths.has(entry.path))
      fail(1, "manifest.sources", "Source IDs and paths must be unique");
    if (
      (entry.source_type === "cv" && entry.path !== "content/cv.md") ||
      (entry.source_type === "course" &&
        !entry.path.startsWith("content/courses/")) ||
      (entry.source_type === "project" &&
        !entry.path.startsWith("content/projects/"))
    )
      fail(
        1,
        "manifest.sources",
        "Source type and canonical path must match; templates cannot be registered",
      );
    ids.add(entry.id);
    paths.add(entry.path);
  }
  return manifest;
}

export function isPublicApproved(entry: SourceEntry) {
  return entry.visibility === "public" && entry.status === "approved";
}

export function parseRegisteredCourse(entry: SourceEntry, source: string) {
  const document = parseCourse(source);
  if (
    document.meta.id !== entry.id ||
    entry.path !== `content/courses/${document.meta.slug}.md`
  )
    fail(
      1,
      "manifest.sources",
      "Course source ID, slug and path must match the manifest",
    );
  return document;
}

export function parseRegisteredProject(entry: SourceEntry, source: string) {
  const document = parseProject(source);
  if (
    document.meta.id !== entry.id ||
    entry.path !== `content/projects/${document.meta.slug}.md`
  )
    fail(
      1,
      "manifest.sources",
      "Project source ID, slug and path must match the manifest",
    );
  return document;
}

export function assertCvProjectSelection(
  cv: CvDocument,
  entries: SourceEntry[],
) {
  const root = cv.sections.find(({ id }) => id === "projects");
  if (root && (root.markdown.trim() || !cv.projects.length))
    fail(
      1,
      "cv.projects",
      "Select projects using individual project headings and reviewed summaries.",
    );
  for (const project of cv.projects) {
    const slug = project.id.slice("projects-".length);
    if (
      !project.markdown.trim() ||
      !entries.some(
        (source) =>
          source.source_type === "project" &&
          source.path === `content/projects/${slug}.md` &&
          isPublicApproved(source),
      )
    )
      fail(
        1,
        "cv.projects",
        "CV selection must reference an approved portfolio project and include a reviewed summary.",
      );
  }
}

/** Only the reviewed projection can appear. Unrelated syllabus edits do not invalidate it. */
export function assertCvCourseSelection(
  cv: CvDocument,
  entries: SourceEntry[],
  courses: CourseDocument[],
) {
  for (const pin of cv.meta.selectedCourses ?? []) {
    const course = courses.find(({ meta }) => meta.id === pin.id)?.meta;
    if (
      !course ||
      course.learningStatus !== "completed" ||
      course.completionConfirmed !== true ||
      !entries.some(
        (entry) =>
          entry.source_type === "course" &&
          entry.id === pin.id &&
          entry.path === `content/courses/${course.slug}.md` &&
          isPublicApproved(entry),
      ) ||
      course.title !== pin.title ||
      course.provider !== pin.provider ||
      course.completedAt !== pin.completedAt ||
      course.certificateUrl !== pin.certificateUrl
    )
      fail(
        1,
        "cv.selectedCourses",
        "Review the CV selection and PDFs against the current approved, confirmed course records.",
      );
  }
}

/** No glob discovery or caller-supplied approval; validate the entire registry first. */
export async function resolvePublicSources(
  root: string,
): Promise<PublicSource[]> {
  const base = await realpath(root);
  async function readSafe(path: string) {
    const expected = resolve(base, path);
    // Reject symlinks at the file or directory boundary, even within this project.
    let current = base;
    for (const segment of path.split("/")) {
      current = resolve(current, segment);
      if ((await lstat(current)).isSymbolicLink())
        fail(
          1,
          "manifest.path",
          "Symlinked publication inputs are not allowed",
        );
    }
    if ((await realpath(expected)) !== expected)
      fail(
        1,
        "manifest.path",
        "Publication paths must resolve inside the project",
      );
    return readFile(expected, "utf8");
  }
  // Test/CLI roots can vary; the authority always remains content/sources.yaml.
  const manifest = parseManifest(await readSafe("content/sources.yaml"));
  const eligible: PublicSource[] = [];
  for (const entry of manifest.sources) {
    const source = await readSafe(entry.path);
    const rawSourceHash = createHash("sha256")
      .update(source, "utf8")
      .digest("hex");
    const approved = isPublicApproved(entry);
    if (entry.source_type === "course") {
      const document = parseRegisteredCourse(entry, source);
      if (approved)
        eligible.push({
          entry: { ...entry, source_type: "course" },
          document,
          rawSourceHash,
        });
    } else if (entry.source_type === "project") {
      // A revoked/draft source is never parsed or used as an asset authority.
      if (approved) {
        const document = parseRegisteredProject(entry, source);
        await Promise.all(
          document.meta.screenshots.map((media) =>
            readProjectMedia(base, document.meta.slug, media),
          ),
        );
        eligible.push({
          entry: { ...entry, source_type: "project" },
          document,
          rawSourceHash,
        });
      }
    } else {
      // The sole canonical CV has no frontmatter source ID. Its manifest ID owns
      // publication identity; slug remains the separate CV presentation identity.
      const document = parseCv(source);
      if (approved)
        eligible.push({
          entry: { ...entry, source_type: "cv" },
          document,
          rawSourceHash,
        });
    }
  }
  for (const { document } of eligible) {
    if ("experiences" in document) {
      const entries = eligible.map(({ entry }) => entry);
      assertCvProjectSelection(document, entries);
      assertCvCourseSelection(
        document,
        entries,
        eligible.flatMap((s) => ("modules" in s.document ? [s.document] : [])),
      );
    }
  }
  return eligible;
}

export function sourceJsonSchema() {
  return {
    ...z.toJSONSchema(manifestSchema, { target: "draft-2020-12" }),
    $id: "urn:digital-twin:sources:1",
    title: "Source publication manifest v1",
    description:
      "Only explicit public/approved sources qualify. Semantic validation additionally enforces unique identities/paths, matching course and project IDs/slugs, canonical CV path, existing non-symlink files and template exclusion.",
  };
}
