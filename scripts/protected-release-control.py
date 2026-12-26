"""Inspect or promote the exact release inside the protected Actions environment."""
from base64 import b64decode
from datetime import datetime, timezone
from hashlib import sha256
import json
import os
from pathlib import Path
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode

from hosted_release import VerificationError, require, verify_rpc
from knowledge.normalize import content_hash
from knowledge.releases import ReleaseManifest
import publication_hosted as hosted

stage = hosted.stage
profiles = stage.profiles
# Withhold a new write close to expiry, including its response timeout.
WRITE_MARGIN_SECONDS = 35
PERMIT_FIELDS = {
    "revision", "candidate", "previous_deployment", "chat", "deployment", "stage_run", "stage_attempt",
    "release_sha256", "staging_sha256", "routing_sha256", "authority_sha256",
    "previous_revision", "previous_manifest_sha256",
    "expires_at", "review_sha256",
}


def runtime_settings():
    return {"runtime": {
        "SITE_URL": stage.SITE_URL, "SUPABASE_URL": os.environ["SUPABASE_URL"],
        "CHAT_LIMITER_NAMESPACE": "digital-twin-production", "CHAT_LIMITER_EPOCH": "v1",
    }}


def observe(deployments, *, allow_assignment_drift=False):
    base, configuration, automatic, target = stage.project_configuration(
        allow_assignment_drift=allow_assignment_drift)
    apex = hosted.apex()
    require(target == apex, "Vercel production target and apex do not agree")
    inventory = {}
    for deployment_id in set(deployments):
        require(stage.matches(stage.DEPLOYMENT_ID, deployment_id), "Invalid exact deployment ID")
        deployment = stage.vercel(f"/v13/deployments/{deployment_id}")
        require((deployment["id"], deployment["projectId"], deployment["target"], deployment["readyState"])
                == (deployment_id, stage.PROJECT, "production", "READY"),
                "Expected a READY deployment in the exact production project")
        aliases = stage.deployment_aliases(deployment_id)
        require({alias for alias in aliases if not alias.endswith(".vercel.app")}
                == ({stage.APEX} if deployment_id == apex else set()),
                "Unexpected aliases assigned to a protected release")
        protected_hosts = {deployment["url"], *(alias for alias in aliases if alias.endswith(".vercel.app"))}
        for host in sorted(protected_hosts):
            hosted.protected(host)
        meta = deployment.get("meta", {})
        inventory[deployment_id] = {
            **{key: deployment[key] for key in ("id", "url", "projectId", "target", "readyState")},
            "meta": {key: meta[key] for key in ("releaseRevision", "releaseReceipt", "releaseArtifact", "releaseChat")
                     if key in meta},
            "aliases": sorted(aliases), "protected_hosts": sorted(protected_hosts),
        }
    providers = {d["meta"].get("releaseChat", "gemini") for d in inventory.values()}
    available = []
    runtime = stage.check_runtime(base, runtime_settings(), providers=providers, available=available)
    return {"observed_at": datetime.now(timezone.utc).isoformat(), "apex": apex, "target": target,
            "supabase_url": os.environ["SUPABASE_URL"],
            "auto_assign": automatic, "configuration_sha256": content_hash([configuration, runtime]),
            "deployments": inventory, "credential_profiles": available}


def staged_binding(receipt, staged, observation):
    deployment = observation["deployments"][staged["deployment_id"]]
    require(deployment["url"] == staged["deployment_url"].removeprefix("https://")
            and deployment["meta"] == {**profiles.metadata(receipt), "releaseRevision": receipt["revision"],
                                       "releaseReceipt": staged["receipt_sha256"],
                                       "releaseArtifact": receipt["artifact_sha256"]}
            and staged["artifact_sha256"] == receipt["artifact_sha256"]
            and staged["previous_deployment_id"] == receipt["previous_deployment_id"],
            "The exact staged deployment is no longer bound to its release receipt")
    return deployment


def permit_current(permit):
    remaining = permit["expires_at"] - time.time()
    require(WRITE_MARGIN_SECONDS < remaining <= hosted.CUTOVER_SECONDS,
            "Protected cutover authority is stale or too close to expiry")


def provider_write(path, method, data=None):
    query = "?" + urlencode({"teamId": stage.TEAM})
    with hosted.http("https://api.vercel.com", path + query,
                     token=os.environ["VERCEL_TOKEN"], data=data, method=method) as response:
        return response.status


def last_alias_request():
    return stage.vercel(f"/v9/projects/{stage.PROJECT}", rollbackInfo="true").get("lastAliasRequest") or {}


def verify_outcome(receipt, staged, baseline, *, wait):
    deadline = time.monotonic() + (45 if wait else 0)
    while True:
        apex = hosted.apex()
        require(apex in {staged["deployment_id"], staged["previous_deployment_id"]},
                "Production moved to an unrelated deployment")
        request = last_alias_request()
        exact_request = (request.get("type"), request.get("fromDeploymentId"), request.get("toDeploymentId")) == (
            "promote", staged["previous_deployment_id"], staged["deployment_id"])
        status = request.get("jobStatus")
        if exact_request:
            require(status not in {"failed", "skipped"}, "Vercel did not complete the exact promotion")
        if apex == staged["deployment_id"] and exact_request and status == "succeeded":
            current = observe([apex], allow_assignment_drift=True)
            require(current["apex"] == apex and current["configuration_sha256"] == baseline["configuration_sha256"],
                    "Vercel configuration or routing changed beyond auto-assignment")
            staged_binding(receipt, staged, current)
            return current
        require(time.monotonic() < deadline, "Vercel has not confirmed completion of the exact promotion")
        time.sleep(2)


def route(operation, permit, receipt, staged, baseline, release, previous_release):
    deployment_id = staged["deployment_id"]
    require(baseline["auto_assign"] is False
            and baseline["apex"] == baseline["target"] == permit["previous_deployment"],
            "The protected staging baseline did not verify disabled automatic assignment")
    baseline_deployment = staged_binding(receipt, staged, baseline)
    require(not baseline_deployment["aliases"], "The staged baseline is already aliased")
    if operation == "reconcile":
        result = verify_outcome(receipt, staged, baseline, wait=False)
        require(result["auto_assign"] is False,
                "The exact deployment is live but automatic assignment still needs owner reconciliation")
        return result

    permit_current(permit)
    before = observe([permit["previous_deployment"], deployment_id])
    require(before["apex"] == permit["previous_deployment"]
            and before["configuration_sha256"] == baseline["configuration_sha256"]
            and before["deployments"] == baseline["deployments"],
            "Protected routing or configuration changed after staging")
    # Observe both exact eligible corpora again so a lost local session cannot
    # turn a newly withdrawn member into a stale cutover.
    verify_rpc(previous_release, receipt["supabase_url"])
    verify_rpc(release, receipt["supabase_url"])
    stage.check_main(permit["revision"])
    require(hosted.apex() == permit["previous_deployment"], "The apex changed before the protected promotion request")
    require(last_alias_request().get("jobStatus") not in {"pending", "in-progress"},
            "Vercel already has an outstanding routing operation")
    permit_current(permit)
    write_error = None
    try:
        status = provider_write(f"/v10/projects/{stage.PROJECT}/promote/{deployment_id}", "POST", {})
        require(status in {201, 202}, "Vercel returned an unexpected promotion status")
    except (HTTPError, URLError, TimeoutError) as error:
        write_error = error
    try:
        current = verify_outcome(receipt, staged, before, wait=not isinstance(write_error, HTTPError))
    except VerificationError:
        if isinstance(write_error, HTTPError):
            raise VerificationError(f"Vercel promotion returned HTTP {write_error.code}; reconcile before another write") from None
        raise
    if current["auto_assign"]:
        # Only the one accepted side effect can be repaired, and only after
        # exact target, apex, protected hosts and remaining settings agree.
        stage.check_main(permit["revision"])
        permit_current(permit)
        repair_error = None
        try:
            provider_write(f"/v9/projects/{stage.PROJECT}", "PATCH", {"autoAssignCustomDomains": False})
        except (HTTPError, URLError, TimeoutError) as error:
            repair_error = error
        current = verify_outcome(receipt, staged, before, wait=False)
        if current["auto_assign"]:
            if isinstance(repair_error, HTTPError):
                raise VerificationError(f"Vercel configuration repair returned HTTP {repair_error.code}; read-back still shows drift") from None
            raise VerificationError("Vercel configuration repair could not be verified; read-back still shows drift")
    return current


def publication_inputs(permit, directory):
    require(set(permit) == PERMIT_FIELDS
            and all(stage.matches(stage.DIGEST, permit[key]) for key in (
                "candidate", "release_sha256", "staging_sha256", "routing_sha256", "authority_sha256",
                "previous_manifest_sha256", "review_sha256"))
            and stage.matches(stage.REVISION, permit["previous_revision"])
            and all(stage.matches(stage.DEPLOYMENT_ID, permit[key]) for key in ("deployment", "previous_deployment"))
            and permit["chat"] in {"enabled", "disabled"}
            and all(type(permit[key]) is int and permit[key] > 0
                    for key in ("stage_run", "stage_attempt", "expires_at")),
            "Invalid protected cutover authorization")
    run = hosted.staging_run(permit["revision"], permit, permit["stage_run"])
    require(run["status"] == "completed" and run["conclusion"] == "success"
            and run["run_attempt"] == permit["stage_attempt"], "The exact protected staging attempt did not pass")
    artifacts = directory / "staging"
    artifacts.mkdir()
    hosted.artifact(run, "staged", hosted.STAGED_FILES, artifacts)
    receipt_file = artifacts / "release.json"
    staging_file = artifacts / "staging.json"
    routing_file = artifacts / "routing.json"
    require(stage.sha(receipt_file) == permit["release_sha256"]
            and stage.sha(staging_file) == permit["staging_sha256"]
            and stage.sha(routing_file) == permit["routing_sha256"],
            "The protected staging evidence differs from cutover authorization")
    receipt = stage.read_json(receipt_file)
    staged = stage.read_json(staging_file)
    baseline = stage.read_json(routing_file)
    release, space = stage.release_inputs()
    publication = stage.read_json(stage.PUBLICATION)
    _, approved_technical = stage.bind_publication(
        publication, permit["candidate"], release, permit["revision"], permit["chat"])
    profile = profiles.selected(publication)
    provider = profiles.verify_receipt(receipt, profile)
    require(receipt["runtime"] == stage.runtime_settings(release, space, receipt["supabase_url"],
                                                         permit["chat"], provider),
            "Runtime differs from the exact selected release")
    for name in stage.technical.approvals(profile) if approved_technical else stage.APPROVALS:
        require(receipt[name] == publication[name], "Release decision mismatch")
    if approved_technical:
        require(receipt["technical_previous_revision"] == approved_technical["previousRevision"]
                == permit["previous_revision"], "The technical recovery revision changed")
    require((receipt["revision"], receipt["candidate_id"], receipt["previous_deployment_id"], receipt["chat"],
             receipt["authority_sha256_at_admission"], staged["deployment_id"], staged["receipt_sha256"])
            == (permit["revision"], permit["candidate"], permit["previous_deployment"], permit["chat"],
                permit["authority_sha256"], permit["deployment"], permit["release_sha256"])
            and receipt["publication_sha256"] == stage.sha(stage.PUBLICATION)
            and receipt["corpus_manifest_sha256"] == stage.sha(stage.RELEASE_PATH)
            and receipt["release_id"] == release.release_id
            and receipt["embedding_fingerprint"] == release.manifest.embedding_fingerprint
            and receipt["supabase_url"] == os.environ["SUPABASE_URL"],
            "Cutover authority is inconsistent with the exact approved main release")
    previous = baseline["deployments"][permit["previous_deployment"]]
    profiles.verify_previous(receipt, previous["meta"])
    require(previous["meta"]["releaseRevision"] == permit["previous_revision"],
            "The approved recovery revision differs from the previous deployment")
    pinned = hosted.github(f"/contents/{stage.RELEASE_PATH}", ref=permit["previous_revision"])
    raw = b64decode(pinned["content"])
    require(sha256(raw).hexdigest() == permit["previous_manifest_sha256"],
            "The previous eligible corpus pin differs from the authorized recovery evidence")
    previous_release = ReleaseManifest.model_validate_json(raw)
    return receipt, staged, baseline, release, previous_release


def main():
    operation, *args = sys.argv[1:]
    if operation == "stage-observation":
        release_directory = Path(args[0])
        receipt = stage.read_json(release_directory / "release.json")
        staged = stage.read_json(release_directory / "staging.json")
        stage.check_dispatch(receipt["revision"])
        snapshot = observe([staged["previous_deployment_id"], staged["deployment_id"]])
        staged_binding(receipt, staged, snapshot)
        stage.write_json(release_directory / "routing.json", snapshot)
        return
    require(operation in {"inspect", "promote", "reconcile"} and len(args) == 1,
            "Unsupported protected release control")
    require(len(os.environ["RELEASE_CONTROL"]) <= 4096, "Protected release request is too large")
    payload = json.loads(os.environ["RELEASE_CONTROL"])
    require(payload["revision"] == os.environ["RELEASE_REVISION"]
            and content_hash(payload) == os.environ["RELEASE_CORRELATION"],
            "Protected release request differs from the dispatch binding")
    stage.check_dispatch(payload["revision"])
    require(os.environ["GITHUB_RUN_ATTEMPT"] == "1" or operation != "promote",
            "A cutover write cannot be rerun; inspect the original result")
    stage.check_main(payload["revision"])
    directory = Path(args[0])
    directory.mkdir()
    if operation == "inspect":
        require(set(payload) == {"revision", "deployment", "nonce"}
                and stage.matches(stage.DIGEST, payload["nonce"]),
                "Invalid read-only protected inspection request")
        result = observe([payload["deployment"]])
    else:
        permit = payload
        if operation == "reconcile":
            require(stage.matches(stage.DIGEST, payload.get("inspection_nonce")), "Invalid reconciliation request")
            permit = {key: value for key, value in payload.items() if key != "inspection_nonce"}
        if operation == "promote":
            permit_current(permit)
        result = route(operation, permit, *publication_inputs(permit, directory))
    stage.write_json(directory / "routing.json", {"operation": operation,
                                                   "request_sha256": content_hash(payload), "routing": result})


if __name__ == "__main__":
    try:
        main()
    except VerificationError as error:
        raise SystemExit(f"Protected release control paused. {error}.") from None
    except HTTPError as error:
        raise SystemExit(f"Protected release control paused after HTTP {error.code}.") from None
    except Exception:
        raise SystemExit("Protected release control paused. Reconcile the exact run before any further write.") from None
