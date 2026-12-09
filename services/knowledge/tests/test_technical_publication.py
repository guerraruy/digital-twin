"""Exercise the technical handoff against real Git trees without hosted access."""

from importlib import import_module
from pathlib import Path
import json
import subprocess

import pytest


ROOT = Path(__file__).resolve().parents[3]


def git(root, *args):
    return subprocess.check_output(["git", *args], cwd=root, text=True).strip()


def write(root, path, text):
    target = root / path
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(text)


def commit(root):
    git(root, "add", ".")
    git(root, "commit", "-qm", "Technical fixture")
    return git(root, "rev-parse", "HEAD")


@pytest.fixture
def repository(tmp_path, monkeypatch):
    monkeypatch.syspath_prepend(str(ROOT / "scripts"))
    technical = import_module("technical_publication")
    monkeypatch.chdir(tmp_path)
    git(tmp_path, "init", "-q")
    git(tmp_path, "config", "user.name", "Fixture")
    git(tmp_path, "config", "user.email", "fixture@example.test")
    git(tmp_path, "config", "commit.gpgsign", "false")
    editorial = {"version": 1, "candidate": {"id": "a" * 64}}
    write(tmp_path, technical.HANDOFF, json.dumps(editorial))
    write(tmp_path, technical.PDFS, "Approved PDFs")
    write(tmp_path, technical.RELEASE_PATH, "Ready corpus")
    write(tmp_path, "content/cv.md", "Approved CV")
    write(tmp_path, "styles/theme.css", "@media screen { :root { color: red } }\n@media print { :root { color: black } }\n")
    write(tmp_path, "components/ThemeProvider.tsx", 'export default function ThemeProvider() { return <T defaultTheme="system" />; }\n')
    return tmp_path, technical, editorial, commit(tmp_path)


def test_technical_handoff_binds_revision_and_retains_editorial(repository):
    root, technical, editorial, previous = repository
    write(root, "app/technical.ts", "// Application correction")
    base = commit(root)
    candidate = technical.make_candidate(root, base, previous, "enabled")
    publication = {"version": 2, "candidate": candidate, "editorial": editorial,
                   **{key: {"candidateId": candidate["id"], "sha256": "b" * 64}
                      for key in technical.APPROVALS}}
    write(root, technical.HANDOFF, json.dumps(publication))
    merged = commit(root)
    assert technical.verify(publication, candidate["id"], merged, "enabled") == candidate["content"]
    assert technical.editorial_for(root, merged) == editorial
    error = import_module("hosted_release").VerificationError
    with pytest.raises(error, match="reviewed technical revision"):
        technical.verify(publication, candidate["id"], merged, "disabled")

    write(root, "app/technical.ts", "// Unreviewed application change")
    with pytest.raises(error, match="reviewed technical revision"):
        technical.verify(publication, candidate["id"], commit(root), "enabled")


@pytest.mark.parametrize("path", ["content/cv.md", "content/generated/corpus-release.json", "release/pdfs/pdf-manifest.json"])
def test_technical_review_denies_editorial_or_artifact_changes(repository, path):
    root, technical, _, previous = repository
    write(root, path, "Changed input")
    with pytest.raises(import_module("hosted_release").VerificationError, match="requires the deployed"):
        technical.make_candidate(root, commit(root), previous, "enabled")


def test_print_classifier_requires_render_for_shared_or_uncertain_changes(repository):
    root, _, _, base = repository

    def disposition(target):
        return subprocess.check_output(["node", str(ROOT / "scripts/pdf-render-impact.mjs"), base, target],
                                       cwd=root, text=True).strip()

    write(root, "styles/theme.css", "@media screen { :root { color: blue } }\n@media print { :root { color: black } }\n")
    write(root, "components/ThemeProvider.tsx", 'export default function ThemeProvider() { return <T defaultTheme={defaultTheme} />; }\n')
    assert disposition(commit(root)) == "reuse"
    write(root, "styles/theme.css", "@media screen, print { :root { color: black } }\n")
    assert disposition(commit(root)) == "render"
    write(root, "styles/theme.css", "@media print { :root { color: black } }\n")
    write(root, "components/ThemeProvider.tsx", 'export default function ThemeProvider() { return <div><T defaultTheme="dark" /></div>; }\n')
    assert disposition(commit(root)) == "render"
    assert disposition("invalid") == "render"
