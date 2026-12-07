"""Verify exact corpus inputs, restricted hosted retrieval and prebuilt contents."""
import base64
import hashlib
import json
import os
import re
import sys
from collections import Counter
from datetime import datetime, timezone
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
        manifest.embedding_fingerprint == space_fingerprint(space),
        "Corpus embedding fingerprint does not match the embedding space",
    )
    sources = {item["source"]["id"]: item for item in normalize_sources(Path.cwd())}
    require(set(sources) == {doc.source.id for doc in manifest.documents}, "Approved source set changed")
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


def verify_rpc(release, expected_origin):
    origin = os.environ["SUPABASE_URL"].rstrip("/")
    key = os.environ["SUPABASE_PUBLISHABLE_KEY"]
    token = os.environ["SUPABASE_RUNTIME_TOKEN"]
    require(origin == expected_origin and re.fullmatch(r"https://[a-z0-9]+\.supabase\.co", origin),
            "Supabase origin does not match the ready handoff")
    require(key.startswith("sb_publishable_"), "Expected the publishable gateway key")
    require(re.fullmatch(r"[\w-]+\.[\w-]+\.[\w-]+", token, re.ASCII), "Invalid runtime token")
    encoded = token.split(".")[1]
    claims = json.loads(base64.urlsafe_b64decode(encoded + "=" * (-len(encoded) % 4)))
    now = datetime.now(timezone.utc).timestamp()
    require(claims["role"] == "digital_twin_runtime" and claims["iss"] == origin + "/auth/v1"
            and claims["aud"] == "authenticated" and type(claims["exp"]) is int
            and claims["exp"] > now + 900 and claims.get("nbf", 0) <= now,
            "Expected a current project-bound restricted runtime JWT")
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
    kinds = get_args(Chunk.model_fields["evidence_kind"].annotation)
    for document in release.manifest.documents:
        source_id = document.source.id
        # The public RPC caps results at 20. Read the entire source where it
        # fits, otherwise partition by its existing closed evidence filters.
        filters = {"source_id": source_id}
        partitions = [filters] if len(document.chunks) <= 20 else [
            {**filters, "evidence_kind": kind} for kind in kinds
        ]
        for selection in partitions:
            status, result = request(rpc, {**payload, "filters": selection})
            require(status == 200 and isinstance(result, list), "Restricted RPC failed")
            for row in result:
                chunk = row["metadata"]["chunk"]
                require(
                    row["release_id"] == release.release_id
                    and row["fingerprint"] == release.manifest.embedding_fingerprint
                    and all(row[name] == value for name, value in selection.items())
                    and all(row[name] == chunk[name] for name in (
                        "source_id", "source_type", "source_path", "source_locale",
                        "chunk_key", "document_revision", "section_id", "content", "evidence_kind",
                    )),
                    "Hosted retrieval returned inconsistent evidence",
                )
                rows.append(row)
    require(
        len({row["chunk_version_id"] for row in rows}) == len(rows) == release.manifest.counts.chunks
        and Counter(row["source_id"] for row in rows) ==
        {doc.source.id: len(doc.chunks) for doc in release.manifest.documents},
        "Restricted RPC could not verify the complete eligible evidence set",
    )
    transition_arguments(release, [row["metadata"]["chunk"] for row in rows])

    for field in ("corpus_release_id", "embedding_fingerprint"):
        status, result = request(rpc, {**payload, field: "0" * 64})
        require(status >= 400 and result.get("code") == "55000", "Invalid release pin was not denied")
    status, result = request(rpc, payload, authenticated=False)
    require(status in (401, 403) and result.get("code") == "42501", "Anonymous RPC denial unverified")
    status, result = request(prefix + "document_chunks?select=id&limit=1")
    require(status in (401, 403) and result.get("code") == "42501", "Runtime table denial unverified")
    return claims["exp"]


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


def verify_artifact(release, pdf_fingerprints):
    output = Path(".vercel/output")
    require(json.loads((output / "config.json").read_bytes())["version"] == 3,
            "Expected Vercel Build Output API v3")
    require(json.loads((output / "builds.json").read_bytes())["target"] == "production",
            "Expected a prebuilt production candidate")
    paths = [RELEASE_PATH, Path("content/sources.yaml")]
    paths.extend(Path(item.source.path) for item in release.manifest.documents)
    for item in release.manifest.documents:
        if item.source.source_type == "project":
            from knowledge.sources.projects import parse_project
            meta = parse_project(Path(item.source.path).read_text())["meta"]
            for image in meta["screenshots"]:
                paths.append(Path("content/projects") / meta["slug"] / image["file"])
    pdf_path = Path("content/generated/pdf-manifest.json")
    pdf = json.loads(pdf_path.read_bytes())
    require({locale: entry["inputHash"] for locale, entry in pdf["locales"].items()} == pdf_fingerprints,
            "Artifact does not contain all three current PDF inputs")
    packaged_pdfs = {f.relative_to(output / "static").as_posix()
                     for f in (output / "static").rglob("*") if f.suffix.lower() == ".pdf"}
    require(packaged_pdfs == {entry["url"].lstrip("/") for entry in pdf["locales"].values()},
            "Prebuilt output contains missing or unexpected PDF files")
    for locale, entry in pdf["locales"].items():
        paths.append(Path(f"content/generated/cv.{locale}.json"))
        require(sha(output / "static/cv" / entry["filename"]) == entry["artifactSha256"],
                "Prebuilt output PDF differs from the verified PDF")
        for item in release.manifest.documents:
            route = "cv" if item.source.source_type == "cv" else str(Path(item.source.path).relative_to("content").with_suffix(""))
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

        "next_build_id": Path(".next/BUILD_ID").read_text().strip(),
        "pdf_manifest_sha256": sha(pdf_path),
        "pdfs": pdf["locales"],
    }
