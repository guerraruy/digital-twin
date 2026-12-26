"""GitHub and Vercel operations for the owner-local publication command."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from hashlib import sha256
from importlib import import_module
from io import BytesIO
import json
import os
from pathlib import Path
import tarfile
import time
from urllib.error import HTTPError
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, build_opener
from zipfile import ZipFile

from hosted_release import NoRedirect, require, verify_rpc
from knowledge.admission_cli import private_json
from knowledge.normalize import content_hash
from knowledge.release_admission import authority_hash
from knowledge.releases import ReleaseManifest
from knowledge.rollback import RollbackInventory, assess_rollback

stage = import_module("stage-mvp-release")
WORKFLOW = "validate.yml"
REPO = f"/repos/{stage.REPOSITORY}"
ARCHIVE_FILES = {"release.json", "pdf-manifest.json", stage.ARCHIVE}
STAGED_FILES = {"release.json", "staging.json", "routing.json"}
CUTOVER_SECONDS = 300


def http(origin, path, *, token=None, data=None, method=None, version=None):
    headers = {"User-Agent": stage.REPOSITORY, "Accept": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if version:
        headers["X-GitHub-Api-Version"] = version
    if data is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(data).encode()
    return build_opener(NoRedirect()).open(
        Request(origin + path, headers=headers, data=data, method=method), timeout=30
    )


def github(path, *, data=None, method=None, repository=True, **params):
    path = (REPO if repository else "") + path
    if params:
        path += "?" + urlencode(params)
    with http("https://api.github.com", path, token=os.environ["GH_TOKEN"], data=data,
              method=method, version="2026-03-10") as response:
        return json.load(response) if response.status != 204 else None


def main_head():
    return github("/git/ref/heads/main")["object"]["sha"]


def apex():
    alias = stage.vercel(f"/v4/aliases/{stage.APEX}", projectId=stage.PROJECT)
    require((alias["alias"], alias["projectId"]) == (stage.APEX, stage.PROJECT)
            and not alias.get("deletedAt") and not alias.get("redirect"),
            "The public alias is outside the approved project")
    return alias["deploymentId"]


def readiness():
    require(github("/user", repository=False)["login"] == stage.OWNER,
            "The protected dispatch requires the repository owner's existing GitHub identity")
    repo = github("")
    require(repo["full_name"] == stage.REPOSITORY and repo["default_branch"] == "main"
            and repo["permissions"]["push"] and repo["allow_merge_commit"]
            and github("/branches/main")["protected"],
            "The expected protected repository and merge capability are unavailable")


def pr_for(branch, commit):
    rows = github("/pulls", state="all", head=f"{stage.OWNER}:{branch}", base="main", per_page=100)
    require(len(rows) <= 1, "Multiple pull requests match the release branch")
    if not rows:
        return None
    pr = rows[0]
    require(pr["head"]["sha"] == commit and pr["head"]["repo"]["full_name"] == stage.REPOSITORY
            and pr["base"]["ref"] == "main" and pr["base"]["repo"]["full_name"] == stage.REPOSITORY,
            "The pull request no longer contains the approved branch head")
    return github(f"/pulls/{pr['number']}")


def wait_for(check, description, *, seconds=2400):
    deadline = time.monotonic() + seconds
    while True:
        result = check()
        if result is not None:
            return result
        require(time.monotonic() < deadline, f"Still waiting for {description}; resume the same publication")
        time.sleep(10)


def workflow_runs(revision, event, branch):
    result = github(f"/actions/workflows/{WORKFLOW}/runs", head_sha=revision, event=event,
                    branch=branch, per_page=100)
    require(result["total_count"] <= 100, "Too many workflow runs to establish a unique release")
    return result["workflow_runs"]


def validate_ci(revision, *, pr=None):
    def check():
        rows = workflow_runs(revision, "pull_request" if pr else "push", pr["head"]["ref"] if pr else "main")
        if pr:
            rows = [run for run in rows if any(item["number"] == pr["number"] for item in run["pull_requests"])]
        if not rows:
            return None
        run = max(rows, key=lambda row: row["id"])
        if run["status"] != "completed":
            return None
        jobs = github(f"/actions/runs/{run['id']}/attempts/{run['run_attempt']}/jobs")["jobs"]
        require(run["conclusion"] == "success" and any(
            job["name"] == "validate" and job["conclusion"] == "success" for job in jobs
        ), "Mandatory GitHub validation failed")
        return run["id"]

    return wait_for(check, "mandatory validation")


def dispatched_run(revision, title, run_id=None):
    if run_id is None:
        rows = [run for run in workflow_runs(revision, "workflow_dispatch", "main")
                if run["display_title"] == title]
        require(len(rows) <= 1, "Multiple staging runs match the release; reconcile the exact attempt")
        if not rows:
            return None
        run_id = rows[0]["id"]

    def verified():
        run = github(f"/actions/runs/{run_id}")
        if (run["display_title"] == title and run["head_sha"] == revision
                and run["head_branch"] == "main" and run["event"] == "workflow_dispatch"
                and run["path"] == f".github/workflows/{WORKFLOW}"
                and (run.get("actor") or {}).get("login") == stage.OWNER
                and (run.get("triggering_actor") or {}).get("login") == stage.OWNER):
            return run
        # The dispatch endpoint can return a run ID before its metadata settles.
        require(run["status"] != "completed",
                "The workflow run does not match the authorized main revision and owner")
        return None

    return wait_for(verified, "the exact authorized workflow metadata", seconds=30)


def staging_run(revision, inputs, run_id=None):
    return dispatched_run(revision, f"Stage {inputs['candidate']} {inputs['previous_deployment']} {inputs['chat']}", run_id)


def control_title(operation, payload):
    return f"{operation} {content_hash(payload)}"


def control_run(operation, payload, run_id=None):
    return dispatched_run(payload["revision"], control_title(operation, payload), run_id)


def dispatch_control(operation, payload):
    require(operation in {"inspect", "promote", "reconcile"}, "Unsupported protected release operation")
    response = github(f"/actions/workflows/{WORKFLOW}/dispatches", method="POST", data={
        "ref": "main",
        "inputs": {
            "operation": operation, "revision": payload["revision"],
            "control": json.dumps(payload, separators=(",", ":"), sort_keys=True),
            "correlation": content_hash(payload),
        },
    })
    return response.get("workflow_run_id") if response else None


def control_result(operation, payload, path, *, run_id=None, dispatch=True, seconds=300):
    run = control_run(operation, payload, run_id)
    if run is None and dispatch:
        run_id = dispatch_control(operation, payload)

    def finished():
        observed = control_run(operation, payload, run_id)
        return observed if observed and observed["status"] == "completed" else None

    run = run if run and run["status"] == "completed" else wait_for(
        finished, f"protected {operation}", seconds=seconds)
    require(run["conclusion"] == "success",
            f"Protected {operation} failed in Actions run {run['id']}; reconcile the exact release")
    path.mkdir(exist_ok=True, mode=0o700)
    artifact(run, operation, {"routing.json"}, path)
    result = stage.read_json(path / "routing.json")
    require(result["operation"] == operation and result["request_sha256"] == content_hash(payload),
            "The protected routing result does not match the exact request")
    return result


def artifact(run, kind, expected, directory):
    name = f"{kind}-{run['head_sha']}-{run['run_attempt']}"
    rows = github(f"/actions/runs/{run['id']}/artifacts", name=name)["artifacts"]
    require(len(rows) == 1 and not rows[0]["expired"] and rows[0]["name"] == name,
            "The exact Actions release archive is unavailable")
    item = rows[0]
    path = f"{REPO}/actions/artifacts/{int(item['id'])}/zip"
    try:
        http("https://api.github.com", path, token=os.environ["GH_TOKEN"], version="2026-03-10").close()
        require(False, "Unexpected Actions artifact redirect response")
    except HTTPError as error:
        redirect = urlsplit(error.headers.get("Location", ""))
        require(error.code == 302 and redirect.scheme == "https" and redirect.hostname
                and redirect.username is None and redirect.port in (None, 443),
                "Actions did not provide an HTTPS artifact download")
    # The signed artifact URL is used without forwarding the GitHub credential.
    with http(f"https://{redirect.hostname}", redirect.path + "?" + redirect.query) as response:
        data = response.read(150_000_001)
    require(len(data) <= 150_000_000 and item["digest"] == "sha256:" + sha256(data).hexdigest(),
            "The Actions archive digest or size did not match")
    with ZipFile(BytesIO(data)) as archive:
        require(len(archive.infolist()) == len(expected) and set(archive.namelist()) == expected
                and sum(info.file_size for info in archive.infolist()) <= 150_000_000,
                "Unexpected Actions archive members")
        for file in expected:
            target = directory / file
            payload = archive.read(file)
            if target.exists():
                require(sha256(payload).hexdigest() == stage.file_digest(target),
                        "Retained Actions artifact differs from this attempt")
            else:
                pending = target.with_suffix(".download")
                with pending.open("wb") as stream:
                    stream.write(payload)
                    stream.flush()
                    os.fsync(stream.fileno())
                os.replace(pending, target)


def deployment_metadata(directory, receipt):
    return {**stage.profiles.metadata(receipt), "releaseRevision": receipt["revision"],
            "releaseReceipt": stage.sha(directory / "release.json"),
            "releaseArtifact": receipt["artifact_sha256"]}


def download_staging(directory, run):
    require(run["conclusion"] == "success",
            "Staging is unconfirmed; reconcile the exact uploaded deployment before any new staging dispatch")
    artifact(run, "staged", STAGED_FILES, directory)


def release_in_archive(directory, receipt):
    archive_path = directory / stage.ARCHIVE
    require(stage.file_digest(archive_path) == receipt["artifact_sha256"], "The retained prebuilt archive changed")
    with tarfile.open(archive_path, "r:gz") as archive:
        for member in archive.getmembers():
            if (member.isfile() and member.size < 1_000_000
                    and member.name.startswith(".vercel/output/functions/")
                    and member.name.endswith("/content/generated/corpus-release.json")):
                with archive.extractfile(member) as file:
                    raw = file.read()
                if sha256(raw).hexdigest() == receipt["corpus_manifest_sha256"]:
                    release = ReleaseManifest.model_validate_json(raw)
                    require(release.release_id == receipt["release_id"], "The archive corpus binding changed")
                    stage.verify_members(archive, release)
                    return release
    require(False, "No matching corpus manifest in the prebuilt archive")


def protected(host):
    require(stage.matches(stage.GENERATED, f"https://{host}"), "Unexpected generated host")
    try:
        with http(f"https://{host}", "/en-US"):
            require(False, "A generated deployment host permits anonymous access")
    except HTTPError as error:
        location = urlsplit(error.headers.get("Location", ""))
        require(error.code in (401, 403) or (error.code in (302, 307)
                and (location.scheme, location.netloc) == ("https", "vercel.com")),
                "Generated-host protection could not be verified")


def routes_for(release):
    result = {}
    for locale in ("en-US", "it-IT", "pt-BR"):
        for path in ("", "/cv", "/cv/print", "/courses"):
            result[f"/{locale}{path}"] = set()
        for doc in release.manifest.documents:
            route = "/cv" if doc.source.source_type == "cv" else "/" + str(Path(doc.source.path).relative_to("content").with_suffix(""))
            result[f"/{locale}{route}"] = {chunk.citation.anchor for chunk in doc.chunks}
    return result


def check_page(path, html, anchors, receipt):
    locale = path.split("/")[1]
    require(len(html) <= 5_000_000 and f'<html lang="{locale}"' in html
            and all(f'id="{anchor}"' in html for anchor in anchors)
            and "data-cv-editorial-review" not in html and "data-project-editorial-review" not in html and "/cv/download/" not in html,
            "The localized page is incomplete or contains private review content")
    if path == f"/{locale}":
        stage.profiles.verify_notice(html, receipt["runtime"]["LLM_PROVIDER"])
        require('id="chat-privacy"' in html, "The public chat entry page is incomplete")
    if path == f"/{locale}/cv":
        require(f'href="{receipt["pdfs"][locale]["url"]}"' in html,
                "The localized CV links to a different PDF")


def verify_packaged_routes(directory, release, receipt):
    routes = routes_for(release)
    with tarfile.open(directory / stage.ARCHIVE, "r:gz") as archive:
        for path, anchors in routes.items():
            member = archive.getmember(".vercel/output/functions" + path + ".prerender-fallback.html")
            require(member.isfile() and member.size <= 5_000_000, "Missing bounded prerendered release page")
            with archive.extractfile(member) as file:
                check_page(path, file.read().decode(), anchors, receipt)
    return list(routes)


def eligibility(store, directory, action, observation):
    # The routine lane cannot attest semantic containment after a withdrawal.
    sources, revisions = store.source_authority(), store.revision_authority()
    require(not revisions and not any(entry["status"] == "revoked" for entry in sources.values()),
            "Current withdrawals require the owner-operated surface and routing check")
    receipt, receipt_hash = private_json(directory / "release.json")
    pdfs, pdf_hash = private_json(directory / "pdf-manifest.json")
    staged, _ = private_json(directory / "staging.json")
    provider = stage.profiles.verify_receipt(receipt, receipt.get("chatProfile"))
    metadata = deployment_metadata(directory, receipt)
    require(receipt["version"] == 2 and receipt["site_url"] == stage.SITE_URL
            and receipt["vercel_org_id"] == stage.TEAM and receipt["vercel_project_id"] == stage.PROJECT
            and staged["receipt_sha256"] == metadata["releaseReceipt"]
            and staged["artifact_sha256"] == metadata["releaseArtifact"]
            and staged["previous_deployment_id"] == receipt["previous_deployment_id"]
            and stage.matches(stage.DEPLOYMENT_ID, staged["deployment_id"]),
            "The exact retained deployment binding is invalid")
    deployment_id = staged["deployment_id"]
    deployment = observation["deployments"][deployment_id]
    host = deployment["url"]
    require((deployment["id"], deployment["projectId"], deployment["target"], deployment["readyState"])
            == (deployment_id, stage.PROJECT, "production", "READY")
            and deployment["meta"].get("releaseChat", "gemini") == provider
            and staged["deployment_url"] == f"https://{host}"
            and all(deployment.get("meta", {}).get(key) == value for key, value in metadata.items()),
            "The deployed artifact does not match the retained receipt")
    require(observation["auto_assign"] is False
            and observation["supabase_url"] == receipt["supabase_url"]
            and (observation["apex"] == deployment_id if action == "keep-current"
                 else observation["apex"] == receipt["previous_deployment_id"]),
            "Protected routing evidence is inconsistent with the requested eligibility check")
    release = release_in_archive(directory, receipt)
    routes = verify_packaged_routes(directory, release, receipt)
    if receipt["chat"] == "enabled":
        expiry = verify_rpc(release, receipt["supabase_url"])
        valid_until = min(datetime.fromtimestamp(expiry, tz=timezone.utc),
                          datetime.fromisoformat(staged["restricted_readback_token_expiry"]))
        chat = dict(status="ready", verified=True, release_id=release.release_id,
                    embedding_fingerprint=release.manifest.embedding_fingerprint,
                    supabase_url=receipt["supabase_url"], usable_until=valid_until.isoformat())
    else:
        chat = dict(status="disabled", verified=True)
    evidence = RollbackInventory.model_validate(dict(
        version=1, observed_at=observation["observed_at"],
        authority_sha256=authority_hash(sources, revisions),
        revision=receipt["revision"], receipt_sha256=receipt_hash, artifact_sha256=receipt["artifact_sha256"],
        html_routes=routes, surfaces_reviewed=True,
        deployment_id=deployment_id, deployment_url=staged["deployment_url"],
        deployment_receipt_sha256=metadata["releaseReceipt"], deployment_artifact_sha256=metadata["releaseArtifact"],
        vercel_org_id=stage.TEAM, vercel_project_id=stage.PROJECT, target="production",
        status="READY", action=action, assigned_aliases=deployment["aliases"],
        protected_hosts=deployment["protected_hosts"], deployment_verified=True, chat=chat,
    ))
    result = assess_rollback(store, evidence, receipt, receipt_hash, pdfs, pdf_hash,
                             directory / stage.ARCHIVE, now=datetime.now(timezone.utc))
    return result, release


def verify_public(receipt, release):
    def verify_route(item):
        path, anchors = item
        with http(stage.SITE_URL, path) as response:
            require(response.status == 200 and response.headers.get_content_type() == "text/html",
                    "A localized public page did not return HTTP 200 HTML")
            html = response.read(5_000_001).decode()
        check_page(path, html, anchors, receipt)
        if path.endswith("/cv"):
            pdf = receipt["pdfs"][path.split("/")[1]]
            with http(stage.SITE_URL, pdf["url"]) as response:
                require(response.status == 200 and response.headers.get_content_type() == "application/pdf"
                        and "immutable" in response.headers.get("Cache-Control", ""),
                        "A fingerprinted public PDF did not return its expected delivery headers")
                data = response.read(pdf["byteLength"] + 1)
            require(len(data) == pdf["byteLength"] and sha256(data).hexdigest() == pdf["artifactSha256"],
                    "A public PDF differs from the verified artifact")
            try:
                http(stage.SITE_URL, f"{path}/download/{receipt['candidate_id']}").close()
                require(False, "A private candidate download route is public")
            except HTTPError as error:
                require(error.code == 404, "Unexpected response at the private candidate download path")

    with ThreadPoolExecutor(max_workers=4) as executor:
        list(executor.map(verify_route, routes_for(release).items()))
