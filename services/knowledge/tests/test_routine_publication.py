"""One approval and exact release continuation with offline hosted responses."""
from contextlib import contextmanager
from datetime import timedelta
from importlib import import_module
from pathlib import Path
from types import SimpleNamespace
from urllib.error import URLError

import pytest

from knowledge.corpus_preparation import prepare_corpus
from knowledge.normalize import content_hash


@pytest.fixture
def routine(monkeypatch):
    monkeypatch.syspath_prepend(str(Path(__file__).resolve().parents[3] / "scripts"))
    return import_module("publish-content")


@pytest.fixture
def approved(routine, fixture_root, tmp_path_factory, monkeypatch):
    review = tmp_path_factory.mktemp("routine-review")
    profile = tmp_path_factory.mktemp("routine-owner-profile")
    previous = tmp_path_factory.mktemp("routine-recovery")
    for path in (review, profile, previous, fixture_root):
        path.chmod(0o700)
    checkout = review / "publication-checkout-fixture"
    fixture_root.rename(checkout)
    prepared = prepare_corpus(checkout)
    candidate = "a" * 64
    selection = {
        "path": "content/cv.md", "candidate": candidate,
        "pdfFingerprints": {"en-US": "e" * 64}, "pdfManifestSha256": "b" * 64,
        "files": {"content/cv.md": routine.stage.sha(checkout / "content/cv.md")},
    }
    workload = {"requests": 0, "input_tokens": 0, "maximum_billable_tokens": 0}
    binding = dict(release_id=prepared.release.release_id, snapshot_sha256=content_hash(prepared.snapshot),
                   withdrawals=[], workload_sha256=content_hash(workload))
    candidate_path = review / "candidate.json"
    old_umask = routine.os.umask(0o077)
    try:
        routine.save(candidate_path, {"id": candidate})
        publication = object.__new__(routine.Publication)
        publication.review = review
        publication.profile = profile
        publication.previous_archive = previous
        publication.state = {}
        publication.code = {}
        publication.receipt_hash = "receipt"
        publication.publication_code = routine.selected_files(routine.ROOT, routine.PUBLICATION_CODE)
        publication.receipt = SimpleNamespace(origin="https://abcdefghijklmnopqrst.supabase.co")
        base = "1" * 40
        report = dict(version=1, base=base, candidate=candidate, candidate_sha256=routine.stage.sha(candidate_path),
                      checkout=checkout.name, selection=selection, binding=binding,
                      bounds=routine.workload_bounds(workload), workload=workload,
                      previous="dpl_Previous", previous_receipt_sha256="previous-receipt",
                      chat="enabled", target_receipt_sha256="receipt", code={},
                      publication_code=publication.publication_code, provider=None,
                      routing={"observed_at": routine.now().isoformat()})
        routine.save(review / routine.REPORT, report)
        evidence = "Fixture owner message | publication-review-sha256:" + routine.stage.sha(review / routine.REPORT)
        decisions = {name: {"candidateId": candidate, "evidence": evidence}
                     for name in routine.stage.APPROVALS}
        routine.save(review / routine.DECISION, decisions)
        monkeypatch.setattr(publication, "verify_local_code", lambda: None)
        monkeypatch.setattr(publication, "select", lambda mode: selection)
        monkeypatch.setattr(routine, "git", lambda *_args, **_kw: base)
        monkeypatch.setattr(routine.hosted_database, "read_receipt", lambda _: (None, "receipt"))
        monkeypatch.setattr(routine.hosted, "main_head", lambda: base)
        monkeypatch.setattr(routine.hosted, "apex", lambda: report["previous"])
        yield publication, report, prepared
    finally:
        routine.os.umask(old_umask)


def simulate_release(routine, approved, monkeypatch, *, interrupted=False, withdrawn=False):
    publication, report, prepared = approved
    events = []
    current = [report["previous"]]
    revision, deployment = "2" * 40, "dpl_Candidate"
    authority = "1" * 64
    receipt = {"revision": revision, "chat": "enabled", "release_id": report["binding"]["release_id"],
               "authority_sha256_at_admission": authority}

    def admit(report, report_sha, decision_sha, prepared, guard):
        events.append("admit")
        guard()
        return dict(**report["binding"], status="ready", decision_sha256=decision_sha, target_receipt_sha256="receipt")

    def commit(*_args, **_kwargs):
        events.append("commit")
        publication.checkpoint(commit="3" * 40)

    def merge(*_args):
        events.extend(["pr", "required-ci", "merge", "main-ci"])
        publication.checkpoint(pr=5, revision=revision)
        return revision

    def stage(report, rev, guard):
        guard()
        assert rev == revision and report["candidate"] == "a" * 64
        if not (publication.archive / "staging.json").exists():
            events.extend(["dispatch", "stage", "archive"])
            publication.archive.mkdir(mode=0o700)
            routine.save(publication.archive / "staging.json", {"deployment_id": deployment})
            routine.save(publication.archive / "release.json", receipt)
            routine.save(publication.archive / "routing.json", {"apex": current[0]})
            publication.checkpoint(run=20, stage_attempt=1)
        return receipt

    @contextmanager
    def store(guard):
        guard()
        yield object()

    def eligibility(store, archive, action, observation):
        events.append(action)
        eligible = {"valid_before": (routine.now() + timedelta(minutes=5)).isoformat(),
                    "authority_sha256": authority}
        if archive == publication.previous_archive:
            return dict(**eligible, deployment_id=report["previous"]), None
        if withdrawn:
            raise routine.VerificationError("Withdrawal prevents promotion")
        return dict(**eligible, deployment_id=deployment), prepared.release

    remote = {}

    def promote(operation, permit):
        assert operation == "promote" and current[0] == report["previous"] and permit["deployment"] == deployment
        assert (publication.profile / routine.admission.CUTOVER_FENCE).exists()
        events.append("promote")
        current[0] = deployment
        remote.update(id=21, status="completed", conclusion="success")
        if interrupted:
            raise URLError("Simulated lost promotion response")
        return 21

    def control_result(operation, permit, path, *, run_id, dispatch, seconds):
        assert operation == "promote" and permit["deployment"] == deployment and run_id == 21 and not dispatch
        return {"routing": {"apex": deployment, "target": deployment}}

    def verify_public(receipt, release):
        assert current[0] == deployment and release == prepared.release
        events.append("public-readback")

    monkeypatch.setattr(publication, "admit", admit)
    monkeypatch.setattr(publication, "git_release", commit)
    monkeypatch.setattr(publication, "merge", merge)
    monkeypatch.setattr(publication, "stage", stage)
    monkeypatch.setattr(publication, "store", store)
    monkeypatch.setattr(routine.hosted, "main_head", lambda: revision if publication.state.get("revision") else report["base"])
    monkeypatch.setattr(routine.hosted, "apex", lambda: current[0])
    monkeypatch.setattr(routine.hosted, "eligibility", eligibility)
    monkeypatch.setattr(routine.hosted, "dispatch_control", promote)
    monkeypatch.setattr(routine.hosted, "control_run", lambda *_args: remote or None)
    monkeypatch.setattr(routine.hosted, "control_result", control_result)
    monkeypatch.setattr(routine.hosted, "verify_public", verify_public)
    monkeypatch.setattr(routine.stage, "check_project", lambda: "project")
    monkeypatch.setattr(routine.stage, "check_runtime", lambda *_: None)
    actual_private_json = routine.admission.private_json
    monkeypatch.setattr(routine.admission, "private_json", lambda path:
                        ({"chat": "enabled", "revision": "4" * 40, "corpus_manifest_sha256": "5" * 64}, "previous-receipt")
                        if path == publication.previous_archive / "release.json" else actual_private_json(path))
    return events, current


def test_single_approval_runs_through_public_readback(routine, approved, monkeypatch):
    publication, report, _ = approved
    events, current = simulate_release(routine, approved, monkeypatch)
    publication.publish()
    assert events == ["admit", "commit", "pr", "required-ci", "merge", "main-ci",
                      "dispatch", "stage", "archive", "keep-current", "promote", "promote", "keep-current", "public-readback"]
    assert current == ["dpl_Candidate"] and publication.state["complete"] is True
    assert publication.state["release_id"] == report["binding"]["release_id"]
    publication.publish()
    assert events.count("public-readback") == 1


def test_technical_approval_reuses_the_protected_flow_without_admission(routine, approved, monkeypatch):
    publication, report, _ = approved
    events, current = simulate_release(routine, approved, monkeypatch)
    report["technical"] = True
    routine.save(publication.review / routine.REPORT, report)
    evidence = "Fixture owner message | publication-review-sha256:" + routine.stage.sha(publication.review / routine.REPORT)
    routine.save(publication.review / routine.DECISION, {
        name: {"candidateId": report["candidate"], "evidence": evidence} for name in routine.technical.APPROVALS
    })

    def unexpected_admission(*_args):
        pytest.fail("Technical publication must not prepare or admit a corpus")

    monkeypatch.setattr(publication, "technical_handoff", lambda *_: {"version": 2})
    monkeypatch.setattr(publication, "admit", unexpected_admission)
    monkeypatch.setattr(routine, "prepare_corpus", unexpected_admission)
    publication.publish()
    assert events == ["commit", "pr", "required-ci", "merge", "main-ci", "dispatch", "stage", "archive",
                      "keep-current", "promote", "promote", "keep-current", "public-readback"]
    assert current == ["dpl_Candidate"] and publication.state["complete"] is True


@pytest.mark.parametrize("invalid", ["decision", "selected-source", "cost"])
def test_stale_review_or_unapproved_budget_stops_before_admission(routine, approved, monkeypatch, invalid):
    publication, report, _ = approved
    events, current = simulate_release(routine, approved, monkeypatch)
    if invalid == "decision":
        routine.save(publication.review / routine.DECISION, {"editorialApproval": None})
    elif invalid == "selected-source":
        path = publication.review / report["checkout"] / report["selection"]["path"]
        path.write_text(path.read_text() + "\n")
    else:
        with pytest.raises(routine.VerificationError, match="ceiling"):
            routine.workload_bounds({"requests": 1, "input_tokens": 1000, "maximum_billable_tokens": 9_000_000})
        report["bounds"]["max_cost_nanodollars"] = 1
        routine.save(publication.review / routine.REPORT, report)
        evidence = "Fixture owner message | publication-review-sha256:" + routine.stage.sha(publication.review / routine.REPORT)
        routine.save(publication.review / routine.DECISION, {
            name: {"candidateId": report["candidate"], "evidence": evidence} for name in routine.stage.APPROVALS
        })
    with pytest.raises(routine.VerificationError):
        publication.publish()
    assert events == [] and current == [report["previous"]]


@pytest.mark.parametrize("combined", [False, True])
def test_uncertain_promotion_continues_by_readback_without_repeating_work(routine, approved, monkeypatch, combined):
    publication, report, prepared = approved
    if combined:
        selection = report["selection"]
        course = "content/courses/synthetic-course.md"
        selection["paths"] = [selection.pop("path"), course]
        selection["files"][course] = routine.stage.sha(publication.review / report["checkout"] / course)
        workload = dict(requests=1, input_tokens=1000, maximum_billable_tokens=30000,
                        fingerprint_transition={"previous": "f"*64, "target": prepared.release.manifest.embedding_fingerprint})
        report.update(workload=workload, bounds=routine.workload_bounds(workload))
        report["binding"]["workload_sha256"] = content_hash(workload)
        routine.save(publication.review / routine.REPORT, report)
        evidence = "Fixture owner message | publication-review-sha256:" + routine.stage.sha(publication.review / routine.REPORT)
        routine.save(publication.review / routine.DECISION, {
            name: {"candidateId": report["candidate"], "evidence": evidence} for name in routine.stage.APPROVALS
        })
    events, current = simulate_release(routine, approved, monkeypatch, interrupted=True)
    with pytest.raises(URLError):
        publication.publish()
    assert current == ["dpl_Candidate"] and "public-readback" not in events
    publication.state = routine.optional_json(publication.review / "publication-progress.json")
    publication.publish()
    assert events.count("admit") == events.count("dispatch") == events.count("archive") == 1
    assert events.count("promote") == 2  # eligibility and one write
    assert events[-1] == "public-readback"


def test_failed_routing_eligibility_preserves_the_previous_release(routine, approved, monkeypatch):
    publication, report, _ = approved
    events, current = simulate_release(routine, approved, monkeypatch, withdrawn=True)
    with pytest.raises(routine.VerificationError, match="Withdrawal"):
        publication.publish()
    assert "keep-current" in events and "public-readback" not in events
    assert not publication.state.get("promotion")
    assert current == [report["previous"]] and publication.previous_archive.is_dir()


@pytest.mark.parametrize("legacy_merge_sha", [False, True])
def test_merged_main_must_match_checked_head_and_tree(routine, approved, monkeypatch, legacy_merge_sha):
    publication, report, _ = approved
    revision, commit, tree = "2" * 40, "3" * 40, "4" * 40
    publication.state["tree"] = tree
    pr = {"number": 5, "state": "open", "merged": False}
    checks = []
    monkeypatch.setattr(routine.hosted, "pr_for", lambda *_: pr)
    monkeypatch.setattr(routine.hosted, "main_head", lambda: revision if pr["merged"] else report["base"])
    monkeypatch.setattr(routine.hosted, "validate_ci", lambda sha, **_: checks.append(sha) or 20)
    observed = {"tree": {"sha": "5" * 40}, "parents": [{"sha": report["base"]}, {"sha": commit}]}
    associated = [{"number": 7}]

    def github(path, *, method=None, data=None):
        if path == "/pulls/5/merge":
            assert checks == [commit] and method == "PUT" and data["sha"] == commit
            pr["merged"] = True
            if legacy_merge_sha:
                pr["merge_commit_sha"] = revision
            return {"merged": True}
        if path == f"/commits/{revision}/pulls":
            return associated
        assert path == f"/git/commits/{revision}"
        return observed

    monkeypatch.setattr(routine.hosted, "github", github)
    if not legacy_merge_sha:
        with pytest.raises(routine.VerificationError, match="associated"):
            publication.merge(report, commit, lambda: None)
        assert checks == [commit] and not publication.state.get("revision")
        associated[0]["number"] = 5
    with pytest.raises(routine.VerificationError, match="exact approved release tree"):
        publication.merge(report, commit, lambda: None)
    assert checks == [commit] and not publication.state.get("revision")
    observed["tree"]["sha"] = tree
    assert publication.merge(report, commit, lambda: None) == revision
    assert checks == [commit, revision]


def test_staging_reuses_the_archived_attempt_after_artifact_expiry(routine, approved, monkeypatch):
    publication, report, prepared = approved
    publication.checkout = publication.review / report["checkout"]
    publication.archive = publication.profile / "archive-fixture"
    revision = "2" * 40
    publication_file = publication.checkout / routine.stage.PUBLICATION
    publication_file.parent.mkdir()
    publication_file.write_text("Exact release handoff fixture")
    fingerprint = prepared.release.manifest.embedding_fingerprint
    report["binding"]["embedding_fingerprint"] = fingerprint
    receipt = {"revision": revision, "candidate_id": report["candidate"],
               "previous_deployment_id": report["previous"], "chat": report["chat"],
               "release_id": report["binding"]["release_id"], "embedding_fingerprint": fingerprint,
               "supabase_url": publication.receipt.origin, "publication_sha256": routine.stage.sha(publication_file),
               "pdf_manifest_sha256": report["selection"]["pdfManifestSha256"],
               "pdf_input_fingerprints": report["selection"]["pdfFingerprints"]}
    events = []
    monkeypatch.setattr(routine.hosted, "main_head", lambda: revision)
    monkeypatch.setattr(routine.hosted, "staging_run", lambda _, __, run_id: (
        {"id": 20, "status": "completed", "run_attempt": 1} if run_id == 20 else None
    ))

    def dispatch(path, *, method, data):
        assert path.endswith("/dispatches") and method == "POST"
        assert data["ref"] == "main" and data["inputs"]["candidate"] == report["candidate"]
        events.append("dispatch")
        return {"workflow_run_id": 20}

    def download(run, kind, expected, target):
        assert run["id"] == 20 and kind == "prebuilt" and expected == routine.hosted.ARCHIVE_FILES
        events.append("download")
        routine.save(target / "release.json", receipt)

    def recover(target, run):
        assert run["id"] == 20
        routine.save(target / "staging.json", {"deployment_id": "dpl_Candidate"})
        routine.save(target / "routing.json", {"apex": report["previous"]})

    monkeypatch.setattr(routine.hosted, "github", dispatch)
    monkeypatch.setattr(routine.hosted, "artifact", download)
    monkeypatch.setattr(routine.hosted, "download_staging", recover)
    assert publication.stage(report, revision, lambda: None) == receipt
    assert publication.stage(report, revision, lambda: None) == receipt
    assert events == ["dispatch", "download"]


def test_failed_protected_worker_uses_read_only_reconciliation(routine, approved, monkeypatch):
    publication, report, _ = approved
    publication.archive = publication.profile / "archive"
    publication.archive.mkdir()
    permit = {"deployment": "dpl_Candidate", "revision": report["base"]}
    run = {"id": 21, "status": "completed", "conclusion": "failure"}
    operations = []
    monkeypatch.setattr(routine.hosted, "control_run", lambda *_: run)

    def result(operation, payload, path, *, run_id=None, dispatch=True, seconds=300):
        operations.append(operation)
        if operation == "promote":
            assert not dispatch and run_id == 21
            raise routine.VerificationError("The promotion result artifact was lost")
        assert operation == "reconcile" and dispatch and payload["deployment"] == permit["deployment"]
        return {"routing": {"apex": permit["deployment"], "target": permit["deployment"]}}

    monkeypatch.setattr(routine.hosted, "control_result", result)
    assert publication.promotion_readback(permit)["target"] == "dpl_Candidate"
    assert operations == ["promote", "reconcile"]


def test_dispatched_run_waits_for_exact_metadata(routine, monkeypatch):
    hosted = routine.hosted
    revision = "a" * 40
    title = "inspect " + "b" * 64
    exact = {
        "display_title": title, "head_sha": revision, "head_branch": "main",
        "event": "workflow_dispatch", "path": ".github/workflows/validate.yml",
        "actor": {"login": hosted.stage.OWNER},
        "triggering_actor": {"login": hosted.stage.OWNER}, "status": "in_progress",
    }
    reads = iter([{**exact, "display_title": "Pending metadata", "status": "queued"}, exact])
    sleeps = []
    monkeypatch.setattr(hosted, "github", lambda path: next(reads))
    monkeypatch.setattr(hosted.time, "sleep", sleeps.append)
    assert hosted.dispatched_run(revision, title, run_id=7) == exact
    assert sleeps == [10]

    monkeypatch.setattr(hosted, "github", lambda path: {
        **exact, "head_sha": "c" * 40, "status": "completed",
    })
    with pytest.raises(routine.VerificationError, match="authorized main revision and owner"):
        hosted.dispatched_run(revision, title, run_id=7)
