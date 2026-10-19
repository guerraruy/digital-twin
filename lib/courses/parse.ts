import { z } from "zod";
import {
  fail,
  normalizedSource,
  plain,
  readYaml,
  safeMarkdown,
} from "../content/validation.ts";
import { stableIdSchema, calendarDate } from "../cv/schema.ts";
import {
  courseMetaSchema,
  exerciseSchema,
  moduleProgressSchema,
  type CourseDocument,
} from "./schema.ts";

/** Dates are optional when unknown; completion always needs explicit owner evidence. */
function checkProgress(
  value: {
    startedAt?: string | null;
    completedAt?: string | null;
    completionConfirmed?: true;
    completionEvidence?: string;
  },
  status: string,
  asOf: string,
  line: number,
) {
  if (
    (value.startedAt && value.startedAt > asOf) ||
    (value.completedAt && value.completedAt > asOf)
  )
    fail(line, "progress", "Known learning dates must not be in the future");
  if (
    value.startedAt &&
    value.completedAt &&
    value.completedAt < value.startedAt
  )
    fail(line, "progress", "Completion must not precede start");
  if (status === "completed") {
    if (!value.completionConfirmed || !value.completionEvidence)
      fail(
        line,
        "progress",
        "Completed learning requires owner confirmation and supplied evidence; dates may remain unknown",
      );
  } else if (
    value.completedAt ||
    value.completionConfirmed ||
    value.completionEvidence
  )
    fail(line, "progress", "Incomplete learning cannot claim completion");
  if ((status === "planned" || status === "not_started") && value.startedAt)
    fail(line, "progress", "Unstarted learning cannot have a start date");
}

export function parseCourse(
  input: string,
  asOf = new Date().toISOString().slice(0, 10),
): CourseDocument {
  if (!calendarDate.safeParse(asOf).success)
    fail(1, "validationDate", "Expected a real validation date");
  const source = normalizedSource(input);
  const lines = source.split("\n");
  const close = lines.indexOf("---", 1);
  if (lines[0] !== "---" || close < 0)
    fail(1, "meta", "Expected opening and closing YAML frontmatter delimiters");
  const meta = readYaml(
    lines.slice(1, close).join("\n"),
    courseMetaSchema,
    1,
    "meta",
  );
  const offset = close + 1;
  const markdown = lines.slice(offset).join("\n");
  const tree = safeMarkdown(markdown, offset);
  const headings: {
    node: Extract<(typeof tree.children)[number], { type: "heading" }>;
    id: string;
    title: string;
  }[] = [];
  const roots = ["overview", "syllabus", "progress", "exercises", "notes"];
  const ids = new Set<string>();
  let root = "";
  for (const node of tree.children) {
    const line = offset + (node.position?.start.line ?? 1);
    if (node.type !== "heading") {
      if (!headings.length)
        fail(line, "heading", "Content must start with overview");
      // Nested headings cannot create render-only anchors omitted by the contract.
      const nestedHeading = (item: unknown): boolean => {
        const child = item as { type: string; children?: unknown[] };
        return (
          child.type === "heading" || (child.children ?? []).some(nestedHeading)
        );
      };
      if (nestedHeading(node))
        fail(line, "heading", "Headings must be top-level Markdown blocks");
      continue;
    }
    const match = /^(.*?)\s+\{#([^{}]+)\}$/.exec(plain(node));
    if (
      !match ||
      !match[1].trim() ||
      !stableIdSchema.safeParse(match[2]).success
    )
      fail(
        line,
        "heading",
        "Heading requires a visible title and explicit lowercase kebab-case ID",
      );
    const [, title, id] = match;
    if (ids.has(id)) fail(line, "heading", "Duplicate anchor identifier");
    const isModule =
      node.depth === 3 && root === "syllabus" && !roots.includes(id);
    if (!isModule) {
      if (
        id !==
          roots[headings.filter((heading) => heading.node.depth < 3).length] ||
        node.depth !== (id === "overview" ? 1 : 2)
      )
        fail(
          line,
          "heading",
          "Expected overview, syllabus, progress, exercises and notes in order; modules use level 3 under syllabus",
        );
      root = id;
    }
    ids.add(id);
    headings.push({ node, id, title });
  }
  if (roots.some((id) => !ids.has(id)))
    fail(offset + 1, "heading", "All documented course sections are required");
  const sections = headings.map(({ node, id, title }, order) => {
    const body = markdown
      .slice(
        node.position!.end.offset!,
        headings[order + 1]?.node.position!.start.offset ?? markdown.length,
      )
      .replace(/^\n+|\n+$/g, "");
    return {
      id,
      title,
      level: node.depth,
      markdown: body,
      plainText: plain(safeMarkdown(body, 0)),
      order,
    };
  });
  function block<T>(id: string, tag: string, schema: z.ZodType<T>): T {
    const index = headings.findIndex((heading) => heading.id === id);
    const section = sections[index];
    const bodyTree = safeMarkdown(section.markdown, 0);
    if (bodyTree.children.length !== 1)
      fail(
        offset + headings[index].node.position!.start.line,
        id,
        "Expected exactly one documented YAML data block",
      );
    const node = bodyTree.children[0];
    if (node.type !== "code" || node.lang !== "yaml" || node.meta !== tag)
      fail(
        offset + headings[index].node.position!.start.line,
        id,
        "Expected the documented fenced YAML data block",
      );
    const blockStart = markdown.indexOf(
      section.markdown,
      headings[index].node.position!.end.offset!,
    );
    const lineOffset =
      offset + markdown.slice(0, blockStart).split("\n").length;
    return readYaml(node.value, schema, lineOffset, id);
  }
  const progress = block(
    "progress",
    "course-progress",
    z.array(moduleProgressSchema).min(1),
  );
  const exercises = block(
    "exercises",
    "course-exercises",
    z.array(exerciseSchema),
  );
  const moduleSections = sections.filter((section) => section.level === 3);
  if (!moduleSections.length)
    fail(offset + 1, "syllabus", "At least one syllabus module is required");
  if (
    new Set(progress.map((item) => item.moduleId)).size !== progress.length ||
    progress.length !== moduleSections.length ||
    progress.some(
      (item) => !moduleSections.some((section) => section.id === item.moduleId),
    )
  )
    fail(
      offset + 1,
      "progress",
      "Progress must match every syllabus module exactly once",
    );
  checkProgress(meta, meta.learningStatus, asOf, 2);
  for (const item of progress) {
    checkProgress(
      item,
      item.status,
      asOf,
      offset +
        headings.find((heading) => heading.id === "progress")!.node.position!
          .start.line,
    );
    if (
      (meta.learningStatus === "planned" && item.status !== "not_started") ||
      (meta.learningStatus === "completed" && item.status !== "completed")
    )
      fail(
        2,
        "learningStatus",
        "Course and module learning progress contradict each other",
      );
    if (
      [item.startedAt, item.completedAt].some(
        (date) =>
          date &&
          ((meta.startedAt && date < meta.startedAt) ||
            (meta.completedAt && date > meta.completedAt)),
      )
    )
      fail(2, "progress", "Module dates must fit known course dates");
  }
  if (meta.certificateUrl && meta.learningStatus !== "completed")
    fail(
      2,
      "certificateUrl",
      "A completion certificate requires completed learning",
    );
  if (new Set(exercises.map((item) => item.id)).size !== exercises.length)
    fail(offset + 1, "exercises", "Exercise IDs must be unique");
  for (const item of exercises) {
    const moduleProgress = progress.find(
      (module) => module.moduleId === item.moduleId,
    );
    if (
      !moduleProgress ||
      moduleProgress.status === "not_started" ||
      meta.learningStatus === "planned"
    )
      fail(
        offset + 1,
        "exercises",
        "Completed exercises require a known studied module",
      );
    if (
      item.completedAt &&
      (item.completedAt > asOf ||
        (meta.startedAt && item.completedAt < meta.startedAt) ||
        (moduleProgress.startedAt &&
          item.completedAt < moduleProgress.startedAt) ||
        (meta.completedAt && item.completedAt > meta.completedAt))
    )
      fail(
        offset + 1,
        "exercises",
        "Exercise dates must fit known learning dates",
      );
  }
  return {
    meta,
    sections,
    modules: moduleSections.map((section) => ({
      ...section,
      progress: progress.find((item) => item.moduleId === section.id)!,
    })),
    exercises,
  };
}
