"""Publication, privacy, CLI and offline integration at real filesystem boundaries."""
import hashlib
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import traceback

import pytest
from jsonschema import Draft202012Validator
from referencing import Registry, Resource

from knowledge.manifest import normalize_sources
from knowledge.normalize import canonical_json, content_hash
from knowledge.validation import SourceError
from conftest import ROOT


def test_cv_selected_course_matches_authority_in_both_runtimes(fixture_root, ts_reference):
    cv = fixture_root / "content/cv.md"
    course = fixture_root / "content/courses/synthetic-course.md"
    manifest = fixture_root / "content/sources.yaml"
    selected = """selectedCourses:
  - id: course-synthetic
    title: Synthetic course fixture
    provider: Udemy
    completedAt: 2026-01-10
    certificateUrl: https://example.test/completed
"""
    cv.write_text(cv.read_text().replace("schemaVersion:", selected + "schemaVersion:")
                  + "\n## Professional Development {#certifications}\n")
    evidence = "completionConfirmed: true\ncompletionEvidence: Synthetic confirmation"
    record = (course.read_text().replace("learningStatus: planned", "learningStatus: completed")
              .replace("status: not_started", "status: completed")
              .replace("completedAt: null", "completedAt: 2026-01-10\n" + evidence, 1)
              .replace("  completedAt: null", "  completedAt: 2026-01-10\n  " + evidence.replace("\n", "\n  "))
              .replace("certificateUrl: null", "certificateUrl: https://example.test/completed"))
    course.write_text(record)
    request = [dict(kind="manifest", path=str(fixture_root))]
    approved = normalize_sources(fixture_root)
    assert approved[0]["document"] == ts_reference(request)[0]["value"][0]["document"]
    course.write_text(record.replace("example.test/completed", "example.test/replaced"))
    with pytest.raises(SourceError):
        normalize_sources(fixture_root)
    assert not ts_reference(request)[0]["ok"]
    course.write_text(record)
    manifest.write_text(manifest.read_text().rstrip().removesuffix("approved") + "revoked\n")
    with pytest.raises(SourceError):
        normalize_sources(fixture_root)
    assert not ts_reference(request)[0]["ok"]


@pytest.mark.parametrize("root_kind", ["synthetic", "real"])
def test_complete_registry(fixture_root, ts_reference, root_kind):
    root = fixture_root if root_kind == "synthetic" else ROOT
    documents = normalize_sources(root)
    reference = ts_reference([dict(kind="manifest", path=str(root))])[0]
    assert reference["ok"]
    if root_kind == "synthetic":
        assert len(documents) == 2
    assert [d["document"] for d in documents] == [s["document"] for s in reference["value"]]
    assert [d["source"] for d in documents] == [s["entry"] for s in reference["value"]]
    assert canonical_json(documents) == canonical_json(normalize_sources(root))
    schemas = {p.name: json.loads(p.read_text()) for p in (ROOT / "contracts").glob("*.schema.json")}
    registry = Registry().with_resources(("urn:digital-twin:" + name, Resource.from_contents(s)) for name, s in schemas.items())
    # Resolve relative schema refs through a fixed, local-only registry. No remote
    # retrieval callback exists, including for hostile unknown reference URIs.
    schema = {**schemas["normalized-document.schema.json"], "$id": "urn:digital-twin:normalized-document.schema.json"}
    registry = registry.with_resources((name, Resource.from_contents(s)) for name, s in schemas.items())
    validator = Draft202012Validator(schema, registry=registry)
    for d in documents:
        validator.validate(d)
        raw = (root / d["source"]["path"]).read_bytes()
        assert d["provenance"]["rawSourceHash"] == hashlib.sha256(raw).hexdigest()
        value = d["document"]
        assert d["contentHash"] == content_hash({k: v for k, v in value.items() if k != "contentHash"})
        assert d["sourceLocale"] == value["meta"]["sourceLocale"]
        assert all(s["order"] == i for i, s in enumerate(value["sections"]))


@pytest.mark.parametrize("field,value", [("status", "draft"), ("status", "revoked"), ("visibility", "private")])
def test_publication_filter(fixture_root, ts_reference, field, value):
    path = fixture_root / "content/sources.yaml"
    path.write_text(path.read_text().replace(f"{field}: {'approved' if field == 'status' else 'public'}", f"{field}: {value}", 1))
    docs = normalize_sources(fixture_root)
    assert len(docs) == 1 and docs[0]["source"]["source_type"] == "course"
    reference = ts_reference([dict(kind="manifest", path=str(fixture_root))])[0]
    assert reference["ok"] and len(reference["value"]) == 1
    # Even a noneligible source is validated before any eligible output exists.
    (fixture_root / "content/cv.md").write_text("invalid PRIVATE-SENTINEL")
    with pytest.raises(SourceError):
        normalize_sources(fixture_root)


def test_unregistered_template_exclusion(fixture_root):
    (fixture_root / "content/courses/_template.md").write_text("invalid PRIVATE-SENTINEL")
    (fixture_root / "content/courses/unregistered.md").write_text("invalid PRIVATE-SENTINEL")
    assert "PRIVATE-SENTINEL" not in canonical_json(normalize_sources(fixture_root))
    path = fixture_root / "content/sources.yaml"
    path.write_text("sources: []\n")
    assert normalize_sources(fixture_root) == []


@pytest.mark.parametrize("case", ["missing-file", "missing-manifest", "duplicate-id", "duplicate-path", "traversal", "absolute", "template", "wrong-type", "id", "slug", "file-symlink", "directory-symlink", "manifest-symlink", "unsupported-type", "malformed-manifest"])
def test_manifest_fail_closed(fixture_root, ts_reference, case):
    path = fixture_root / "content/sources.yaml"
    source = path.read_text()
    course = fixture_root / "content/courses/synthetic-course.md"
    if case == "missing-file":
        course.unlink()
    elif case == "missing-manifest":
        path.unlink()
    elif case == "duplicate-id":
        path.write_text(source.replace("id: course-synthetic", "id: canonical-cv"))
    elif case == "duplicate-path":
        path.write_text(source.replace("path: content/courses/synthetic-course.md", "path: content/cv.md"))
    elif case in ("traversal", "absolute", "template"):
        replacement = {"traversal": "content/courses/../cv.md", "absolute": "/tmp/private.md", "template": "content/courses/_template.md"}[case]
        path.write_text(source.replace("content/courses/synthetic-course.md", replacement))
    elif case == "wrong-type":
        path.write_text(source.replace("source_type: course", "source_type: cv"))
    elif case in ("id", "slug"):
        course.write_text(course.read_text().replace("id: course-synthetic" if case == "id" else "slug: synthetic-course", "id: course-other" if case == "id" else "slug: other-course"))
    elif case == "file-symlink":
        course.rename(course.with_suffix(".original"))
        course.symlink_to(course.with_suffix(".original"))
    elif case == "directory-symlink":
        directory = course.parent
        directory.rename(directory.with_name("original"))
        directory.symlink_to(directory.with_name("original"), target_is_directory=True)
    elif case == "manifest-symlink":
        path.rename(path.with_suffix(".original"))
        path.symlink_to(path.with_suffix(".original"))
    elif case == "unsupported-type":
        path.write_text(source.replace("source_type: course", "source_type: github"))
    else:
        path.write_text("sources: [unterminated")
    with pytest.raises((SourceError, OSError)):
        normalize_sources(fixture_root)
    assert not ts_reference([dict(kind="manifest", path=str(fixture_root))])[0]["ok"]


def cli(root, *arguments):
    env = {**os.environ, "PYTHONDONTWRITEBYTECODE": "1"}
    env.pop("PYTHONPATH", None)
    return subprocess.run([sys.executable, "-m", "knowledge.cli", "normalize", "--root", str(root), *arguments],
                          text=True, capture_output=True, cwd=ROOT, env=env)


def test_cli_success_determinism(fixture_root):
    before = {str(p): p.read_bytes() for p in fixture_root.rglob("*") if p.is_file()}
    first, second = cli(fixture_root), cli(fixture_root)
    assert first.returncode == second.returncode == 0
    assert first.stderr == second.stderr == ""
    assert first.stdout == second.stdout == canonical_json(normalize_sources(fixture_root)) + "\n"
    assert {str(p): p.read_bytes() for p in fixture_root.rglob("*") if p.is_file()} == before


@pytest.mark.parametrize("private_input", [
    "phone: +15550001234", "phone: PRIVATE-SENTINEL", "name: [PRIVATE-SENTINEL", "name: !private PRIVATE-SENTINEL",
])
def test_safe_diagnostics_no_partial_output(fixture_root, private_input):
    # CV validates first; the second source fails without exposing the first.
    path = fixture_root / "content/courses/synthetic-course.md"
    path.write_text(path.read_text().replace("title: Synthetic course fixture", private_input))
    result = cli(fixture_root)
    assert result.returncode == 1 and result.stdout == ""
    assert "knowledge:" in result.stderr and "line " in result.stderr
    assert "PRIVATE-SENTINEL" not in result.stderr and "+15550001234" not in result.stderr
    assert "Traceback" not in result.stderr and "Synthetic Candidate" not in result.stderr
    try:
        normalize_sources(fixture_root)
    except SourceError as error:
        formatted = "".join(traceback.format_exception(error))
        assert "PRIVATE-SENTINEL" not in formatted and "+15550001234" not in formatted
    else:
        pytest.fail("Expected private/malformed input rejection")


def test_safe_cli_arguments_and_missing_input(fixture_root):
    result = cli(fixture_root, "--PRIVATE-SENTINEL")
    assert result.returncode == 2 and result.stdout == "" and "PRIVATE-SENTINEL" not in result.stderr
    result = cli(fixture_root / "missing")
    assert result.returncode == 1 and result.stdout == "" and "Traceback" not in result.stderr


def test_offline_default_cli_in_process(fixture_root, monkeypatch, capsys):
    from knowledge.cli import main
    monkeypatch.chdir(fixture_root)
    # autouse fixture blocks both socket entry points while the actual command runs.
    assert main(["normalize"]) == 0
    output = capsys.readouterr()
    assert len(json.loads(output.out)) == 2 and output.err == ""


@pytest.mark.parametrize("mutation", ["hash", "schema", "locale", "approval", "payload", "nested-hash"])
def test_envelope_rejects_contract_hash_disagreement(fixture_root, mutation):
    from knowledge.models import NormalizedDocument
    from knowledge.validation import validate
    document = normalize_sources(fixture_root)[0]
    if mutation == "hash":
        document["contentHash"] = "0" * 64
    elif mutation == "schema":
        document["schemaVersion"] = 2
    elif mutation == "locale":
        document["sourceLocale"] = "pt-BR"
    elif mutation == "approval":
        document["source"]["status"] = "draft"
    elif mutation == "payload":
        document["document"]["unknown"] = "PRIVATE-SENTINEL"
    else:
        document["document"]["contentHash"] = "0" * 64
    with pytest.raises(SourceError, match="Invalid or prohibited field"):
        validate(NormalizedDocument, document)
