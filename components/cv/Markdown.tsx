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
  identifier?: string;
  alt?: string | null;
};

function render(
  node: MarkdownNode,
  key: number,
  anchorIds: readonly string[],
  newTabLabel?: string,
  definitions: ReadonlyMap<string, string> = new Map(),
): ReactNode {
  const children = node.children?.map((child, index) =>
    render(child, index, anchorIds, newTabLabel, definitions),
  );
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
    case "code":
      return (
        <pre key={key}>
          <code>{node.value}</code>
        </pre>
      );
    case "thematicBreak":
      return <hr key={key} />;
    case "definition":
      return null;
    case "image":
    case "imageReference":
      // No external image requests or HTML attributes from source content.
      return <span key={key}>{node.alt}</span>;
    case "link":
    case "linkReference": {
      const url = node.url ?? definitions.get(node.identifier ?? "");
      const external = !!url && isPublicUrl(url);
      const fragment =
        !!url && url.startsWith("#") && anchorIds.includes(url.slice(1));
      return external || fragment ? (
        <a
          key={key}
          href={url}
          {...(external && newTabLabel ? { target: "_blank" } : {})}
          rel={external ? "noopener noreferrer" : undefined}
        >
          {children}
          {external && newTabLabel && (
            <span className="sr-only"> ({newTabLabel})</span>
          )}
        </a>
      ) : (
        <span key={key}>{children}</span>
      );
    }
    // Raw HTML and unsupported nodes are never injected or executed.
    default:
      return <span key={key}>{node.value ?? children}</span>;
  }
}

export default function Markdown({
  text,
  anchorIds = [],
  newTabLabel,
}: {
  text: string;
  anchorIds?: readonly string[];
  newTabLabel?: string;
}) {
  const tree = fromMarkdown(text);
  const definitions = new Map(
    tree.children
      .filter((node) => node.type === "definition")
      .map((node) => [node.identifier, node.url]),
  );
  return (
    <div className="prose">
      {tree.children.map((node, index) =>
        render(node, index, anchorIds, newTabLabel, definitions),
      )}
    </div>
  );
}
