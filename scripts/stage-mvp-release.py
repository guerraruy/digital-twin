"""Coordinate one exact owner-authorized release through protected staging."""
import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import posixpath
import re
import shutil
import subprocess
import tarfile
from urllib.error import HTTPError
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, build_opener

from knowledge.admission_cli import editorial_inputs, private_json
from knowledge.corpus_preparation import capture
from knowledge.normalize import content_hash
from knowledge.release_admission import AdmissionBinding

from hosted_release import (
    NoRedirect, RELEASE_PATH, SITE_URL, VerificationError, release_inputs, require, sha,
    verify_artifact, verify_rpc,
)
import technical_publication as technical
import release_chat as profiles

PUBLICATION = Path("release/publication.json")
ARCHIVE = "prebuilt.tar.gz"
REPOSITORY = "guerraruy/digital-twin"
OWNER = "guerraruy"
PROJECT = "prj_fQqixBFkh6nmcVqE6K4hL97i9h82"
TEAM = "team_0Zk8aFuitmkRxiNUyNimIltV"
APEX = urlsplit(SITE_URL).hostname
DIGEST = r"[a-f0-9]{64}"
REVISION = r"[a-f0-9]{40}"
DEPLOYMENT_ID = r"dpl_[a-zA-Z0-9]+"
GENERATED = r"https://[a-z0-9-]+\.vercel\.app"
OUTPUT = ".vercel/output"
OUTPUT_MEMBERS = ("builds.json", "config.json", "static", "functions")
PDF_MANIFEST = Path("content/generated/pdf-manifest.json")
APPROVALS = ("editorialApproval", "releaseAuthorization")
ADMISSION_FIELDS = ("attempt_id", "authority_sha256", "target_receipt_sha256", "decision_sha256")


def matches(pattern, value):
    return isinstance(value, str) and re.fullmatch(pattern, value) is not None


def read_json(path):
    return json.loads(path.read_bytes())


def write_json(path, value):
    with path.open("x") as stream:
        json.dump(value, stream, indent=2)
        stream.write("\n")


def file_digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def node_editorial(mode, path=None):
    return json.loads(subprocess.run(
        ["node", "--experimental-strip-types", "scripts/release-editorial.ts", mode,
         *([str(path)] if path is not None else [])],
        check=True, stdout=subprocess.PIPE, timeout=30,
        env={key: value for key, value in os.environ.items() if key in {"PATH", "LANG", "LC_ALL"}},
    ).stdout)


def bind_inputs(publication, candidate_id, release):
    optional = set()
    if "chatProfile" in publication:
        profiles.validate(publication["chatProfile"])
        optional.add("chatProfile")
    require(set(publication) == {"version", "candidate", *APPROVALS, "admission", "reviewed_pdf_manifest_sha256", *optional}
            and type(publication["version"]) is int and publication["version"] == 1
            and matches(DIGEST, candidate_id) and publication["candidate"]["id"] == candidate_id,
            "The publication handoff does not match the selected candidate")
    for decision in APPROVALS:
        record = publication[decision]
        require(set(record) == {"candidateId", "sha256"} and record["candidateId"] == candidate_id
                and matches(DIGEST, record["sha256"]), "Missing or stale owner decision")
    admission = publication["admission"]
    require(set(admission) == {"binding", "supabase_url", *ADMISSION_FIELDS}
            and all(matches(DIGEST, admission[field]) for field in ADMISSION_FIELDS)
            and matches(r"https://[a-z0-9]{20}\.supabase\.co", admission["supabase_url"]),
            "Expected the exact hosted admission handoff")
    binding = AdmissionBinding.model_validate(admission["binding"])
    entries, snapshot = capture(Path.cwd())
    require((binding.candidate_id, binding.release_id, binding.embedding_fingerprint, binding.snapshot_sha256)
            == (candidate_id, release.release_id, release.manifest.embedding_fingerprint, content_hash(snapshot)),
            "Ready admission does not match the selected source and corpus")
    content = publication["candidate"]["content"]
    reviewed_pdf = publication["reviewed_pdf_manifest_sha256"]
    require((content["domain"] == "cv-editorial-candidate-v1" and matches(DIGEST, reviewed_pdf))
            or (content["domain"] in {"course-editorial-candidate-v1", "project-editorial-candidate-v1"} and reviewed_pdf is None)
            or (content["domain"] == "combined-editorial-candidate-v1" and matches(DIGEST, reviewed_pdf)
                and reviewed_pdf == content["pdfManifestSha256"]),
            "The PDF review reference does not match the candidate type")
    if content["domain"] in {"course-editorial-candidate-v1", "project-editorial-candidate-v1"}:
        folder = 'projects' if content['domain'] == 'project-editorial-candidate-v1' else 'courses'
        path = f'content/{folder}/{content["slug"]}.md'
        entry = next((entry for entry in entries if entry["path"] == path), None)
        require(
            (content["sourceSha256"] is None and (entry is None or entry["status"] == "revoked"))
            or (content["sourceSha256"] is not None and entry is not None
                and (entry["visibility"], entry["status"]) == ("public", "approved")),
            "Content publication authority does not match the reviewed change",
        )
    return admission


def bind_publication(publication, candidate_id, release, revision, chat):
    if publication["version"] == 1:
        return bind_inputs(publication, candidate_id, release), None
    approved = technical.verify(publication, candidate_id, revision, chat)
    retained = publication["editorial"]
    return bind_inputs(retained, retained["candidate"]["id"], release), approved


def export_publication(workspace, ready_path, destination=None):
    editorial = node_editorial("export", workspace)
    candidate_id = editorial["candidate"]["id"]
    root = Path.cwd()
    inputs = editorial_inputs(root, workspace, candidate_id, approved_for_release=True)
    ready, _ = private_json(ready_path)
    require(ready["status"] == "ready" and ready["decision_sha256"] == inputs.decision_sha256,
            "Only a ready admission for the exact owner decisions can be exported")
    publication = {
        "version": 1, **editorial,
        "admission": {
            **{field: ready[field] for field in (*ADMISSION_FIELDS, "supabase_url")},
            "binding": {field: ready[field] for field in AdmissionBinding.model_fields},
        },
    }
    release, _ = release_inputs()
    bind_inputs(publication, candidate_id, release)
    inputs.check_current()
    if destination is not None:
        write_json(destination, publication)
    return publication


def request(url, headers=None):
    return build_opener(NoRedirect()).open(Request(url, headers=headers or {}), timeout=30)


def json_request(url, token):
    with request(url, {"Authorization": f"Bearer {token}", "User-Agent": REPOSITORY}) as response:
        return json.load(response)


def vercel(path, **params):
    return json_request("https://api.vercel.com" + path + "?" + urlencode({"teamId": TEAM, **params}),
                        os.environ["VERCEL_TOKEN"])


def check_dispatch(revision):
    require(matches(REVISION, revision) and os.environ.get("GITHUB_SHA") == revision
            and os.environ.get("GITHUB_REF") == "refs/heads/main"
            and os.environ.get("GITHUB_EVENT_NAME") == "workflow_dispatch"
            and os.environ.get("GITHUB_REPOSITORY") == REPOSITORY
            and os.environ.get("GITHUB_ACTOR") == os.environ.get("GITHUB_TRIGGERING_ACTOR") == OWNER,
            "Expected the exact owner-dispatched main revision")
    current = subprocess.check_output(["git", "rev-parse", "HEAD"], text=True).strip()
    require(current == revision, "The selected revision differs from the checkout")
    subprocess.run(["git", "diff", "--quiet", "HEAD"], check=True)


def check_main(revision):
    ref = json_request(f"https://api.github.com/repos/{REPOSITORY}/git/ref/heads/main", os.environ["GH_TOKEN"])
    require(ref["object"]["sha"] == revision, "Main changed after dispatch. Reconcile this release before retrying")


def runtime_settings(release, space, origin, chat, provider="gemini"):
    require(chat in {"enabled", "disabled"}, "Select the expected production chat state")
    enabled = "true" if chat == "enabled" else "false"
    return {
        "SITE_URL": SITE_URL,
        "RAG_CORPUS_RELEASE_ID": release.release_id,
        "EMBEDDING_FINGERPRINT": release.manifest.embedding_fingerprint,
        "EMBEDDING_SPACE_JSON": json.dumps(space.model_dump(), separators=(",", ":"), sort_keys=True),
        "SUPABASE_URL": origin,
        "CHAT_TRUSTED_PROXY": "vercel",
        "CHAT_PROXY_VERIFIED": enabled,
        "CHAT_PRIVACY_REVIEWED": enabled,
        "CHAT_DEPLOYMENT_APPROVED": enabled,
        **profiles.settings(provider),
        **({"CHAT_PRIVACY_REVIEWED_PROVIDER": provider} if provider == "openai" else {}),
        "EMBEDDING_PROVIDER": "voyage",
        "EMBEDDING_MODEL": "voyage-context-4",
        "EMBEDDING_DIMENSIONS": "1024",
        "CHAT_LIMITER_NAMESPACE": "digital-twin-production",
        "CHAT_LIMITER_EPOCH": "v1",
    }


def select_release(args):
    check_dispatch(args.revision)
    require(matches(DEPLOYMENT_ID, args.previous_deployment), "Select the deployment currently serving the apex")
    require(os.environ.get("VERCEL_ORG_ID") == TEAM and os.environ.get("VERCEL_PROJECT_ID") == PROJECT,
            "Protected environment target differs from the approved Vercel project")
    publication = read_json(PUBLICATION)
    release, space = release_inputs()
    admission, approved_technical = bind_publication(publication, args.candidate, release, args.revision, args.chat)
    profile = profiles.selected(publication)
    provider = profiles.validate(profile, technical=bool(approved_technical)) if profile else "gemini"
    if approved_technical:
        editorial = node_editorial("technical")
        reviewed_pdf = approved_technical["pdfManifestSha256"]
        approvals = {name: publication[name] for name in technical.approvals(profile)}
    else:
        editorial = node_editorial("verify", PUBLICATION)
        reviewed_pdf = publication["reviewed_pdf_manifest_sha256"]
        approvals = {name: publication[name] for name in APPROVALS}
    pdf_transport = Path("release/pdfs/pdf-manifest.json")
    require((not approved_technical and (not reviewed_pdf or not pdf_transport.exists()))
            or (pdf_transport.is_file() and sha(pdf_transport) == reviewed_pdf),
            "The supplied CV PDF manifest differs from the verified review")
    receipt = {
        "version": 2, "revision": args.revision, "candidate_id": args.candidate,
        **approvals,
        "publication_sha256": sha(PUBLICATION),
        "source_manifest_sha256": sha(Path("content/sources.yaml")),
        "authority_sha256_at_admission": admission["authority_sha256"],
        "admission_attempt_id": admission["attempt_id"],
        "supabase_url": admission["supabase_url"], "release_id": release.release_id,
        "corpus_manifest_sha256": sha(RELEASE_PATH), "embedding_fingerprint": release.manifest.embedding_fingerprint,
        "embedding_space": space.model_dump(), "pdf_input_fingerprints": editorial["pdfFingerprints"],
        "reviewed_pdf_manifest_sha256": reviewed_pdf,
        "site_url": SITE_URL, "vercel_org_id": TEAM, "vercel_project_id": PROJECT,
        "vercel_target": "production", "previous_deployment_id": args.previous_deployment,
        "chat": args.chat,
        "pricing": profiles.pricing(provider, editorial),
        "runtime": runtime_settings(release, space, admission["supabase_url"], args.chat, provider),
        **({"chatProfile": profile} if profile else {}),
    }
    profiles.verify_receipt(receipt, profile)
    if approved_technical:
        receipt["technical_previous_revision"] = approved_technical["previousRevision"]
    return release, receipt


def project_configuration(*, allow_assignment_drift=False):
    base = f"/v9/projects/{PROJECT}"
    project = vercel(base)
    require(project["id"] == PROJECT and project["accountId"] == TEAM and not project.get("link")
            and not project.get("deployHooks")
            and not project.get("rollingRelease")
            and project["autoExposeSystemEnvs"] is True
            and (project["autoAssignCustomDomains"] is False
                 or (allow_assignment_drift and project["autoAssignCustomDomains"] is True)),
            "Vercel project, Git integration or automatic domain setting changed")
    protection = (project.get("ssoProtection") or {}).get("deploymentType")
    require(protection in {"all", "all_except_custom_domains", "prod_deployment_urls_and_all_previews"}
            and not any(project.get(key) for key in ("protectionBypass", "deploymentProtectionExceptions")),
            "Generated deployment URLs must remain protected without bypasses")
    domains = vercel(base + "/domains")["domains"]
    require({domain["name"] for domain in domains if not domain["name"].endswith(".vercel.app")} == {APEX}
            and any(domain["name"] == APEX and domain.get("verified") is True
                    and not domain.get("gitBranch") and not domain.get("redirect") for domain in domains),
            "Expected only the verified existing public apex")
    fields = ("name", "framework", "nodeVersion", "rootDirectory", "buildCommand",
              "installCommand", "outputDirectory", "commandForIgnoringBuildStep",
              "autoExposeSystemEnvs", "link", "ssoProtection", "protectionBypass",
              "deploymentProtectionExceptions", "rollingRelease", "deployHooks", "security",
              "passwordProtection", "trustedIps", "productionDeploymentsFastLane")
    stable_domains = sorted(
        ({key: domain.get(key) for key in ("name", "verified", "gitBranch", "redirect", "redirectStatusCode",
                                           "customEnvironmentId")} for domain in domains),
        key=lambda domain: domain["name"],
    )
    configuration = content_hash({"settings": {key: project.get(key) for key in fields},
                                  "domains": stable_domains})
    production = (project.get("targets") or {}).get("production") or {}
    return base, configuration, project["autoAssignCustomDomains"], production.get("id")


def check_project():
    return project_configuration()[0]


def deployment_aliases(deployment_id):
    return {entry["alias"] for entry in vercel(f"/v2/deployments/{deployment_id}/aliases")["aliases"]}


def check_previous(previous):
    alias = vercel(f"/v4/aliases/{APEX}", projectId=PROJECT)
    require((alias["alias"], alias["projectId"], alias["deploymentId"]) == (APEX, PROJECT, previous)
            and not alias.get("deletedAt") and not alias.get("redirect"),
            "The public apex no longer points to the selected deployment")
    current = vercel(f"/v13/deployments/{previous}")
    require(current["id"] == previous and current["projectId"] == PROJECT
            and current["target"] == "production" and current["readyState"] == "READY"
            and APEX in deployment_aliases(previous),
            "The existing public alias changed. Preserve routing and reconcile")
    return current


def check_runtime(base, receipt, *, providers=None, available=None):
    by_key = {}
    for item in vercel(base + "/env")["envs"]:
        if "production" in item.get("target", []):
            require(item["key"] not in by_key, "Ambiguous Production environment setting")
            by_key[item["key"]] = item
    if available is not None:
        available.extend(p for p, k in profiles.CREDENTIAL.items() if by_key.get(k, {}).get("type") == "sensitive")
    required = providers or {receipt["runtime"]["LLM_PROVIDER"]}
    require(required and set(required) <= profiles.MODELS.keys(), "Unknown runtime profile")
    for key in ("SUPABASE_PUBLISHABLE_KEY", "SUPABASE_RUNTIME_TOKEN", "VOYAGE_API_KEY",
                *(profiles.CREDENTIAL[p] for p in required), "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN",
                "CHAT_IDENTITY_SECRET"):
        require(by_key.get(key, {}).get("type") == "sensitive",
                f"Expected an inherited sensitive Production setting: {key}")
    require(not any(key in by_key for key in (
        "CHAT_PREVIOUS_IDENTITY_SECRET", "CHAT_IDENTITY_ROTATION_DRAINED", "LLM_TIMEOUT_MS",
        "LLM_MAX_INPUT_BYTES", "LLM_MAX_OUTPUT_TOKENS", "CHAT_MAX_INPUT_TOKENS",
        "CHAT_MAX_CONTEXT_TOKENS", "LLM_SERVICE_TIER", "CHAT_PRIVACY_REVIEWED_PROVIDER",
        "STATIC_CHAT_PROVIDER", *("NEXT_PUBLIC_" + key for key in profiles.CREDENTIAL.values()),
    )), "Unexpected Production limits override or identity rotation")
    for key in ("SITE_URL", "SUPABASE_URL", "CHAT_LIMITER_NAMESPACE", "CHAT_LIMITER_EPOCH"):
        item = by_key[key]
        require(item["type"] != "sensitive"
                and vercel(base + "/env/" + item["id"]).get("value") == receipt["runtime"][key],
                f"Production continuity setting changed: {key}")
    return content_hash({key: {field: item.get(field) for field in ("id", "type", "updatedAt", "target")}
                         for key, item in by_key.items()})


def preflight(release, receipt):
    check_main(receipt["revision"])
    base = check_project()
    previous = check_previous(receipt["previous_deployment_id"])
    if "technical_previous_revision" in receipt:
        require(previous["meta"]["releaseRevision"] == receipt["technical_previous_revision"],
                "The deployment differs from the approved technical baseline")
    previous_provider = profiles.verify_previous(receipt, previous.get("meta", {}))
    check_runtime(base, receipt, providers={previous_provider, receipt["runtime"]["LLM_PROVIDER"]})
    expiry = verify_rpc(release, receipt["supabase_url"])
    if receipt["chat"] == "enabled":
        require(receipt["pricing"]["validUntil"] / 1000 >
                datetime.now(timezone.utc).timestamp() + 900,
                "The approved runtime pricing table is no longer current")
    return datetime.fromtimestamp(expiry, tz=timezone.utc).isoformat()


def verify_members(archive, release):
    seen = set()
    names = {member.name for member in archive.getmembers()}
    public_sources = {document.source.path for document in release.manifest.documents}
    for index, member in enumerate(archive, 1):
        # An archive position and fixed reason identify the rejection without logging a filename.
        entry = f"Prebuilt archive member #{index}"
        parts = member.name.split("/")
        require(len(parts) >= 3 and parts[:2] == [".vercel", "output"] and parts[2] in OUTPUT_MEMBERS,
                f"{entry} is outside the expected output layout")
        require(not (set(parts) & {"", ".", "..", ".git", ".agents", ".aws", "cv-review", "course-review",
                                  "candidate-pdfs", "decision.json", "candidate.json", "indexer.pgpass",
                                  "database-ca.pem", "release"}),
                f"{entry} has a prohibited path component")
        require(not any(part.startswith(".env") or part.endswith((".key", ".pem", ".pfx", ".p12"))
                        for part in parts),
                f"{entry} has a prohibited environment or credential filename")
        require(member.name not in seen and (member.isfile() or member.isdir() or member.issym()),
                f"{entry} is duplicated or has an unsupported file type")
        source = re.search(r"/(content/(?:cv\.md|courses/[^/]+\.md))$", member.name)
        if source:
            require(source[1] in public_sources, f"{entry} contains an ineligible source")
        if member.issym():
            target = posixpath.normpath(posixpath.join(posixpath.dirname(member.name), member.linkname))
            require(target.startswith(OUTPUT + "/") and target in names,
                    f"{entry} has an unsafe symbolic link")
        seen.add(member.name)


def package(release, selected, directory):
    profiles.verify_build(selected, Path(OUTPUT))
    details = verify_artifact(release, selected["pdf_input_fingerprints"])
    directory.mkdir()
    with tarfile.open(directory / ARCHIVE, "x:gz", dereference=False) as archive:
        for name in OUTPUT_MEMBERS:
            archive.add(f"{OUTPUT}/{name}")
    with tarfile.open(directory / ARCHIVE, "r:gz") as archive:
        verify_members(archive, release)
    shutil.copyfile(PDF_MANIFEST, directory / "pdf-manifest.json")
    receipt = {**selected, **details, "artifact_sha256": file_digest(directory / ARCHIVE),
               "artifact_name": ARCHIVE}
    write_json(directory / "release.json", receipt)
    return receipt


def verified_bundle(selected, directory):
    receipt = read_json(directory / "release.json")
    require(all(receipt.get(key) == value for key, value in selected.items())
            and receipt["artifact_name"] == ARCHIVE
            and file_digest(directory / ARCHIVE) == receipt["artifact_sha256"]
            and sha(directory / "pdf-manifest.json") == receipt["pdf_manifest_sha256"]
            and read_json(directory / "pdf-manifest.json")["locales"] == receipt["pdfs"],
            "The archived prebuilt receipt, PDF manifest or archive differs from the selected release")
    return receipt


def check_staged(url, metadata, previous):
    require(matches(GENERATED, url), "Unexpected generated deployment URL")
    hostname = urlsplit(url).hostname
    deployment = vercel(f"/v13/deployments/{hostname}")
    require(matches(DEPLOYMENT_ID, deployment["id"]) and deployment["id"] != previous
            and deployment["projectId"] == PROJECT and deployment["url"] == hostname
            and deployment["readyState"] == "READY" and deployment["target"] == "production"
            and all(deployment.get("meta", {}).get(key) == value for key, value in metadata.items()),
            "The staged Vercel deployment does not match the exact prebuilt artifact")
    require(not deployment_aliases(deployment["id"]) and deployment.get("alias") == [],
            "The staged deployment has assigned aliases")
    try:
        with request(url + "/en-US"):
            raise VerificationError("Anonymous request reached the deployment")
    except HTTPError as error:
        location = urlsplit(error.headers.get("Location", ""))
        require(error.code in {401, 403}
                or (error.code in {302, 307} and location.scheme == "https"
                    and location.netloc == "vercel.com"),
                f"Unexpected anonymous HTTP status {error.code}")
    check_previous(previous)
    return deployment["id"]


def stage(release, selected, directory, workspace, cli):
    receipt = verified_bundle(selected, directory)
    require(not (directory / "staging.json").exists(), "The release already has a staging record")
    with tarfile.open(directory / ARCHIVE, "r:gz") as archive:
        verify_members(archive, release)
        workspace.mkdir()
        archive.extractall(workspace, filter="data")
    write_json(workspace / ".vercel/project.json", {"projectId": PROJECT, "orgId": TEAM})
    metadata = {
        **profiles.metadata(receipt),
        "releaseRevision": receipt["revision"],
        "releaseReceipt": sha(directory / "release.json"),
        "releaseArtifact": receipt["artifact_sha256"],
    }
    expiry = preflight(release, receipt)
    command = [str(cli), "deploy", "--prebuilt", "--prod", "--skip-domain", "--yes"]
    for flag, values in (("--meta", metadata), ("--env", receipt["runtime"])):
        for key, value in values.items():
            command.extend((flag, f"{key}={value}"))
    upload_env = {key: value for key, value in os.environ.items()
                  if key not in {"GH_TOKEN", "SUPABASE_RUNTIME_TOKEN", "SUPABASE_PUBLISHABLE_KEY", *profiles.CREDENTIAL.values()}}
    url = subprocess.check_output(command, cwd=workspace, env=upload_env, text=True).strip()
    (workspace / "deployment-url.txt").write_text(url + "\n")
    check_project()
    deployment_id = check_staged(url, metadata, receipt["previous_deployment_id"])
    write_json(directory / "staging.json", {
        "deployment_id": deployment_id, "deployment_url": url,
        "receipt_sha256": metadata["releaseReceipt"], "artifact_sha256": receipt["artifact_sha256"],
        "previous_deployment_id": receipt["previous_deployment_id"],
        "restricted_readback_token_expiry": expiry,
    })
    print(f"Verified READY protected unaliased deployment {deployment_id}. The previous apex is unchanged.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_subparsers(dest="mode", required=True)
    export = modes.add_parser("export")
    for item in ("workspace", "ready", "destination"):
        export.add_argument(item, type=Path)
    for mode in ("inputs", "hosted", "package", "stage"):
        command = modes.add_parser(mode)
        command.add_argument("--revision", required=True)
        command.add_argument("--candidate", required=True)
        command.add_argument("--previous-deployment", required=True)
        command.add_argument("--chat", required=True)
        if mode in {"package", "stage"}:
            command.add_argument("directory", type=Path)
        if mode == "stage":
            command.add_argument("--workspace", type=Path, required=True)
            command.add_argument("--cli", type=Path, required=True)
    args = parser.parse_args()
    if args.mode == "export":
        export_publication(args.workspace, args.ready, args.destination)
        return
    release, receipt = select_release(args)
    if args.mode == "hosted":
        preflight(release, receipt)
        # Only allowlisted public literals cross into the later build step.
        with Path(os.environ["GITHUB_ENV"]).open("a") as out:
            for name, value in profiles.settings(receipt["runtime"]["LLM_PROVIDER"]).items():
                print(f"{name}={value}", file=out)
    elif args.mode == "package":
        package(release, receipt, args.directory)
    elif args.mode == "stage":
        stage(release, receipt, args.directory, args.workspace, args.cli)


if __name__ == "__main__":
    try:
        main()
    except VerificationError as error:
        raise SystemExit(f"Release verification failed. {error}.") from None
    except HTTPError as error:
        raise SystemExit(f"Release verification failed with HTTP {error.code}.") from None
    except Exception:
        raise SystemExit("Release verification failed. Check the selected source, handoff and deployment evidence.") from None
