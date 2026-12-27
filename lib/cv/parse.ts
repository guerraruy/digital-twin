import { fromMarkdown } from "mdast-util-from-markdown";
import { isAlias, isNode, LineCounter, parseDocument, visit } from "yaml";
import type { z } from "zod";
import {
  cvMetaSchema,
  employmentSchema,
  isPublicUrl,
  stableIdSchema,
  type CvContent,
  type CvDocument,
  type CvSection,
} from "./schema.ts";
import { normalizeCv } from "./normalize.ts";

type MarkdownNode = ReturnType<typeof fromMarkdown>["children"][number];
export type CvIssue = { line: number; field: string; message: string };
export class CvValidationError extends Error {
  issues: CvIssue[];
  constructor(issues: CvIssue[]) {
    super("CV validation failed");
    this.name = "CvValidationError";
    this.issues = issues;
  }
}

function fail(line: number, field: string, message: string): never {
  throw new CvValidationError([{ line, field, message }]);
}

// No source excerpts or input values enter diagnostic messages.
function readYaml(source: string, offset: number, field: string) {
  const lineCounter = new LineCounter();
  const doc = parseDocument(source, {
    lineCounter,
    uniqueKeys: true,
    schema: "core",
    customTags: [],
  });
  const problem = [...doc.errors, ...doc.warnings][0];
  if (problem) {
    fail(
      offset + lineCounter.linePos(problem.pos[0]).line,
      field,
      "Invalid YAML: check syntax, duplicate keys and unsupported tags",
    );
  }
  visit(doc, (_key, node) => {
    if (isAlias(node)) fail(offset + 1, field, "YAML aliases are not allowed");
  });
  return {
    value: doc.toJS({ maxAliasCount: 0 }) as unknown,
    lineFor(path: PropertyKey[]) {
      for (let length = path.length; length > 0; length--) {
        const node = doc.getIn(path.slice(0, length), true);
        if (isNode(node) && node.range) {
          return offset + lineCounter.linePos(node.range[0]).line;
        }
      }
      return offset + 1;
    },
  };
}

function validate<T>(
  schema: z.ZodType<T>,
  yaml: ReturnType<typeof readYaml>,
  field: string,
): T {
  const result = schema.safeParse(yaml.value);
  if (!result.success) {
    throw new CvValidationError(
      result.error.issues.map((issue) => ({
        line: yaml.lineFor(
          issue.code === "unrecognized_keys"
            ? [...issue.path, issue.keys[0]]
            : issue.path,
        ),
        field: [field, ...issue.path].join("."),
        message:
          issue.code === "unrecognized_keys"
            ? "Unknown or prohibited field; only documented public fields are allowed"
            : issue.message,
      })),
    );
  }
  return result.data;
}

function plain(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  const item = node as {
    type: string;
    value?: string;
    alt?: string;
    children?: unknown[];
  };
  if (item.type === "image") return item.alt ?? "";
  if (item.type === "break") return "\n";
  if (item.value !== undefined) return item.value;
  return (item.children ?? [])
    .map(plain)
    .join(
      ["root", "list", "listItem", "blockquote"].includes(item.type)
        ? "\n"
        : "",
    );
}

const roots = new Set([
  "summary",
  "skills",
  "experience",
  "education",
  "projects",
  "certifications",
  "languages",
  "contact",
]);
const privateField =
  /(?:^|[\s{,])(?:["']?)(?:phone|mobile|telephone|whatsapp|fax|cellphone)(?:[-_ ]?number)?(?:["']?)\s*:/i;

function checkBodySafety(node: unknown, offset: number): void {
  if (!node || typeof node !== "object") return;
  const item = node as {
    type: string;
    url?: string;
    children?: unknown[];
    position?: { start: { line: number } };
  };
  const line = offset + (item.position?.start.line ?? 1);
  if (item.type === "html")
    fail(line, "markdown", "Raw HTML is not allowed; use Markdown");
  if (item.url) {
    const safe =
      isPublicUrl(item.url) ||
      /^#[a-z][a-z0-9-]*$/.test(item.url) ||
      /^mailto:[^\s?@]+@[^\s?@]+$/.test(item.url);
    if (!safe)
      fail(
        line,
        "markdown.url",
        "Expected HTTPS, a local anchor or professional mailto link",
      );
  }
  item.children?.forEach((child) => checkBodySafety(child, offset));
}

export function parseCv(input: string): CvDocument {
  const source = input
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .normalize("NFC");
  const lines = source.split("\n");
  if (lines[0] !== "---")
    fail(1, "meta", "Expected opening YAML frontmatter delimiter (---)");
  const close = lines.indexOf("---", 1);
  if (close < 0)
    fail(1, "meta", "Expected closing YAML frontmatter delimiter (---)");
  const meta = validate(
    cvMetaSchema,
    readYaml(lines.slice(1, close).join("\n"), 1, "meta"),
    "meta",
  );
  const courses = meta.selectedCourses ?? [];
  if (
    new Set(courses.map((c) => c.id)).size !== courses.length ||
    courses.some((c, i) => i > 0 && c.completedAt > courses[i - 1].completedAt)
  )
    fail(
      2,
      "meta.selectedCourses",
      "Select unique courses in descending completion order",
    );
  const urls = [
    meta.siteUrl,
    ...meta.links.map((link) => link.url),
    ...courses.map((c) => c.certificateUrl),
  ].filter((value): value is string => value !== undefined);
  if (new Set(urls.map((url) => new URL(url).href)).size !== urls.length) {
    fail(2, "meta.links", "Public URLs must be unique (including siteUrl)");
  }
  const offset = close + 1;
  const markdown = lines.slice(offset).join("\n");
  const tree = fromMarkdown(markdown);
  checkBodySafety(tree, offset);
  markdown.split("\n").forEach((line, index) => {
    if (privateField.test(line.replace(/\*\*/g, ""))) {
      fail(
        offset + index + 1,
        "markdown",
        "Prohibited structured private-contact field",
      );
    }
  });

  const headings: {
    node: Extract<MarkdownNode, { type: "heading" }>;
    id: string;
    title: string;
  }[] = [];
  const ids = new Set<string>();
  let root = "";
  let parentLevel = 0;
  for (const node of tree.children) {
    if (node.type !== "heading") {
      if (!headings.length)
        fail(
          offset + (node.position?.start.line ?? 1),
          "markdown",
          "Content must start with an identified section heading",
        );
      continue;
    }
    const line = offset + (node.position?.start.line ?? 1);
    const label = plain(node);
    if (!label.trim())
      fail(line, "heading.title", "Heading requires a visible title");
    const match = /^(.*?)\s+\{#([^{}]+)\}$/.exec(label);
    // Unindexed fourth-level display labels belong to the preceding indexed section.
    if (!match && node.depth === 4 && headings.length && !label.includes("{#"))
      continue;
    if (!match)
      fail(line, "heading.id", "Heading requires an explicit {#stable-id}");
    const [, title, id] = match;
    if (!stableIdSchema.safeParse(id).success)
      fail(line, "heading.id", "Use a lowercase kebab-case stable ID");
    if (!title.trim())
      fail(line, "heading.title", "Heading requires a visible title");
    if (ids.has(id)) fail(line, "heading.id", "Duplicate heading identifier");
    if (node.depth > 4)
      fail(
        line,
        "heading.level",
        "Only heading levels 1 through 4 are supported",
      );
    if (node.depth <= 2) {
      if (!roots.has(id))
        fail(line, "heading.id", "Unknown top-level section identifier");
      root = id;
      parentLevel = node.depth;
    } else {
      if (!root || !id.startsWith(`${root}-`) || node.depth > parentLevel + 1) {
        fail(
          line,
          "heading.id",
          "Nested heading must follow its parent and use the root section ID prefix",
        );
      }
      parentLevel = node.depth;
    }
    ids.add(id);
    headings.push({ node, id, title });
  }
  if (!headings.length)
    fail(offset + 1, "markdown", "At least one identified section is required");

  const sections: CvSection[] = headings.map(({ node, id, title }, order) => {
    const start = node.position!.end.offset!;
    const end =
      headings[order + 1]?.node.position?.start.offset ?? markdown.length;
    const body = markdown.slice(start, end).replace(/^\n+|\n+$/g, "");
    return {
      id,
      title,
      level: node.depth as CvSection["level"],
      markdown: body,
      plainText: plain(fromMarkdown(body)),
      order,
    };
  });

  if (courses.length) {
    const heading = sections.find((s) => s.id === "certifications");
    if (
      !heading ||
      heading.markdown.trim() ||
      sections.some((s) => s.id.startsWith("certifications-"))
    )
      fail(
        2,
        "meta.selectedCourses",
        "Selected courses require a single empty certifications heading",
      );
  }

  const experiences: CvContent["experiences"] = [];
  for (let index = 0; index < headings.length; index++) {
    const { node, id } = headings[index];
    if (!id.startsWith("experience-") || node.depth !== 3) continue;
    const start = node.position!.end.offset!;
    const nextEntry = headings
      .slice(index + 1)
      .find((heading) => heading.node.depth <= 3);
    const end = nextEntry?.node.position?.start.offset ?? markdown.length;
    const body = markdown.slice(start, end).replace(/^\n+|\n+$/g, "");
    const entryTree = fromMarkdown(body);
    const blocks = entryTree.children.filter(
      (child) =>
        child.type === "code" &&
        child.lang === "yaml" &&
        child.meta === "cv-experience",
    );
    const line = offset + node.position!.start.line;
    if (blocks.length !== 1 || entryTree.children[0] !== blocks[0]) {
      fail(
        line,
        "experience",
        "Employment must start with exactly one fenced yaml cv-experience block",
      );
    }
    const block = blocks[0];
    if (block.type !== "code")
      throw new Error("Expected an employment code block");
    const leadingNewlines = /^\n*/.exec(markdown.slice(start, end))![0].length;
    const blockLine =
      offset +
      markdown
        .slice(0, start + leadingNewlines + block.position!.start.offset!)
        .split("\n").length;
    const employment = validate(
      employmentSchema,
      readYaml(block.value, blockLine, "experience"),
      "experience",
    );
    const entryBody = body
      .slice(block.position!.end.offset!)
      .replace(/^\n+|\n+$/g, "");
    const plainText = plain(fromMarkdown(entryBody));
    if (!plainText.trim())
      fail(
        line,
        "experience.body",
        "Employment requires a nonempty factual body",
      );
    experiences.push({ id, ...employment, markdown: entryBody, plainText });
    // Structured employment facts live in experiences, not raw YAML formatting.
    const sectionBody = sections[index].markdown
      .slice(block.position!.end.offset!)
      .replace(/^\n+|\n+$/g, "");
    sections[index].markdown = sectionBody;
    sections[index].plainText = plain(fromMarkdown(sectionBody));
  }
  for (const node of tree.children) {
    if (
      node.type === "code" &&
      node.lang === "yaml" &&
      node.meta === "cv-experience"
    ) {
      const owner = headings.findLast(
        (heading) =>
          heading.node.position!.start.offset! < node.position!.start.offset!,
      );
      if (!owner?.id.startsWith("experience-") || owner.node.depth !== 3) {
        fail(
          offset + node.position!.start.line,
          "experience",
          "Employment blocks belong directly under an experience entry",
        );
      }
    }
  }
  const groups = (prefix: string) =>
    sections
      .filter(
        (section) => section.level === 3 && section.id.startsWith(`${prefix}-`),
      )
      .map(({ id, title, markdown, plainText }) => ({
        id,
        title,
        markdown,
        plainText,
      }));
  return normalizeCv({
    meta,
    sections,
    experiences,
    skills: groups("skills"),
    projects: groups("projects"),
  });
}
