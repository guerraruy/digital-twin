"""Canonical CV adapter; mirrors lib/cv/parse.ts without inference."""
from ..markdown import frontmatter, heading, parse, plain, safe_markdown, sections
from ..models import CvContent, CvMeta, Employment
from ..normalize import normalize_cv
from ..validation import fail, normalized_url, js_trim, read_yaml, validate

ROOTS = {"summary", "skills", "experience", "education", "projects", "certifications", "languages", "contact"}


def parse_cv(source: str):
    meta, markdown, offset = frontmatter(source)
    meta = validate(CvMeta, meta, "meta", 2)
    urls = [meta["siteUrl"]] if "siteUrl" in meta else []
    urls.extend(link["url"] for link in meta["links"])
    courses = meta.get("selectedCourses", [])
    if (len({c["id"] for c in courses}) != len(courses)
            or any(a["completedAt"] < b["completedAt"] for a, b in zip(courses, courses[1:]))):
        fail("meta.selectedCourses", "Select unique courses in descending completion order", 2)
    urls.extend(c["certificateUrl"] for c in courses)
    if len({normalized_url(url) for url in urls}) != len(urls):
        fail("meta.links", "Public URLs must be unique", 2)
    tree = safe_markdown(markdown, offset)
    headings, ids, root, parent_level = [], set(), "", 0
    for node in tree.children:
        if node.type != "heading":
            if not headings:
                fail("markdown", "Content must start with an identified section heading", offset + node.line)
            continue
        label = plain(node)
        if "{#" not in label and node.level == 4 and headings and js_trim(label):
            continue
        identifier, title = heading(node, False)
        if identifier in ids or node.level > 4:
            fail("heading", "Duplicate identifier or unsupported heading level", offset + node.line)
        if node.level <= 2:
            if identifier not in ROOTS:
                fail("heading", "Unknown top-level section identifier", offset + node.line)
            root, parent_level = identifier, node.level
        else:
            if not root or not identifier.startswith(root + "-") or node.level > parent_level + 1:
                fail("heading", "Nested heading must follow its parent and use the root prefix", offset + node.line)
            parent_level = node.level
        ids.add(identifier)
        headings.append((node, identifier, title))
    if not headings:
        fail("markdown", "At least one identified section is required", offset + 1)
    result_sections = sections(markdown, headings, False)
    if courses:
        root = next((s for s in result_sections if s["id"] == "certifications"), None)
        if not root or js_trim(root["markdown"]) or any(i.startswith("certifications-") for i in ids):
            fail("meta.selectedCourses", "Selected courses require a single empty certifications heading", 2)
    experiences = []
    for index, (node, identifier, _) in enumerate(headings):
        if not identifier.startswith("experience-") or node.level != 3:
            continue
        end = next((h.start for h, _, _ in headings[index + 1:] if h.level <= 3), len(markdown))
        body = markdown[node.end:end].strip("\n")
        entry_tree = parse(body)
        blocks = [n for n in entry_tree.children if n.type == "code" and n.info == "yaml cv-experience"]
        if len(blocks) != 1 or entry_tree.children[0] is not blocks[0]:
            fail("experience", "Employment must start with exactly one fenced yaml cv-experience block", offset + node.line)
        block = blocks[0]
        employment = validate(Employment, read_yaml(block.value, offset + node.line + block.line), "experience", offset + node.line)
        entry_body = body[block.end:].strip("\n")
        text = plain(parse(entry_body))
        if not js_trim(text):
            fail("experience.body", "Employment requires a nonempty factual body", offset + node.line)
        experiences.append(dict(id=identifier, **employment, markdown=entry_body, plainText=text))
        section_body = result_sections[index]["markdown"][block.end:].strip("\n")
        result_sections[index].update(markdown=section_body, plainText=plain(parse(section_body)))
    for node in tree.children:
        if node.type == "code" and node.info == "yaml cv-experience":
            owner = next(((h, identifier) for h, identifier, _ in reversed(headings) if h.start < node.start), None)
            if owner is None or owner[0].level != 3 or not owner[1].startswith("experience-"):
                fail("experience", "Employment blocks belong directly under an experience entry", offset + node.line)
    def groups(prefix):
        return [{k: section[k] for k in ("id", "title", "markdown", "plainText")}
                for section in result_sections if section["level"] == 3 and section["id"].startswith(prefix + "-")]
    content = dict(meta=meta, sections=result_sections, experiences=experiences, skills=groups("skills"), projects=groups("projects"))
    return normalize_cv(validate(CvContent, content))
