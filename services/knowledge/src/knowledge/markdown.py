"""CommonMark token projection matching the existing mdast plain-text contract."""
from __future__ import annotations

import re
from dataclasses import dataclass, field

from markdown_it import MarkdownIt

from .validation import PRIVATE_FIELD, fail, safe_destination, js_trim


@dataclass
class Node:
    type: str
    children: list[Node] = field(default_factory=list)
    value: str | None = None
    url: str | None = None
    level: int = 0
    start: int = 0
    end: int = 0
    line: int = 1
    info: str = ""


def parse(markdown: str) -> Node:
    parser = MarkdownIt("commonmark")
    # Unsafe destinations must become nodes and be rejected, rather than silently
    # becoming literal text under markdown-it's renderer-oriented URL defaults.
    parser.validateLink = lambda _value: True
    parser.normalizeLink = lambda value: value
    parser.normalizeLinkText = lambda value: value
    env = {}
    tokens = parser.parse(markdown, env)
    lines = markdown.splitlines(keepends=True)
    offsets = [0]
    for line in lines:
        offsets.append(offsets[-1] + len(line))
    root = Node("root")
    types = {"bullet_list": "list", "ordered_list": "list", "list_item": "listItem",
             "strong": "strong", "em": "emphasis", "paragraph": "paragraph", "link": "link"}

    def project(items, target):
        stack = [target]
        for token in items:
            if token.type == "inline":
                project(token.children or [], stack[-1])
                continue
            if token.nesting == -1:
                stack.pop()
                continue
            typ = token.type.removesuffix("_open")
            kind = types.get(typ, typ)
            node = Node(kind)
            if token.map:
                node.start = offsets[token.map[0]]
                node.end = offsets[token.map[1]]
                # mdast block positions exclude the terminal line ending.
                if node.end and markdown[node.end - 1:node.end] == "\n":
                    node.end -= 1
                node.line = token.map[0] + 1
            if typ == "heading":
                node.level = int(token.tag[1])
            elif token.type in ("fence", "code_block"):
                node.type, node.value = "code", token.content.removesuffix("\n")
                node.info = " ".join(token.info.strip().split(None, 1))
            elif token.type in ("html_inline", "html_block"):
                node.type, node.value = "html", token.content
            elif token.type == "code_inline":
                node.type, node.value = "inlineCode", token.content
            elif token.type == "softbreak":
                node.type, node.value = "text", "\n"
            elif token.type == "hardbreak":
                node.type = "break"
            elif token.type == "text":
                node.value = token.content
            elif token.type == "image":
                alt = Node("paragraph")
                project(token.children or [], alt)
                node.type, node.value, node.url = "image", plain(alt), token.attrGet("src")
            elif typ == "link":
                node.url = token.attrGet("href")
            stack[-1].children.append(node)
            if token.nesting == 1:
                stack.append(node)
    project(tokens, root)
    # mdast retains definitions as empty plain-text blocks. markdown-it stores
    # them outside the token stream; restore their positions and safety checks.
    for reference in env.get("references", {}).values():
        start, end = reference["map"]
        root.children.append(Node("definition", url=reference["href"], start=offsets[start], end=offsets[end], line=start + 1))
    root.children.sort(key=lambda node: node.start)
    return root


def plain(node: Node, course: bool = False) -> str:
    if node.type == "break":
        return "" if course else "\n"
    if node.value is not None:
        return node.value
    separator = "\n" if node.type in ("root", "list", "listItem", "blockquote") else ""
    return separator.join(plain(child, course) for child in node.children)


def walk(node):
    yield node
    for child in node.children:
        yield from walk(child)


def safe_markdown(markdown: str, offset: int = 0, course: bool = False) -> Node:
    tree = parse(markdown)
    for node in walk(tree):
        if node.type == "html":
            fail("markdown", "Raw HTML is not allowed", offset + node.line)
        if node.url and not safe_destination(node.url, course):
            fail("markdown.url", "Unsafe Markdown destination", offset + node.line)
    for index, line in enumerate(markdown.split("\n")):
        if PRIVATE_FIELD.search(line.replace("**", "")):
            fail("markdown", "Prohibited structured private-contact field", offset + index + 1)
    return tree


def frontmatter(source: str):
    from .validation import normalized_source, read_yaml
    source = normalized_source(source)
    lines = source.split("\n")
    try:
        close = lines.index("---", 1)
    except ValueError:
        close = -1
    if lines[0] != "---" or close < 0:
        fail("meta", "Expected opening and closing YAML frontmatter delimiters")
    return read_yaml("\n".join(lines[1:close]), 1), "\n".join(lines[close + 1:]), close + 1


def heading(node: Node, course: bool):
    match = re.fullmatch(r"(.*?)\s+\{#([^{}]+)\}", plain(node, course))
    if not match or not js_trim(match[1]) or not re.fullmatch(r"[a-z][a-z0-9]*(?:-[a-z0-9]+)*", match[2]):
        fail("heading", "Heading requires a visible title and explicit lowercase kebab-case ID", node.line)
    return match[2], match[1]


def sections(markdown: str, headings, course: bool):
    result = []
    for order, (node, identifier, title) in enumerate(headings):
        end = headings[order + 1][0].start if order + 1 < len(headings) else len(markdown)
        body = markdown[node.end:end].strip("\n")
        result.append(dict(id=identifier, title=title, level=node.level, markdown=body,
                           plainText=plain(parse(body), course), order=order))
    return result
