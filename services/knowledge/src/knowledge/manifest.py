"""Single publication authority, safe paths, and all-or-nothing validation."""
from pathlib import Path

from .models import Manifest
from .normalize import envelope
from .sources.courses import parse_course
from .sources.cv import parse_cv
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
                or (entry["source_type"] == "course" and not entry["path"].startswith("content/courses/"))):
            fail("manifest.sources", "Source type and canonical path must match; templates cannot be registered")
        ids.add(entry["id"])
        paths.add(entry["path"])
    eligible = []
    for entry in manifest["sources"]:
        raw = read_safe(entry["path"])
        source = raw.decode("utf-8")
        if entry["source_type"] == "cv":
            document = parse_cv(source)
        else:
            document = parse_course(source)
            if document["meta"]["id"] != entry["id"] or entry["path"] != f"content/courses/{document['meta']['slug']}.md":
                fail("manifest.sources", "Course source ID, slug and path must match the manifest")
        if entry["visibility"] == "public" and entry["status"] == "approved":
            eligible.append(envelope(entry, document, raw))
    return eligible
