import { fromMarkdown } from "mdast-util-from-markdown";
import { isAlias, isNode, LineCounter, parseDocument, visit } from "yaml";
import type { z } from "zod";
import { isPublicUrl } from "../cv/schema.ts";

export class ContentValidationError extends Error {
  issues: { line: number; field: string; message: string }[];
  constructor(line: number, field: string, message: string) {
    super("Content validation failed");
    this.issues = [{ line, field, message }];
  }
}
export function fail(line: number, field: string, message: string): never {
  throw new ContentValidationError(line, field, message);
}

export function readYaml<T>(
  source: string,
  schema: z.ZodType<T>,
  offset = 0,
  field = "manifest",
): T {
  const lineCounter = new LineCounter();
  const doc = parseDocument(source, {
    lineCounter,
    uniqueKeys: true,
    schema: "core",
    customTags: [],
  });
  const problem = [...doc.errors, ...doc.warnings][0];
  if (problem)
    fail(
      offset + lineCounter.linePos(problem.pos[0]).line,
      field,
      "Invalid YAML: check syntax, duplicate keys and unsupported tags",
    );
  visit(doc, (_key, node) => {
    if (isAlias(node)) fail(offset + 1, field, "YAML aliases are not allowed");
  });
  const result = schema.safeParse(doc.toJS({ maxAliasCount: 0 }));
  if (!result.success) {
    const issue = result.error.issues[0];
    const node = doc.getIn(issue.path, true);
    const line =
      isNode(node) && node.range ? lineCounter.linePos(node.range[0]).line : 1;
    // Schema messages/unknown keys can contain untrusted values; never print them.
    fail(
      offset + line,
      [field, ...issue.path].join("."),
      "Invalid or prohibited field; check required values, dates, progress evidence and documented fields",
    );
  }
  return result.data;
}

export function normalizedSource(input: string): string {
  return input
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .normalize("NFC");
}

export function plain(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  const item = node as {
    type: string;
    value?: string;
    alt?: string;
    children?: unknown[];
  };
  if (item.type === "image") return item.alt ?? "";
  if (item.value !== undefined) return item.value;
  return (item.children ?? [])
    .map(plain)
    .join(
      ["root", "list", "listItem", "blockquote"].includes(item.type)
        ? "\n"
        : "",
    );
}

export function safeMarkdown(markdown: string, offset: number) {
  const tree = fromMarkdown(markdown);
  function check(node: unknown): void {
    const item = node as {
      type: string;
      url?: string;
      children?: unknown[];
      position?: { start: { line: number } };
    };
    const line = offset + (item.position?.start.line ?? 1);
    if (item.type === "html") fail(line, "markdown", "Raw HTML is not allowed");
    if (
      item.url &&
      !(
        isPublicUrl(item.url) ||
        /^#[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(item.url) ||
        /^mailto:[^\s?@]+@[^\s?@]+$/.test(item.url)
      )
    )
      fail(line, "markdown.url", "Unsafe Markdown destination");
    item.children?.forEach(check);
  }
  check(tree);
  markdown.split("\n").forEach((line, index) => {
    if (
      /(?:^|[\s{,])["']?(?:phone|mobile|telephone|whatsapp|fax|cellphone)(?:[-_ ]?number)?["']?\s*:/i.test(
        line.replace(/\*\*/g, ""),
      )
    )
      fail(
        offset + index + 1,
        "markdown",
        "Prohibited structured private-contact field",
      );
  });
  return tree;
}
