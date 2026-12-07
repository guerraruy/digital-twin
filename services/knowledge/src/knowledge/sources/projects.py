"""Canonical curated project Markdown. Source repository contents never enter this adapter."""
from __future__ import annotations

from ..markdown import frontmatter, heading, safe_markdown, walk
from ..models import ProjectDocument, ProjectMeta
from ..normalize import content_hash
from ..validation import fail, validate

PRESENTATION = ("overview", "problem", "functionality", "decision", "challenge")


def _safe_prose(markdown):
    tree = safe_markdown(markdown, course=True)
    if any(node.type in {"heading", "code", "image", "link", "definition"} for node in walk(tree)):
        fail("project.markdown", "Use prose or lists and declare links and images in metadata")


def parse_project(source):
    raw_meta, markdown, offset = frontmatter(source)
    meta = validate(ProjectMeta, raw_meta, "project.meta")
    tree = safe_markdown(markdown, offset, course=True)
    headings = [node for node in tree.children if node.type == "heading"]
    if not tree.children or tree.children[0].type != "heading" or len(headings) <= len(PRESENTATION):
        fail("project.sections", "Provide the presentation sections and the technical evidence")
    sections = []
    for order, node in enumerate(headings):
        identifier, title = heading(node, course=True)
        if node.level != 2 or (identifier != PRESENTATION[order] if order < len(PRESENTATION)
                              else not identifier.startswith("technical-")):
            fail("project.sections", "Provide ordered presentation headings followed by stable technical headings")
        end = headings[order + 1].start if order + 1 < len(headings) else len(markdown)
        body = markdown[node.end:end].strip("\n")
        if not body.strip():
            fail("project.sections", "Project sections must have a body")
        _safe_prose(body)
        sections.append(dict(id=identifier, title=title, markdown=body, order=order))
    technical = {section["id"] for section in sections[len(PRESENTATION):]}
    if (len(sections) != len({section["id"] for section in sections})
            or len(meta["screenshots"]) != len({image["file"] for image in meta["screenshots"]})
            or technical != set(meta["claims"])):
        fail("project.sections", "Project sections and media require unique IDs and one status per technical section")
    fields = {f'section.{section["id"]}.{field}': section[field] for section in sections
              for field in ("title", "markdown")}
    fields.update({f"architecture.{index}": value for index, value in enumerate(meta["architecture"])})
    fields.update({f'screenshot.{image["file"]}': image["alt"] for image in meta["screenshots"]})
    fields["provenance"] = meta["provenance"]
    locales = {"en-US", "it-IT", "pt-BR"} - {meta["sourceLocale"]}
    if set(meta["translations"]) != locales:
        fail("project.translations", "Each derived locale must cover every project field")
    for translations in meta["translations"].values():
        if set(translations) != set(fields):
            fail("project.translations", "Each derived locale must cover every project field")
        for key, text in fields.items():
            field = translations[key]
            if field["sourceTextHash"] != content_hash(text):
                fail("project.translations", "A translated project field is missing or stale")
            if key.endswith(".markdown"):
                _safe_prose(field["text"])
    return validate(ProjectDocument, dict(meta=meta, sections=sections), "project")


def image_type(file, data):
    if file.endswith(".png"):
        return data.startswith(b"\x89PNG\r\n\x1a\n")
    if file.endswith(".jpg"):
        return data.startswith(b"\xff\xd8\xff")
    return data[:4] == b"RIFF" and data[8:12] == b"WEBP"
