"""Offline cutover guard and Vercel write/read-back checks."""
from importlib import import_module
from pathlib import Path
import time
from urllib.error import HTTPError, URLError

import pytest

from knowledge.admission_cli import CUTOVER_FENCE, check_cutover_fence
from knowledge.releases import IndexingError


@pytest.fixture
def control(monkeypatch):
    monkeypatch.syspath_prepend(str(Path(__file__).resolve().parents[3] / "scripts"))
    return import_module("protected-release-control")


@pytest.fixture
def release(control, monkeypatch):
    deployment = "dpl_Candidate"
    previous = "dpl_Previous"
    revision = "a" * 40
    staged = dict(deployment_id=deployment, previous_deployment_id=previous,
                  deployment_url="https://candidate.vercel.app",
                  artifact_sha256="1" * 64, receipt_sha256="2" * 64)
    receipt = dict(revision=revision, runtime={"LLM_PROVIDER": "gemini"}, artifact_sha256=staged["artifact_sha256"],
                   previous_deployment_id=previous, supabase_url="https://fixture.supabase.co")
    permit = dict(revision=revision, deployment=deployment, previous_deployment=previous,
                  expires_at=int(time.time()) + 240)
    candidate = dict(url="candidate.vercel.app", aliases=[], meta=dict(
        releaseRevision=revision, releaseReceipt=staged["receipt_sha256"],
        releaseArtifact=staged["artifact_sha256"]))
    before = dict(auto_assign=False, target=previous, apex=previous, configuration_sha256="project",
                  deployments={deployment: candidate, previous: {"aliases": [control.stage.APEX]}})
    live = {**before, "target": deployment, "apex": deployment,
            "deployments": {deployment: {**candidate, "aliases": [control.stage.APEX]}}}
    events = []
    state = {"routing": before}

    def observe(deployments, **options):
        events.append("observe")
        return state["routing"]

    monkeypatch.setattr(control, "observe", observe)
    monkeypatch.setattr(control.hosted, "apex", lambda: state["routing"]["apex"])
    monkeypatch.setattr(control, "last_alias_request", lambda: (
        {"type": "promote", "fromDeploymentId": previous, "toDeploymentId": deployment,
         "jobStatus": state.get("job_status", "succeeded")}
        if state["routing"]["apex"] == deployment else {}
    ))
    monkeypatch.setattr(control, "verify_rpc", lambda manifest, _: events.append(manifest))
    monkeypatch.setattr(control.stage, "check_main", lambda _: events.append("main"))
    return dict(permit=permit, receipt=receipt, staged=staged, baseline=before,
                release="candidate-rpc", previous_release="previous-rpc"), state, live, events


@pytest.mark.parametrize("auto_assign", [False, True])
def test_exact_promotion_and_only_conditional_flag_repair(control, release, monkeypatch, auto_assign):
    args, state, live, events = release
    writes = []

    def write(path, method, data=None):
        writes.append((path, method, data))
        assert events[:4] == ["observe", "previous-rpc", "candidate-rpc", "main"]
        if method == "POST":
            state["routing"] = {**live, "auto_assign": auto_assign}
            return 201
        state["routing"] = live
        return 200

    monkeypatch.setattr(control, "provider_write", write)
    assert control.route("promote", **args) == live
    assert writes[0] == (f"/v10/projects/{control.stage.PROJECT}/promote/dpl_Candidate", "POST", {})
    assert writes[1:] == ([(f"/v9/projects/{control.stage.PROJECT}", "PATCH",
                            {"autoAssignCustomDomains": False})] if auto_assign else [])


@pytest.mark.parametrize("mismatch", ["expiry", "receipt", "configuration"])
def test_stale_or_mismatched_release_cannot_write(control, release, monkeypatch, mismatch):
    args, state, _, _ = release
    if mismatch == "expiry":
        args["permit"]["expires_at"] = int(time.time()) - 1
    elif mismatch == "receipt":
        args["staged"]["receipt_sha256"] = "9" * 64
    else:
        state["routing"] = {**args["baseline"], "configuration_sha256": "changed"}
    monkeypatch.setattr(control, "provider_write", lambda *_: pytest.fail("Unauthorized write"))
    with pytest.raises(control.VerificationError):
        control.route("promote", **args)


def test_lost_promotion_response_reconciles_exact_target_without_a_second_write(control, release, monkeypatch):
    args, state, live, _ = release
    writes = []

    def write(path, method, data=None):
        writes.append(method)
        state["routing"] = live
        raise URLError("Lost response after promotion")

    monkeypatch.setattr(control, "provider_write", write)
    assert control.route("promote", **args) == live
    assert control.route("reconcile", **args) == live
    assert writes == ["POST"]


@pytest.mark.parametrize("denied", ["POST", "PATCH"])
def test_missing_permission_reads_back_and_stops(control, release, monkeypatch, denied):
    args, state, live, events = release
    writes = []

    def write(path, method, data=None):
        writes.append(method)
        if method == denied:
            raise HTTPError("https://api.vercel.com", 403, "Denied", {}, None)
        state["routing"] = {**live, "auto_assign": True}
        return 201

    monkeypatch.setattr(control, "provider_write", write)
    with pytest.raises(control.VerificationError, match="HTTP 403"):
        control.route("promote", **args)
    assert writes == (["POST"] if denied == "POST" else ["POST", "PATCH"])
    assert state["routing"]["auto_assign"] is (denied == "PATCH")
    if denied == "PATCH":
        assert events.count("observe") == 3
        with pytest.raises(control.VerificationError, match="owner reconciliation"):
            control.route("reconcile", **args)
        assert writes == ["POST", "PATCH"]


def test_unrelated_post_promotion_drift_is_never_repaired(control, release, monkeypatch):
    args, state, live, _ = release
    writes = []

    def write(path, method, data=None):
        writes.append(method)
        state["routing"] = {**live, "auto_assign": True, "configuration_sha256": "unrelated"}
        return 201

    monkeypatch.setattr(control, "provider_write", write)
    with pytest.raises(control.VerificationError, match="configuration or routing changed"):
        control.route("promote", **args)
    assert writes == ["POST"]


def test_alias_change_alone_cannot_authorize_repair(control, release):
    args, state, live, _ = release
    state.update(routing={**live, "auto_assign": True}, job_status="in-progress")
    with pytest.raises(control.VerificationError, match="has not confirmed"):
        control.verify_outcome(args["receipt"], args["staged"], args["baseline"], wait=False)


def test_interrupted_owner_cutover_serializes_writes_until_expiry(tmp_path):
    tmp_path.chmod(0o700)
    path = tmp_path / CUTOVER_FENCE
    path.write_text('{"expires_at": %d}' % (time.time() + 240))
    path.chmod(0o600)
    for operation in ("admit", "withdraw"):
        with pytest.raises(IndexingError):
            check_cutover_fence(tmp_path, operation)
    path.write_text('{"expires_at": 1}')
    check_cutover_fence(tmp_path, "withdraw")
    with pytest.raises(IndexingError):
        check_cutover_fence(tmp_path, "admit")


def test_protected_worker_requires_the_exact_successful_staging_attempt(control, tmp_path, monkeypatch):
    permit = dict(
        revision="a" * 40, candidate="1" * 64, previous_deployment="dpl_Previous",
        chat="enabled", deployment="dpl_Candidate", stage_run=20, stage_attempt=1,
        release_sha256="2" * 64, staging_sha256="3" * 64, routing_sha256="4" * 64,
        authority_sha256="5" * 64, previous_revision="b" * 40, previous_manifest_sha256="6" * 64,
        expires_at=int(time.time()) + 240, review_sha256="7" * 64,
    )
    run = {"conclusion": "success", "status": "completed", "run_attempt": 2}
    monkeypatch.setattr(control.hosted, "staging_run", lambda *_: run)
    with pytest.raises(control.VerificationError, match="exact protected staging attempt"):
        control.publication_inputs(permit, tmp_path)
    assert not list(tmp_path.iterdir())
    run["run_attempt"] = 1

    def files(_, kind, expected, target):
        assert kind == "staged" and expected == control.hosted.STAGED_FILES
        for file in expected:
            (target / file).write_text("{}")

    monkeypatch.setattr(control.hosted, "artifact", files)
    with pytest.raises(control.VerificationError, match="staging evidence differs"):
        control.publication_inputs(permit, tmp_path)
