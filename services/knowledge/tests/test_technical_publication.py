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


@pytest.mark.parametrize(("previous", "target"), [("gemini", "openai"), ("openai", "gemini")])
def test_same_revision_provider_review_and_handoff(repository, previous, target, monkeypatch, tmp_path_factory):
    """Real review, candidate and protected Git binding. Only external prerequisites are fixtures."""
    from contextlib import nullcontext
    from types import SimpleNamespace
    import os

    root, technical, editorial, base = repository
    routine = import_module("publish-content")
    stage = routine.stage
    profiles = stage.profiles
    review = tmp_path_factory.mktemp("profile-review")
    archive = tmp_path_factory.mktemp("profile-archive")
    job = routine.Publication.__new__(routine.Publication)
    job.review, job.previous_archive = review, archive
    job.receipt = SimpleNamespace(origin="https://fixture.supabase.co")
    job.code, job.publication_code, job.receipt_hash = {}, {}, "d" * 64
    release = SimpleNamespace(release_id="a"*64, manifest=SimpleNamespace(
        embedding_fingerprint="e"*64, counts=SimpleNamespace(chunks=74)))
    space = SimpleNamespace(model_dump=lambda: {})
    pdfs = {"pdfFingerprints": {lang: "b"*64 for lang in ("pt-BR", "it-IT", "en-US")},
            "pricing": {"version": profiles.MODELS["gemini"]+"-fixture"},
            "terraPricing": {"version": profiles.MODELS["openai"]+"-fixture"}}
    prior = dict(chat="enabled", revision=base, release_id=release.release_id,
                 pricing=profiles.pricing(previous, pdfs), authority_sha256_at_admission="prior",
                 corpus_manifest_sha256=stage.sha(root/technical.RELEASE_PATH),
                 pdf_manifest_sha256=stage.sha(root/technical.PDFS), pdf_input_fingerprints=pdfs["pdfFingerprints"],
                 runtime=stage.runtime_settings(release, space, job.receipt.origin, "enabled", previous))
    if previous == "openai":
        # A retained Terra deployment already passed a provider transition.
        prior.update(candidate_id="c"*64, privacyReview={"candidateId": "c"*64, "sha256": "1"*64},
                     chatProfile=dict(previousProvider="gemini", provider=previous, previousReceipt="2"*64,
                                      pricingSha256=technical.content_hash(prior["pricing"])))
    for directory in (review, archive):
        directory.chmod(0o700)
    for name, value in [("release.json", prior), ("staging.json", {"deployment_id": "dpl_Prior"})]:
        write(archive, name, json.dumps(value))
        (archive/name).chmod(0o600)
    monkeypatch.setattr(job, "verify_local_code", lambda: None)
    monkeypatch.setattr(job, "store", lambda guard: nullcontext(None))
    monkeypatch.setattr(job, "prepare_checkout", lambda rev: setattr(job, "checkout", root))
    monkeypatch.setattr(job, "inspect_routing", lambda *_: {"credential_profiles": [previous, target]})
    monkeypatch.setattr(routine, "ROOT", root)
    monkeypatch.setattr(stage, "release_inputs", lambda: (release, space))
    monkeypatch.setattr(routine.hosted, "readiness", lambda: None)
    monkeypatch.setattr(routine.hosted, "main_head", lambda: base)
    monkeypatch.setattr(routine.hosted, "eligibility", lambda *_: (
        {"authority_sha256": "prior", "deployment_id": "dpl_Prior"}, release))

    def local_node(cwd, script, *args):
        if script == "pdf-render-impact.mjs":
            return subprocess.check_output(["node", str(ROOT / "scripts" / script), *args], cwd=cwd)
        assert script in {"release-editorial.ts", "release-pdfs.ts"}
        return json.dumps(pdfs).encode() if script == "release-editorial.ts" else b"reuse"

    monkeypatch.setattr(routine, "node", local_node)
    with pytest.raises(stage.VerificationError, match="changed technical revision"):
        job.estimate(technical_only=True)
    with pytest.raises(stage.VerificationError, match="technical review"):
        job.estimate(chat_profile=target)
    mask = os.umask(0o077)
    try:
        job.estimate(technical_only=True, chat_profile=target)
    finally:
        os.umask(mask)
    report, digest = routine.admission.private_json(review/routine.REPORT)
    assert not report["bounds"]["max_requests"] and not report["bounds"]["max_cost_nanodollars"]
    assert report["selection"]["pdfFingerprints"] == prior["pdf_input_fingerprints"]
    assert report["binding"]["release_id"] == release.release_id
    assert report["chatProfile"]["provider"] == target
    assert routine.admission.private_json(review/routine.DECISION)[0] == dict.fromkeys(
        (*technical.APPROVALS, "privacyReview"))
    decisions = {k: {"candidateId": report["candidate"],
                     "evidence": "Fixture | publication-review-sha256:" + digest} for k in technical.APPROVALS}
    with pytest.raises(stage.VerificationError):
        routine.review_binding(report, digest, decisions)
    decisions["privacyReview"] = dict(decisions["technicalApproval"])
    with pytest.raises(stage.VerificationError):
        routine.review_binding(report, digest, decisions)
    decisions["privacyReview"]["evidence"] = "privacy-reviewed-by-owner | Fixture | publication-review-sha256:" + digest
    routine.review_binding(report, digest, decisions)
    publication = job.technical_handoff(report, decisions)
    assert publication["editorial"] == editorial
    write(root, technical.HANDOFF, json.dumps(publication))
    merged = commit(root)
    assert technical.verify(publication, report["candidate"], merged, "enabled")["chatProfile"] == report["chatProfile"]
    with pytest.raises(stage.VerificationError):
        technical.verify({**publication, "privacyReview": publication["technicalApproval"]},
                         report["candidate"], merged, "enabled")
    with pytest.raises(stage.VerificationError):
        profiles.validate(report["chatProfile"])
    with pytest.raises(stage.VerificationError):
        profiles.verify_previous({"chatProfile": report["chatProfile"]}, {"releaseChat": previous, "releaseReceipt": "0"*64})
