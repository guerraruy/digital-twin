"""Full payload/hash agreement against unchanged TypeScript, using real files."""
import hashlib
import json
from pathlib import Path
import unicodedata

import pytest
from jsonschema import Draft202012Validator
from referencing import Registry, Resource

from knowledge.normalize import canonical_json, content_hash
from knowledge.sources.cv import parse_cv
from knowledge.sources.courses import parse_course
from knowledge.validation import SourceError, read_yaml
from conftest import ROOT

PARSERS = {"cv": parse_cv, "course": lambda source: parse_course(source, "2026-10-19")}


def agree(ts_reference, path, kind, expected=None):
    reference = ts_reference([dict(kind=kind, path=str(path), asOf="2026-10-19")])[0]
    try:
        actual = PARSERS[kind](path.read_bytes().decode())
    except SourceError:
        assert not reference["ok"], "Python rejected a TypeScript-accepted fixture"
        if expected is not None:
            assert expected is False
        return None
    assert reference["ok"], "Python accepted a TypeScript-rejected fixture"
    assert actual == reference["value"]
    assert canonical_json(actual) == canonical_json(reference["value"])
    if expected is not None:
        assert expected is True
    return actual


@pytest.mark.parametrize("kind,path", [
    ("cv", "tests/fixtures/cv/valid.md"),
    ("course", "tests/fixtures/courses/valid.md"),
    ("cv", "content/cv.md"),
    ("course", "content/courses/ai-engineer-core-track-llm-engineering.md"),
])
def test_complete_payloads(ts_reference, kind, path):
    actual = agree(ts_reference, ROOT / path, kind, True)
    schema = json.loads((ROOT / f"contracts/{kind}.schema.json").read_text())
    Draft202012Validator(schema).validate(actual)


@pytest.mark.parametrize("kind", ["cv", "course"])
@pytest.mark.parametrize("transform", ["bom", "crlf", "cr", "nfd"])
def test_source_normalization(tmp_path, fixture_text, ts_reference, kind, transform):
    source = fixture_text[kind]
    transformed = {"bom": "\ufeff" + source, "crlf": source.replace("\n", "\r\n"),
                   "cr": source.replace("\n", "\r"), "nfd": unicodedata.normalize("NFD", source)}[transform]
    path = tmp_path / "fixture.md"
    path.write_bytes(transformed.encode())
    assert agree(ts_reference, path, kind, True) == PARSERS[kind](source)


# Each mutation is persisted before either runtime reads it. Expected outcomes
# protect against both runtimes accidentally agreeing on an invalid fixture.
CASES = [
    ("cv", "name: Synthetic Candidate", "name: null", False),
    ("cv", "name: Synthetic Candidate", "name: 123", False),
    ("cv", "name: Synthetic Candidate", "name: true", False),
    ("cv", "name: Synthetic Candidate", "name: yes", True),
    ("cv", "name: Synthetic Candidate", "name: on", True),
    ("cv", "name: Synthetic Candidate", "name: .nan", False),
    ("cv", "name: Synthetic Candidate", "name: 0o12", False),
    ("cv", "name: Synthetic Candidate", "name: 012", False),
    ("cv", "name: Synthetic Candidate", "name: !!str Synthetic", True),
    ("cv", "name: Synthetic Candidate", "name: &person Synthetic Candidate\nlocation: *person", False),
    ("cv", "name: Synthetic Candidate", "name: Synthetic\nname: Duplicate", False),
    ("cv", "name: Synthetic Candidate", "name: [unterminated", False),
    ("cv", "name: Synthetic Candidate", "name: Synthetic\nphone: PRIVATE-SENTINEL", False),
    ("cv", "name: Synthetic Candidate", "name: Synthetic\nunknown: value", False),
    ("cv", "schemaVersion: 1", "schemaVersion: true", False),
    ("cv", "schemaVersion: 1", "schemaVersion: 1.0", True),
    ("cv", "schemaVersion: 1", 'schemaVersion: "1"', False),
    ("cv", "slug: synthetic-candidate\n", "", True),
    ("cv", "slug: synthetic-candidate", "slug: null", False),
    ("cv", "updatedAt: 2026-10-19", "updatedAt: 2024-02-29", True),
    ("cv", "updatedAt: 2026-10-19", "updatedAt: 2023-02-29", False),
    ("cv", "updatedAt: 2026-10-19", "updatedAt: 0000-01-01", False),
    ("cv", "start: 2024-02", "start: 2024-13", False),
    ("cv", "end: Present", "end: 2023-12", False),
    ("cv", "end: Present", "end: 2024-02", True),
    ("cv", "# Summary {#summary}", "# Summary", False),
    ("cv", "# Summary {#summary}", "# Unknown {#unknown}", False),
    ("cv", "## Education {#education}", "## Education {#summary}", False),
    ("cv", "### Example group {#skills-example}", "#### Example group {#skills-example}", False),
    ("cv", "### Example group {#skills-example}", "### Example group {#wrong-example}", False),
    ("cv", "```yaml cv-experience", "```yaml other-block", False),
    ("cv", "company: Synthetic Company", "company: null", False),
    ("cv", "Synthetic education text.", "<script>synthetic</script>", False),
    ("cv", "Synthetic education text.", "[Unsafe](tel:+15550001234)", False),
    ("cv", "Synthetic education text.", "phone: +15550001234", False),
    ("cv", "Synthetic education text.", "[Unsafe](javascript:synthetic)", False),
    ("cv", "Synthetic education text.", "[Unsafe](https://wa.me/synthetic)", False),
    ("cv", "Synthetic education text.", "[Safe](https://example.test/path)", True),
    ("cv", "Synthetic education text.", "Text *emphasis* **strong** `code`.\nNext line.  \nHard break.", True),
    ("cv", "Synthetic education text.", "> Quote\n>\n> - one\n>   - nested\n\n---\n\n![synthetic alt](https://example.test/image)", True),
    ("cv", "Synthetic education text.", "[Reference][ref]\n\n[ref]: https://example.test/path", True),
    ("cv", "Synthetic education text.", "```text\n# Not a heading {#fake}\n```", True),
    ("cv", "Synthetic education text.", "## Projects {#projects}\n\n### Synthetic practice {#projects-example}\n\nSynthetic project evidence.", True),
    ("course", "startedAt: null\n", "", True),
    ("course", "title: Synthetic course fixture", "title: '  Synthetic course fixture  '", True),
    ("course", "learningStatus: planned", "learningStatus: completed", False),
    ("course", "status: not_started", "status: completed", False),
    ("course", "moduleId: module-example", "moduleId: module-missing", False),
    ("course", "{#module-example}", "{#overview}", False),
    ("course", "### Replace with a verified module title", "#### Replace with a verified module title", False),
    ("course", "```yaml course-progress", "```yaml unknown", False),
    ("course", "[]", "- id: synthetic-exercise\n  moduleId: module-example\n  description: Synthetic\n  completionConfirmed: true", False),
    ("course", "learningStatus: planned", "learningStatus: in_progress", True),
    ("course", "learningStatus: planned", "learningStatus: in_progress\nstartedAt: 2099-01-01", False),
    ("course", "provider: Udemy", "provider: Other", False),
    ("course", "provider: Udemy", "provider: Udemy\napproved: true", False),
    ("course", "certificateUrl: null", "certificateUrl: https://example.test/certificate", False),
    ("course", "url: https://www.udemy.com/course/synthetic-fixture/", "url: https://www.udemy.com/course/synthetic-fixture/?private=1", False),
    ("course", "## My Notes {#notes}", "## My Notes {#notes}\n\nText  \nHard break.", True),
    ("course", "## My Notes {#notes}", "## My Notes {#notes}\n\n> ### Nested {#nested}", False),
    ("course", "## My Notes {#notes}", "## My Notes {#notes}\n\n[Unsafe](data:text/plain,private)", False),
]


@pytest.mark.parametrize("kind,old,new,expected", CASES, ids=[f"semantic-{i:02}" for i in range(len(CASES))])
def test_semantic_agreement(tmp_path, fixture_text, ts_reference, kind, old, new, expected):
    assert old in fixture_text[kind]
    path = tmp_path / "synthetic.md"
    path.write_text(fixture_text[kind].replace(old, new, 1))
    agree(ts_reference, path, kind, expected)


def test_known_answer_and_hash_changes(fixture_text, ts_reference):
    content = parse_cv(fixture_text["cv"])
    expected = json.loads((ROOT / "tests/fixtures/cv/hash.json").read_text())["contentHash"]
    assert content["contentHash"] == expected
    assert content_hash({k: v for k, v in content.items() if k != "contentHash"}) == expected
    assert parse_cv(fixture_text["cv"].replace("Synthetic skill A", "Synthetic skill C"))["contentHash"] != expected
    assert parse_cv(fixture_text["cv"].replace("company: Synthetic Company", 'company: "Synthetic Company" # formatting only'))["contentHash"] == expected
    assert canonical_json({"😀": "a\r\nb", "\ue000": "Cafe\u0301", "z": [None, True, 1]}) == ts_reference([{"kind": "canonical", "value": {"😀": "a\r\nb", "\ue000": "Cafe\u0301", "z": [None, True, 1]}}])[0]["value"]


@pytest.mark.parametrize("source", ["a: yes\nb: on\nc: 2024-01-01\nd: null\ne: 0o12\nf: 012", "a: true\nb: false\nc: 0xFF", "a: .inf\nb: -.inf\nc: .nan"])
def test_yaml_scalar_equivalence(tmp_path, ts_reference, source):
    path = tmp_path / "scalars.yaml"
    path.write_text(source)
    expected = ts_reference([dict(kind="yaml", path=str(path))])[0]
    actual = read_yaml(source)
    # JSON.stringify maps nonfinite JS numbers to null; compare their scalar types
    # separately because strict content fields reject all nonfinite numbers.
    for key, value in actual.items():
        if isinstance(value, float) and not __import__('math').isfinite(value):
            assert expected["value"][key] is None
        else:
            assert type(value) == type(expected["value"][key]) or isinstance(value, (int, float)) and not isinstance(value, bool)
            assert value == expected["value"][key]


@pytest.mark.parametrize("value,expected", [
    ("1_000", "1_000"), ("0b10", "0b10"), ("0x_FF", "0x_FF"),
    ("1:20", "1:20"), ("0o12", 10), ("012", 12), ("!!str 1", "1"),
    ("! value", "value"),
])
def test_core_scalar_edges(tmp_path, ts_reference, value, expected):
    path = tmp_path / "scalar.yaml"
    path.write_text("a: " + value)
    reference = ts_reference([dict(kind="yaml", path=str(path))])[0]
    assert reference == {"ok": True, "value": {"a": expected}}
    assert read_yaml(path.read_text()) == reference["value"]


@pytest.mark.parametrize("value", ["!!int 1_000", "!!bool yes", "!custom value", "!!python/object:object {}"])
def test_bad_scalar_tags(tmp_path, ts_reference, value):
    path = tmp_path / "scalar.yaml"
    path.write_text("a: " + value)
    assert not ts_reference([dict(kind="yaml", path=str(path))])[0]["ok"]
    with pytest.raises(SourceError):
        read_yaml(path.read_text())


@pytest.mark.parametrize("url,expected", [
    ("https:example.test", True), ("https:///example.test", True),
    ("https://%77a.me/x", False), ("https://example.test^/", False), ("https://example.test|x", False),
    ("https://example.test/a/../profile", True), ("https://example.test:99999", False),
    ("https://example.test\\path", True), ("https://user:pass@example.test", False),
    ("https://[::1]/", True), ("https://[invalid]/", False), ("https://0x7f000001/", True),
])
def test_url_semantics(tmp_path, fixture_text, ts_reference, url, expected):
    path = tmp_path / "url.md"
    path.write_text(fixture_text["cv"].replace("https://example.test/profile", json.dumps(url)))
    agree(ts_reference, path, "cv", expected)


@pytest.mark.parametrize("url", ["https://example.test:443/profile", "https://example.test/a/../profile", "https://EXAMPLE.test/profile"])
def test_url_uniqueness(tmp_path, fixture_text, ts_reference, url):
    path = tmp_path / "duplicate-url.md"
    path.write_text(fixture_text["cv"].replace("links:\n", "siteUrl: " + url + "\nlinks:\n"))
    agree(ts_reference, path, "cv", False)


@pytest.mark.parametrize("body", [
    "![*alt* and **bold**](https://example.test/image)",
    "[A &amp; B](https://example.test/path?a=1&amp;b=2)",
    "Text &copy; &#233; \\*escaped\\* `x  y`.",
    "- First line  \n  Hard break\n\n- Second item\n\n  Another paragraph",
    "Setext title\n---\n\nBody",  # Missing explicit ID must reject in CV.
    "Setext title {#languages}\n---\n\nBody",
    "[unused]: https://example.test/path\n\nVisible text",
    "~~~text\n# Fenced heading\n~~~",
])
def test_markdown_projection_edges(tmp_path, fixture_text, ts_reference, body):
    path = tmp_path / "markdown.md"
    path.write_text(fixture_text["cv"].replace("Synthetic education text.", body))
    agree(ts_reference, path, "cv")


def test_studied_course_with_independent_exercise(tmp_path, fixture_text, ts_reference):
    source = fixture_text["course"].replace("learningStatus: planned", "learningStatus: in_progress").replace("status: not_started", "status: in_progress")
    source = source.replace("[]", "- id: synthetic-exercise\n  moduleId: module-example\n  description: Independently completed synthetic exercise\n  completionConfirmed: true\n  completedAt: 2026-10-18\n  evidenceUrl: https://example.test/evidence")
    path = tmp_path / "studied.md"
    path.write_text(source)
    actual = agree(ts_reference, path, "course", True)
    assert actual["meta"]["learningStatus"] == "in_progress"
    assert actual["exercises"][0]["completionConfirmed"] is True
    assert actual["modules"][0]["progress"]["status"] == "in_progress"


@pytest.mark.parametrize("mutation,expected", [
    ("confirmed", True), ("no-evidence", False), ("numeric-confirmation", False),
    ("future", False), ("reverse", False), ("incomplete-module", False),
    ("duplicate-progress", False), ("unknown-exercise", False),
])
def test_completion_evidence_boundaries(tmp_path, fixture_text, ts_reference, mutation, expected):
    source = fixture_text["course"].replace("learningStatus: planned", "learningStatus: completed\ncompletionConfirmed: true\ncompletionEvidence: Synthetic owner confirmation")
    source = source.replace("status: not_started", "status: completed\n  completionConfirmed: true\n  completionEvidence: Synthetic module confirmation")
    if mutation == "no-evidence":
        source = source.replace("completionEvidence: Synthetic owner confirmation", "completionEvidence: ''")
    elif mutation == "numeric-confirmation":
        source = source.replace("completionConfirmed: true", "completionConfirmed: 1")
    elif mutation == "future":
        source = source.replace("completedAt: null", "completedAt: 2099-01-01", 1)
    elif mutation == "reverse":
        source = source.replace("startedAt: null", "startedAt: 2026-10-18", 1).replace("completedAt: null", "completedAt: 2026-10-17", 1)
    elif mutation == "incomplete-module":
        source = source.replace("status: completed", "status: not_started")
    elif mutation == "duplicate-progress":
        source = source.replace("```\n\n## Exercises", "- moduleId: module-example\n  status: not_started\n```\n\n## Exercises")
    elif mutation == "unknown-exercise":
        source = source.replace("[]", "- id: synthetic-exercise\n  moduleId: unknown-module\n  description: Synthetic\n  completionConfirmed: true")
    path = tmp_path / "completion.md"
    path.write_text(source)
    agree(ts_reference, path, "course", expected)


@pytest.mark.parametrize("kind,old,new", [
    ("cv", "```yaml cv-experience", "```yaml    cv-experience"),
    ("course", "```yaml course-progress", "```yaml    course-progress"),
    ("cv", "name: Synthetic Candidate", "name: 1_000"),
    ("cv", "name: Synthetic Candidate", "name: 0b10"),
    ("cv", "name: Synthetic Candidate", "name: !!timestamp 2026-01-01"),
    ("course", "title: Synthetic course fixture", "title: '\\ufeffSynthetic course fixture\\ufeff'".replace("\\ufeff", "\ufeff")),
])
def test_additional_scalar_and_fence_agreement(tmp_path, fixture_text, ts_reference, kind, old, new):
    path = tmp_path / "additional.md"
    path.write_text(fixture_text[kind].replace(old, new, 1))
    agree(ts_reference, path, kind)
