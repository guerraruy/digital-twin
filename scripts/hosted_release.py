"""Verify the accepted MVP corpus against source and the hosted runtime RPC."""
import argparse
import base64
import hashlib
import json
import os
import re
import sys
from pathlib import Path
from typing import get_args
from urllib.error import HTTPError
from urllib.request import HTTPRedirectHandler, Request, build_opener

from knowledge.chunk_models import Chunk
from knowledge.embedding_models import EmbeddingSpace
from knowledge.embeddings import space_fingerprint
from knowledge.manifest import normalize_sources
from knowledge.publication_contract import transition_arguments
from knowledge.releases import ReleaseManifest

RELEASE_PATH = Path("content/generated/corpus-release.json")
RELEASE_ID = "7a69d265101e042cc9ae72a3911091972bb41d7d5dac64b3b8a74c241c66b81c"
FINGERPRINT = "107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c"
SITE_URL = "https://ruyguerra.dev"


class VerificationError(ValueError):
    """Fixed operator diagnostics that omit response bodies and credentials."""


def require(condition, message):
    if not condition:
        raise VerificationError(message)


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def release_inputs():
    release = ReleaseManifest.model_validate_json(RELEASE_PATH.read_bytes())
    manifest = release.manifest
    space = EmbeddingSpace(
        tokenizer_fingerprint=manifest.tokenizer_fingerprint,
        preprocessing_fingerprint=manifest.preprocessing_fingerprint,
    )
    require(
        release.release_id == RELEASE_ID
        and manifest.embedding_fingerprint == space_fingerprint(space) == FINGERPRINT,
        "Expected the accepted D97 release and embedding fingerprint",
    )
    sources = {item["source"]["id"]: item for item in normalize_sources(Path.cwd())}
    require(len(sources) == manifest.counts.sources, "Approved source set changed")
    for item in manifest.documents:
        source = sources[item.source.id]
        require(
            source["source"] == item.source.model_dump()
            and source["contentHash"] == item.revision.document_content_hash
            and source["provenance"]["rawSourceHash"] == item.revision.raw_source_hash
            and source["sourceLocale"] == item.revision.source_locale,
            "Approved source no longer matches the release",
        )
    return release, space


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def verify_rpc(release):
    origin = os.environ["SUPABASE_URL"].rstrip("/")
    key = os.environ["SUPABASE_PUBLISHABLE_KEY"]
    token = os.environ["SUPABASE_RUNTIME_TOKEN"]
    require(re.fullmatch(r"https://[a-z0-9]+\.supabase\.co", origin), "Invalid Supabase origin")
    require(key.startswith("sb_publishable_"), "Expected the publishable gateway key")
    require(re.fullmatch(r"[\w-]+\.[\w-]+\.[\w-]+", token, re.ASCII), "Invalid runtime token")
    claims = token.split(".")[1]
    require(
        json.loads(base64.urlsafe_b64decode(claims + "=" * (-len(claims) % 4)))["role"]
        == "digital_twin_runtime",
        "Expected the restricted retrieval role",
    )
    opener = build_opener(NoRedirect())
    prefix = "/rest/v1/"
    rpc = prefix + "rpc/retrieve_chunks"
    payload = {
        "query_embedding": "[" + ",".join(["0"] * 1024) + "]",
        "corpus_release_id": release.release_id,
        "embedding_fingerprint": release.manifest.embedding_fingerprint,
        "match_count": 20,
        "filters": {},
    }

    def request(path, body=None, *, authenticated=True):
        headers = {"apikey": key, "Accept-Profile": "public"}
        if authenticated:
            headers["Authorization"] = f"Bearer {token}"
        data = None
        if body is not None:
            data = json.dumps(body).encode()
            headers.update({"Content-Type": "application/json", "Content-Profile": "public"})
        try:
            response = opener.open(Request(origin + path, data=data, headers=headers), timeout=12)
        except HTTPError as error:
            response = error
        with response:
            raw = response.read(2_000_001)
            require(len(raw) <= 2_000_000, "Hosted response was too large")
            return response.status, json.loads(raw)

    rows = []
    for kind in get_args(Chunk.model_fields["evidence_kind"].annotation):
        status, result = request(rpc, {**payload, "filters": {"evidence_kind": kind}})
        require(status == 200 and isinstance(result, list), "Restricted RPC failed")
        for row in result:
            chunk = row["metadata"]["chunk"]
            require(
                row["release_id"] == RELEASE_ID
                and row["fingerprint"] == FINGERPRINT
                and row["evidence_kind"] == kind
                and all(row[name] == chunk[name] for name in (
                    "source_id", "source_type", "source_path", "source_locale",
                    "chunk_key", "document_revision", "section_id", "content", "evidence_kind",
                )),
                "Hosted retrieval returned inconsistent evidence",
            )
            rows.append(row)
    require(
        len({row["chunk_version_id"] for row in rows}) == release.manifest.counts.chunks,
        "Expected the full accepted evidence set",
    )
    transition_arguments(release, [row["metadata"]["chunk"] for row in rows])

    for field in ("corpus_release_id", "embedding_fingerprint"):
        status, result = request(rpc, {**payload, field: "0" * 64})
        require(status >= 400 and result.get("code") == "55000", "Invalid release pin was not denied")
    status, result = request(rpc, payload, authenticated=False)
    require(status in (401, 403) and result.get("code") == "42501", "Anonymous RPC denial unverified")
    status, result = request(prefix + "document_chunks?select=id&limit=1")
    require(status in (401, 403) and result.get("code") == "42501", "Runtime table denial unverified")
    return origin


def report_chat_package(functions, paths, candidates):
    """Report only allowlisted paths and counts when the package gate fails."""
    trace = Path(".next/server/app/api/chat/route.js.nft.json")
    try:
        traced = {
            (trace.parent / name).resolve()
            for name in json.loads(trace.read_bytes())["files"]
        }
    except (OSError, ValueError, KeyError, TypeError):
        traced = None

    mapped = set()
    configs = list(functions.rglob(".vc-config.json"))
    unreadable = 0
    for config in configs:
        try:
            file_map = json.loads(config.read_bytes()).get("filePathMap") or {}
            mapped.update(file_map.keys())
        except (OSError, ValueError, AttributeError):
            unreadable += 1

    chat = functions / "api/chat.func"
    if chat.is_dir():
        candidates = {*candidates, chat}
    candidates = {root.resolve() for root in candidates}
    print(
        f"Chat package diagnostics: function configs={len(configs)}, unreadable={unreadable}, "
        f"chat alias present={chat.is_dir()}, candidate roots={len(candidates)}, "
        f"Next route trace readable={traced is not None}",
        file=sys.stderr,
    )
    for path in paths:
        name = path.as_posix()
        copies = [root / path for root in candidates if (root / path).is_file()]
        matching = sum(
            sha(copy) == sha(path)
            for copy in copies
            if copy.resolve().is_relative_to(functions.resolve())
        )
        print(
            f"  {name}: traced={traced is not None and path.resolve() in traced}, "
            f"workspace mapped={any(key == name or key.endswith('/' + name) for key in mapped)}, "
            f"packaged copies={len(copies)}, exact copies={matching}",
            file=sys.stderr,
        )


def verify_artifact(release, space, receipt_path, revision):
    receipt = json.loads(receipt_path.read_bytes())
    require(
        receipt["revision"] == revision
        and receipt["release_id"] == release.release_id
        and receipt["embedding_fingerprint"] == space_fingerprint(space)
        and receipt["corpus_manifest_sha256"] == sha(RELEASE_PATH),
        "Hosted verification does not match this build",
    )
    output = Path(".vercel/output")
    project = json.loads((output.parent / "project.json").read_bytes())
    require(json.loads((output / "config.json").read_bytes())["version"] == 3,
            "Expected Vercel Build Output API v3")
    require(json.loads((output / "builds.json").read_bytes())["target"] == "production",
            "Expected a prebuilt production candidate")
    paths = [RELEASE_PATH, Path("content/sources.yaml")]
    paths.extend(Path(item.source.path) for item in release.manifest.documents)
    pdf_path = Path("content/generated/pdf-manifest.json")
    pdf = json.loads(pdf_path.read_bytes())
    for locale, entry in pdf["locales"].items():
        paths.append(Path(f"content/generated/cv.{locale}.json"))
        require(sha(output / "static/cv" / entry["filename"]) == entry["artifactSha256"],
                "Prebuilt output PDF differs from the verified PDF")
        for item in release.manifest.documents:
            route = "cv" if item.source.source_type == "cv" else f"courses/{Path(item.source.path).stem}"
            html = (Path(".next/server/app") / locale / f"{route}.html").read_text()
            require(all(f'id="{chunk.citation.anchor}"' in html for chunk in item.chunks),
                    "A localized release citation anchor is missing")
    functions = output / "functions"
    candidates = set()
    for packaged in functions.rglob(RELEASE_PATH.name):
        root = packaged.parents[2]
        candidates.add(root)
        if all(
            (root / path).is_file()
            and (root / path).resolve().is_relative_to(functions.resolve())
            and sha(root / path) == sha(path)
            for path in paths
        ):
            break
    else:
        report_chat_package(functions, paths, candidates)
        raise VerificationError("Prebuilt chat function is missing verified corpus inputs")
    return {
        **receipt,
        "site_url": SITE_URL,
        "vercel_org_id": project["orgId"],
        "vercel_project_id": project["projectId"],
        "embedding_space": space.model_dump(),
        "next_build_id": Path(".next/BUILD_ID").read_text().strip(),
        "pdf_manifest_sha256": sha(pdf_path),
        "pdfs": pdf["locales"],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=("inputs", "hosted", "artifact"))
    parser.add_argument("--revision")
    parser.add_argument("--receipt", type=Path)
    args = parser.parse_args()
    release, space = release_inputs()
    if args.mode == "inputs":
        print(json.dumps(space.model_dump(), separators=(",", ":")))
        return
    require(args.revision and re.fullmatch(r"[a-f0-9]{40}", args.revision) and args.receipt,
            "Expected a source revision and receipt path")
    if args.mode == "hosted":
        origin = verify_rpc(release)
        with args.receipt.open("x") as file:
            json.dump({
                "revision": args.revision, "supabase_url": origin,
                "release_id": release.release_id, "embedding_fingerprint": FINGERPRINT,
                "corpus_manifest_sha256": sha(RELEASE_PATH),
            }, file, indent=2)
        print("Hosted ready release, all evidence descriptors, and restricted grants verified")
    else:
        print(json.dumps(verify_artifact(release, space, args.receipt, args.revision), indent=2))


if __name__ == "__main__":
    try:
        main()
    except VerificationError as error:
        raise SystemExit(f"Release verification failed. {error}.") from None
    except Exception:
        raise SystemExit("Release verification failed. Check source, hosted read-back, and artifact inputs.") from None
