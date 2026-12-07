"""Isolated filesystem fixtures, deterministic clocks, and the live TS oracle."""
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess

import pytest

ROOT = Path(__file__).resolve().parents[3]


@pytest.fixture(autouse=True)
def offline(monkeypatch):
    def denied(*args, **kwargs):
        raise AssertionError("Network access is forbidden in normalization tests")
    monkeypatch.setattr(socket, "socket", denied)
    monkeypatch.setattr(socket, "create_connection", denied)


@pytest.fixture(scope="session")
def ts_reference():
    # NODE_BINARY can point to the already approved pinned installation. Never
    # download an interpreter or execute npx to obtain missing tooling.
    node = os.environ.get("NODE_BINARY") or shutil.which("node")
    def reference(requests):
        result = subprocess.run([node, "--experimental-strip-types", str(Path(__file__).with_name("reference.ts"))],
                                input=json.dumps(requests), text=True, capture_output=True, cwd=ROOT)
        assert result.returncode == 0, "TypeScript reference runner failed"
        return json.loads(result.stdout)
    return reference


@pytest.fixture
def fixture_text():
    return {"cv": (ROOT / "tests/fixtures/cv/valid.md").read_text(),
            "course": (ROOT / "tests/fixtures/courses/valid.md").read_text()}


@pytest.fixture
def fixture_root(tmp_path, fixture_text):
    (tmp_path / "content/courses").mkdir(parents=True)
    (tmp_path / "content/cv.md").write_text(fixture_text["cv"])
    (tmp_path / "content/courses/synthetic-course.md").write_text(fixture_text["course"])
    (tmp_path / "content/sources.yaml").write_text('''sources:
  - id: canonical-cv
    source_type: cv
    path: content/cv.md
    visibility: public
    status: approved
  - id: course-synthetic
    source_type: course
    path: content/courses/synthetic-course.md
    visibility: public
    status: approved
''')
    return tmp_path


@pytest.fixture(scope="session")
def accepted_corpus(tmp_path_factory):
    """Keep the M2-12 known answers stable across routine editorial updates."""
    root = tmp_path_factory.mktemp("accepted-m2-12-corpus")
    revision = "121720cbfd2b1b79956f2b3fc641b5ef26565518"
    for path in ("content/sources.yaml", "content/cv.md",
                 "content/courses/ai-engineer-core-track-llm-engineering.md"):
        destination = root / path
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_bytes(subprocess.check_output(
            ["git", "show", f"{revision}:{path}"], cwd=ROOT,
        ))
    return root
