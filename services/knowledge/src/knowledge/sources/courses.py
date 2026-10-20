"""Curated course adapter; learning evidence never grants publication."""
from datetime import datetime, timezone

from pydantic import TypeAdapter, ValidationError

from ..markdown import frontmatter, heading, parse, plain, safe_markdown, sections, walk
from ..models import CourseDocument, CourseMeta, Exercise, Progress
from ..validation import calendar_date, fail, read_yaml, validate


def check_progress(value, status, as_of, line):
    start, end = value.get("startedAt"), value.get("completedAt")
    if (start and start > as_of) or (end and end > as_of):
        fail("progress", "Known learning dates must not be in the future", line)
    if start and end and end < start:
        fail("progress", "Completion must not precede start", line)
    if status == "completed":
        if not value.get("completionConfirmed") or not value.get("completionEvidence"):
            fail("progress", "Completed learning requires explicit confirmation and supplied evidence", line)
    elif end or value.get("completionConfirmed") or value.get("completionEvidence"):
        fail("progress", "Incomplete learning cannot claim completion", line)
    if status in ("planned", "not_started") and start:
        fail("progress", "Unstarted learning cannot have a start date", line)


def parse_course(source: str, as_of: str | None = None):
    as_of = as_of if as_of is not None else datetime.now(timezone.utc).date().isoformat()
    try:
        calendar_date(as_of)
    except (ValueError, TypeError):
        fail("validationDate", "Expected a real validation date")
    meta, markdown, offset = frontmatter(source)
    meta = validate(CourseMeta, meta, "meta", 2)
    tree = safe_markdown(markdown, offset, True)
    headings, ids, root = [], set(), ""
    roots = ["overview", "syllabus", "progress", "exercises", "notes"]
    for node in tree.children:
        if node.type != "heading":
            if not headings:
                fail("heading", "Content must start with overview", offset + node.line)
            if any(n.type == "heading" for n in walk(node)):
                fail("heading", "Headings must be top-level Markdown blocks", offset + node.line)
            continue
        identifier, title = heading(node, True)
        if identifier in ids:
            fail("heading", "Duplicate anchor identifier", offset + node.line)
        is_module = node.level == 3 and root == "syllabus" and identifier not in roots
        if not is_module:
            index = len([h for h, _, _ in headings if h.level < 3])
            if index >= len(roots) or identifier != roots[index] or node.level != (1 if identifier == "overview" else 2):
                fail("heading", "Expected documented course sections in order and level-3 syllabus modules", offset + node.line)
            root = identifier
        ids.add(identifier)
        headings.append((node, identifier, title))
    if any(identifier not in ids for identifier in roots):
        fail("heading", "All documented course sections are required", offset + 1)
    result_sections = sections(markdown, headings, True)
    def block(identifier, tag, model):
        index = next(i for i, s in enumerate(result_sections) if s["id"] == identifier)
        nodes = parse(result_sections[index]["markdown"]).children
        if len(nodes) != 1 or nodes[0].type != "code" or nodes[0].info != "yaml " + tag:
            fail(identifier, "Expected exactly one documented fenced YAML data block", offset + headings[index][0].line)
        value = read_yaml(nodes[0].value, offset + headings[index][0].line)
        try:
            return TypeAdapter(list[model]).validate_python(value, strict=True)
        except ValidationError:
            fail(identifier, "Invalid or prohibited data; check documented types, dates and evidence", offset + headings[index][0].line)
    progress = [p.model_dump(exclude_unset=True) for p in block("progress", "course-progress", Progress)]
    exercises = [e.model_dump(exclude_unset=True) for e in block("exercises", "course-exercises", Exercise)]
    modules = [s for s in result_sections if s["level"] == 3]
    module_ids = {s["id"] for s in modules}
    if not modules or len(progress) != len(modules) or {p["moduleId"] for p in progress} != module_ids:
        fail("progress", "Progress must match every syllabus module exactly once", offset + 1)
    check_progress(meta, meta["learningStatus"], as_of, 2)
    for item in progress:
        check_progress(item, item["status"], as_of, offset + 1)
        if ((meta["learningStatus"] == "planned" and item["status"] != "not_started")
                or (meta["learningStatus"] == "completed" and item["status"] != "completed")):
            fail("learningStatus", "Course and module progress contradict each other", 2)
        if any(d and ((meta.get("startedAt") and d < meta["startedAt"]) or (meta.get("completedAt") and d > meta["completedAt"])) for d in (item.get("startedAt"), item.get("completedAt"))):
            fail("progress", "Module dates must fit known course dates", 2)
    if meta.get("certificateUrl") and meta["learningStatus"] != "completed":
        fail("certificateUrl", "A certificate requires completed learning", 2)
    if len({e["id"] for e in exercises}) != len(exercises):
        fail("exercises", "Exercise IDs must be unique", offset + 1)
    for item in exercises:
        module = next((p for p in progress if p["moduleId"] == item["moduleId"]), None)
        if module is None or module["status"] == "not_started" or meta["learningStatus"] == "planned":
            fail("exercises", "Completed exercises require a known studied module", offset + 1)
        d = item.get("completedAt")
        if d and (d > as_of or (meta.get("startedAt") and d < meta["startedAt"]) or (module.get("startedAt") and d < module["startedAt"]) or (meta.get("completedAt") and d > meta["completedAt"])):
            fail("exercises", "Exercise dates must fit known learning dates", offset + 1)
    result = dict(meta=meta, sections=result_sections, modules=[dict(**s, progress=next(p for p in progress if p["moduleId"] == s["id"])) for s in modules], exercises=exercises)
    return validate(CourseDocument, result)
