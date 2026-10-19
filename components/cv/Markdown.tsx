import { createElement, type ReactNode } from "react";
import { fromMarkdown } from "mdast-util-from-markdown";
import { isPublicUrl } from "../../lib/cv/schema";

type MarkdownNode = {
  type: string;
  value?: string;
  depth?: number;
  ordered?: boolean | null;
  start?: number | null;
  url?: string;
  children?: MarkdownNode[];
};

function render(node: MarkdownNode, key: number): ReactNode {
  const children = node.children?.map(render);
  switch (node.type) {
    case "text":
      return node.value;
    case "paragraph":
      return <p key={key}>{children}</p>;
    case "strong":
      return <strong key={key}>{children}</strong>;
    case "emphasis":
      return <em key={key}>{children}</em>;
    case "inlineCode":
      return <code key={key}>{node.value}</code>;
    case "list":
      return node.ordered ? (
        <ol key={key} start={node.start ?? 1}>
          {children}
        </ol>
      ) : (
        <ul key={key}>{children}</ul>
      );
    case "listItem":
      return <li key={key}>{children}</li>;
    case "heading":
      return createElement(
        `h${Math.max(4, node.depth ?? 4)}`,
        { key },
        children,
      );
    case "break":
      return <br key={key} />;
    case "blockquote":
      return <blockquote key={key}>{children}</blockquote>;
    case "link":
      return node.url && isPublicUrl(node.url) ? (
        <a key={key} href={node.url} rel="noopener noreferrer">
          {children}
        </a>
      ) : (
        <span key={key}>{children}</span>
      );
    // Raw HTML and unsupported nodes are never injected or executed.
    default:
      return <span key={key}>{node.value ?? children}</span>;
  }
}

export default function Markdown({ text }: { text: string }) {
  return <div className="prose">{fromMarkdown(text).children.map(render)}</div>;
}
