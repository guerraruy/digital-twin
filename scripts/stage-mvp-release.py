"""Consume pinned MVP artifacts for protected staging."""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tarfile
from urllib.error import HTTPError
from urllib.parse import urlencode, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from zipfile import ZipFile

REPOSITORY = "guerraruy/digital-twin"
RUN = 46921519949
ARTIFACT = 15628381062
REVISION = "c6901f4dceba55037916abe76109c4a2fcd97cbf"
PROJECT = "prj_fQqixBFkh6nmcVqE6K4hL97i9h82"
TEAM = "team_0Zk8aFuitmkRxiNUyNimIltV"
SITE = "https://ruyguerra.dev"
ACCEPTED_PREVIEW = "dpl_FXsy4o7JudviDZpCSv5t59RdEpRh"
CORRECTED_PREVIEW = "dpl_BwmDnZbSo9Zn4H2WZq3KZW1x7Tey"
DIGESTS = {
    "artifact.zip": "a86610b08677bbd15fc4a197c9b19a08749995c8a95c905ba0e18518884f9cd7",
    "mvp-prebuilt.tar.gz": "52c0ececf008bd2c86b669addccbf786d806b9d78ebbcddbe7aba0148e16bab3",
    "release.json": "a6e7817c5984292e1d5a718d7b57aede088fddd0909cf52ca06e7964c31e9935",
}
SMOKE_ARTIFACT = (
    46944781408, 15640369923, "08b0a5c2e11680fcbd5233fc7c0dd32411a5f25f",
    {
        "artifact.zip": "322ff09cb2d269928ff7d8341503fd375f63edfd30c9dfb73d186e6995acad31",
        "mvp-prebuilt.tar.gz": "9ad519bdb7f82af6fd019b9b41c09b830957859939ffa66873b2652b67805c7c",
        "release.json": "9204f64bf08153edcf9c2f1aa04bb5a21ae161e2fdc8eb5dfb9834493369f761",
    },
)


class VerificationError(Exception):
    """Fixed diagnostics that omit secrets and service response bodies."""


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def require(condition, message):
    if not condition:
        raise VerificationError(message)


def open_request(url, headers=None, payload=None):
    data = None if payload is None else json.dumps(payload).encode()
    return build_opener(NoRedirect()).open(Request(url, data=data, headers=headers or {}), timeout=30)


def json_request(url, headers, payload=None):
    with open_request(url, headers, payload) as response:
        return json.load(response)


def github(path):
    return open_request(f"https://api.github.com/repos/{REPOSITORY}{path}", {
        "Authorization": "Bearer " + os.environ["GH_TOKEN"],
        "Accept": "application/vnd.github+json",
        "User-Agent": "digital-twin-protected-staging",
    })


def verify_digest(path, recorded):
    digest = hashlib.sha256()
    with path.open("rb") as file:
        for chunk in iter(lambda: file.read(1024 * 1024), b""):
            digest.update(chunk)
    require(digest.hexdigest() == recorded, f"Digest mismatch for {path.name}")


def download_accepted(directory, artifact_ref=(RUN, ARTIFACT, REVISION, DIGESTS)):
    run_id, artifact_id, revision, digests = artifact_ref
    require(os.environ["GITHUB_REPOSITORY"] == REPOSITORY, "Unexpected GitHub repository")
    with github(f"/actions/runs/{run_id}") as response:
        run = json.load(response)
    require((run["conclusion"], run["run_attempt"], run["head_sha"], run["head_branch"])
            == ("success", 1, revision, "main"), "Accepted run metadata changed")
    with github(f"/actions/artifacts/{artifact_id}") as response:
        artifact = json.load(response)
    require(not artifact["expired"] and artifact["workflow_run"]["id"] == run_id
            and artifact["digest"] == "sha256:" + digests["artifact.zip"],
            "Accepted artifact metadata changed")
    try:
        with github(f"/actions/artifacts/{artifact_id}/zip"):
            raise VerificationError("Expected a signed archive redirect")
    except HTTPError as error:
        require(error.code == 302, "GitHub did not issue the archive redirect")
        target = urlsplit(error.headers["Location"])
    require(target.scheme == "https" and target.hostname and not target.username,
            "Unexpected archive redirect destination")
    directory.mkdir()
    with open_request(target.geturl()) as response, (directory / "artifact.zip").open("xb") as file:
        shutil.copyfileobj(response, file)
    verify_digest(directory / "artifact.zip", digests["artifact.zip"])

    with ZipFile(directory / "artifact.zip") as bundle:
        require(sorted(bundle.namelist()) == ["SHA256SUMS", "mvp-prebuilt.tar.gz", "release.json"],
                "Unexpected archive members")
        sums = bundle.read("SHA256SUMS").decode().splitlines()
        for name in ("mvp-prebuilt.tar.gz", "release.json"):
            require(f"{digests[name]}  {name}" in sums, "Internal checksum does not match approval")
            with bundle.open(name) as source, (directory / name).open("xb") as file:
                shutil.copyfileobj(source, file)
            verify_digest(directory / name, digests[name])

    receipt = json.loads((directory / "release.json").read_bytes())
    require((receipt["revision"], receipt["vercel_project_id"], receipt["vercel_org_id"],
             receipt["site_url"]) == (revision, PROJECT, TEAM, SITE), "Receipt identity mismatch")
    return receipt


def reuse_pdfs(directory):
    receipt = download_accepted(directory)
    manifest = {
        "schemaVersion": 1,
        "canonicalJsonVersion": 1,
        "hashAlgorithm": "sha256",
        "filenameHashLength": 16,
        "locales": receipt["pdfs"],
    }
    manifest_path = Path("content/generated/pdf-manifest.json")
    payload = (json.dumps(manifest, ensure_ascii=False, indent=2) + "\n").encode()
    require(hashlib.sha256(payload).hexdigest() == receipt["pdf_manifest_sha256"],
            "Reused PDF manifest digest does not match approval")
    require(set(receipt["pdfs"]) == {"en-US", "it-IT", "pt-BR"}, "Missing approved locale PDF")
    with tarfile.open(directory / "mvp-prebuilt.tar.gz", "r:gz") as archive:
        for locale, pdf in receipt["pdfs"].items():
            path = Path("public/cv") / pdf["filename"]
            require(pdf["filename"] == path.name
                    and re.fullmatch(rf"ruy-guerra-cv-{locale}-[a-f0-9]{{16}}\.pdf", path.name)
                    and pdf["url"] == "/cv/" + path.name, "Unexpected PDF asset path")
            member = archive.getmember(".vercel/output/static" + pdf["url"])
            require(member.isfile() and member.size == pdf["byteLength"], "Unexpected PDF asset size")
            with archive.extractfile(member) as source:
                data = source.read()
            require(hashlib.sha256(data).hexdigest() == pdf["artifactSha256"],
                    "Reused PDF digest does not match approval")
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
    manifest_path.write_bytes(payload)
    print("Reused the three verified M1-18 PDF assets and their matching manifest")


def prepare(directory, artifact_ref=(RUN, ARTIFACT, REVISION, DIGESTS)):
    receipt = download_accepted(directory, artifact_ref)
    run_id, artifact_id, revision, _ = artifact_ref
    subprocess.run(["git", "diff", "--quiet", revision, "HEAD", "--", ".",
                    ":!.github/workflows/validate.yml", ":!scripts/stage-mvp-release.py",
                    ":!scripts/check-mvp-ledger.mjs",
                    ":!IMPLEMENTATION_PLAN.md", ":!docs"], check=True)
    corpus = Path("content/generated/corpus-release.json")
    verify_digest(corpus, receipt["corpus_manifest_sha256"])
    subprocess.run(["tar", "-xzf", str(directory / "mvp-prebuilt.tar.gz"), "-C", str(directory)], check=True)
    builds = json.loads((directory / ".vercel/output/builds.json").read_bytes())
    require(builds["target"] == "production", "Expected a prebuilt Production target")
    (directory / ".vercel/project.json").write_text(json.dumps({"projectId": PROJECT, "orgId": TEAM}))
    print(f"Verified run {run_id}, artifact {artifact_id}, source {revision}, and the Production build receipt")


def vercel(path, **params):
    token = os.environ.get("VERCEL_TOKEN")
    require(token, "Vercel project credential is missing")
    try:
        return json_request("https://api.vercel.com" + path + "?" + urlencode({"teamId": TEAM, **params}),
                            {"Authorization": "Bearer " + token})
    except HTTPError as error:
        if error.code == 401:
            message = "Vercel did not accept the project credential (HTTP 401)"
        elif error.code in {403, 404}:
            message = f"Vercel project-scoped endpoint unavailable or denied (HTTP {error.code}): {path}"
        else:
            message = f"Vercel project-scoped request failed (HTTP {error.code}): {path}"
        raise VerificationError(message) from None


def preflight(directory, *, corrected=False, owner_smoke=False):
    receipt = json.loads((directory / "release.json").read_bytes())
    base = f"/v9/projects/{PROJECT}"
    project = vercel(base)
    require(project["id"] == PROJECT and project["accountId"] == TEAM,
            "Vercel project credential resolved an unexpected project")
    print("Vercel accepted the credential for the intended team and project", flush=True)
    require(not project.get("link")
            and project["autoExposeSystemEnvs"] is True and project["autoAssignCustomDomains"] is False,
            "Project or domain safety settings changed")
    protection = (project.get("ssoProtection") or {}).get("deploymentType")
    require(protection in {"all", "all_except_custom_domains", "prod_deployment_urls_and_all_previews"},
            "Vercel Authentication must protect generated Production deployment URLs")
    require(not any(project.get(key) for key in ("protectionBypass", "deploymentProtectionExceptions")),
            "An unexpected deployment protection bypass or exception exists")
    domains = vercel(base + "/domains")["domains"]
    require(all(item["name"].endswith(".vercel.app") for item in domains),
            "An unexpected custom domain is attached")
    deployments = vercel("/v6/deployments", projectId=PROJECT, limit=3)["deployments"]
    if owner_smoke:
        require(len(deployments) == 2
                and {item["uid"] for item in deployments if item["state"] == "READY"
                     and item["target"] == "production"} == {ACCEPTED_PREVIEW, CORRECTED_PREVIEW}
                and receipt["revision"] == SMOKE_ARTIFACT[2],
                "Expected only the two accepted previews and the corrected release receipt")
    elif corrected:
        require(len(deployments) == 1 and deployments[0]["uid"] == ACCEPTED_PREVIEW
                and receipt["revision"] == os.environ["GITHUB_SHA"],
                "Expected only the accepted preview and a receipt for the corrected revision")
    else:
        require(not deployments, "A deployment already exists; reconcile the one-time authorization")
    settings = {
        "CHAT_PROXY_VERIFIED": "false", "CHAT_PRIVACY_REVIEWED": "false",
        "CHAT_DEPLOYMENT_APPROVED": "false", "SITE_URL": SITE,
        "RAG_CORPUS_RELEASE_ID": receipt["release_id"],
        "EMBEDDING_FINGERPRINT": receipt["embedding_fingerprint"],
        "SUPABASE_URL": receipt["supabase_url"],
        "CHAT_LIMITER_NAMESPACE": "digital-twin-production", "CHAT_LIMITER_EPOCH": "v1",
    }
    env = [item for item in vercel(base + "/env")["envs"] if "production" in item.get("target", [])]
    for key, value in settings.items():
        matches = [item for item in env if item["key"] == key]
        require(len(matches) == 1 and vercel(base + "/env/" + matches[0]["id"]).get("value") == value,
                f"Production config verification failed for {key}")

    if owner_smoke:
        require(not project.get("alias"), "Expected no project aliases before the private smoke")
        for deployment in deployments:
            require(not vercel(f"/v2/deployments/{deployment['uid']}/aliases")["aliases"],
                    "Expected the accepted previews to remain unaliased")
        expected = {
            "LLM_PROVIDER": "gemini", "LLM_CHAT_MODEL": "gemini-3.5-flash-lite",
            "EMBEDDING_PROVIDER": "voyage", "EMBEDDING_MODEL": "voyage-context-4",
            "EMBEDDING_DIMENSIONS": "1024", "EMBEDDING_SPACE_JSON": receipt["embedding_space"],
        }
        by_key = {item["key"]: item for item in env}
        for key, expected_value in expected.items():
            value = vercel(base + "/env/" + by_key[key]["id"])["value"]
            require((json.loads(value) if key == "EMBEDDING_SPACE_JSON" else value) == expected_value,
                    f"Production provider config verification failed for {key}")
        for key in ("SUPABASE_PUBLISHABLE_KEY", "SUPABASE_RUNTIME_TOKEN", "VOYAGE_API_KEY",
                    "GEMINI_API_KEY", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN",
                    "CHAT_IDENTITY_SECRET"):
            require(by_key.get(key, {}).get("type") == "sensitive",
                    f"Production sensitive setting is absent or has changed type: {key}")
        require(not any(key in by_key for key in (
            "CHAT_TRUSTED_PROXY", "CHAT_PREVIOUS_IDENTITY_SECRET",
            "CHAT_IDENTITY_ROTATION_DRAINED", "LLM_TIMEOUT_MS", "LLM_MAX_INPUT_BYTES",
            "LLM_MAX_OUTPUT_TOKENS", "CHAT_MAX_INPUT_TOKENS", "CHAT_MAX_CONTEXT_TOKENS",
        )), "Unexpected Production override or identity rotation")
        print("Verified project protection, aliases, runtime settings and retained corpus identity")
        return

    require(os.environ["SUPABASE_URL"] == receipt["supabase_url"], "Supabase receipt origin mismatch")
    headers = {
        "apikey": os.environ["SUPABASE_PUBLISHABLE_KEY"],
        "Authorization": "Bearer " + os.environ["SUPABASE_RUNTIME_TOKEN"],
        "Content-Type": "application/json",
    }
    corpus = json.loads(Path("content/generated/corpus-release.json").read_bytes())
    for item in corpus["manifest"]["documents"]:
        source = item["source"]["id"]
        rows = json_request(receipt["supabase_url"] + "/rest/v1/rpc/retrieve_chunks", headers, {
            "query_embedding": "[" + ",".join(["0"] * 1024) + "]",
            "corpus_release_id": receipt["release_id"],
            "embedding_fingerprint": receipt["embedding_fingerprint"],
            "match_count": 1,
            "filters": {"source_id": source},
        })
        require(len(rows) == 1 and rows[0]["source_id"] == source
                and rows[0]["release_id"] == receipt["release_id"]
                and rows[0]["fingerprint"] == receipt["embedding_fingerprint"],
                "A current approved source was not found in the ready release")
    print("Vercel protection, domain safety, disabled chat gates and current corpus verified")


def check_deployment(directory):
    url = (directory / "deployment-url.txt").read_text().strip()
    require(re.fullmatch(r"https://[a-z0-9-]+\.vercel\.app", url), "Unexpected deployment URL")
    hostname = urlsplit(url).hostname
    deployment = vercel(f"/v13/deployments/{hostname}")
    require(deployment["projectId"] == PROJECT and deployment["url"] == hostname
            and deployment["readyState"] == "READY" and deployment["target"] == "production",
            "Unexpected staged deployment metadata")
    aliases = vercel(f"/v2/deployments/{deployment['id']}/aliases")["aliases"]
    require(not aliases and deployment.get("alias") == [],
            "The staged deployment has assigned aliases")
    try:
        with open_request(url + "/en-US"):
            raise VerificationError("Anonymous request reached the deployment")
    except HTTPError as error:
        location = urlsplit(error.headers.get("Location", ""))
        require(error.code in {401, 403}
                or (error.code in {302, 307} and location.hostname == "vercel.com"),
                f"Unexpected anonymous HTTP status {error.code}")
        status = error.code
    with Path(os.environ["GITHUB_STEP_SUMMARY"]).open("a") as summary:
        print(f"Protected staging deployment: [{deployment['id']}]({url})", file=summary)
        print(f"READY · Production aliases absent · anonymous HTTP {status}", file=summary)
    print(f"READY: {deployment['id']} {url}; no Production aliases; anonymous HTTP {status}")


if __name__ == "__main__":
    try:
        modes = {
            "prepare": prepare, "reuse-pdfs": reuse_pdfs, "preflight": preflight,
            "preflight-corrected": lambda directory: preflight(directory, corrected=True),
            "prepare-owner-smoke": lambda directory: prepare(directory, SMOKE_ARTIFACT),
            "preflight-owner-smoke": lambda directory: preflight(directory, owner_smoke=True),
            "check": check_deployment,
        }
        modes[sys.argv[1]](Path(sys.argv[2]))
    except VerificationError as error:
        raise SystemExit(str(error)) from None
    except HTTPError as error:
        raise SystemExit(f"Release staging request failed with HTTP {error.code}") from None
    except (OSError, ValueError, KeyError, TypeError, subprocess.CalledProcessError) as error:
        raise SystemExit(f"Release staging check failed ({type(error).__name__})") from None
