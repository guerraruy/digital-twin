"""Single publication authority, safe paths, and all-or-nothing validation."""
import hashlib
from pathlib import Path

from .models import Manifest
from .normalize import envelope
from .sources.courses import parse_course
from .sources.cv import parse_cv
from .sources.projects import image_type, parse_project
from .validation import fail, normalized_source, read_yaml, validate


def normalize_sources(root: Path):
    base = root.resolve(strict=True)
    def read_safe(path):
        current = base
        for segment in path.split("/"):
            current = current / segment
            if current.is_symlink():
                fail("manifest.path", "Symlinked publication inputs are not allowed")
        if current.resolve(strict=True) != current or not current.is_file():
            fail("manifest.path", "Expected a regular publication input inside the project")
        return current.read_bytes()
    manifest = validate(Manifest, read_yaml(normalized_source(read_safe("content/sources.yaml").decode("utf-8"))), "manifest")
    ids, paths = set(), set()
    for entry in manifest["sources"]:
        if entry["id"] in ids or entry["path"] in paths:
            fail("manifest.sources", "Source IDs and paths must be unique")
        if ((entry["source_type"] == "cv" and entry["path"] != "content/cv.md")
                or (entry["source_type"] == "course" and not entry["path"].startswith("content/courses/"))
                or (entry["source_type"] == "project" and not entry["path"].startswith("content/projects/"))):
            fail("manifest.sources", "Source type and canonical path must match; templates cannot be registered")
        ids.add(entry["id"])
        paths.add(entry["path"])
    eligible = []
    for entry in manifest["sources"]:
        raw = read_safe(entry["path"])
        source = raw.decode("utf-8")
        if entry["source_type"] == "cv":
            document = parse_cv(source)
        elif entry["source_type"] == "project":
            if entry["visibility"] != "public" or entry["status"] != "approved":
                continue
            document = parse_project(source)
            meta = document["meta"]
            if meta["id"] != entry["id"] or entry["path"] != f"content/projects/{meta['slug']}.md":
                fail("manifest.sources", "Project source ID, slug and path must match the manifest")
            for image in meta["screenshots"]:
                data = read_safe(f"content/projects/{meta['slug']}/{image['file']}")
                if len(data) > 8 * 1024 * 1024 or not image_type(image["file"], data) or hashlib.sha256(data).hexdigest() != image["sha256"]:
                    fail("project.media", "Project image differs from the reviewed image")
        else:
            document = parse_course(source)
            if document["meta"]["id"] != entry["id"] or entry["path"] != f"content/courses/{document['meta']['slug']}.md":
                fail("manifest.sources", "Course source ID, slug and path must match the manifest")
        if entry["visibility"] == "public" and entry["status"] == "approved":
            eligible.append(envelope(entry, document, raw))
    courses = {item["source"]["id"]: item["document"]["meta"] for item in eligible
               if item["source"]["source_type"] == "course"}
    projects = {item["document"]["meta"]["slug"] for item in eligible if item["source"]["source_type"] == "project"}
    for item in eligible:
        if item["source"]["source_type"] != "cv":
            continue
        cv = item["document"]
        for selected in cv["meta"].get("selectedCourses", []):
            course = courses.get(selected["id"])
            if (not course or course["learningStatus"] != "completed" or course.get("completionConfirmed") is not True
                    or any(course.get(k) != v for k, v in selected.items())):
                fail("cv.selectedCourses", "CV courses must match approved, confirmed course records")
        root = next((section for section in cv["sections"] if section["id"] == "projects"), None)
        if root and (root["markdown"].strip() or not cv["projects"]):
            fail("cv.projects", "Select projects using individual project headings and reviewed summaries")
        for project in cv["projects"]:
            if project["id"].removeprefix("projects-") not in projects or not project["markdown"].strip():
                fail("cv.projects", "CV selection must reference an approved portfolio project and include a reviewed summary")
    return eligible
