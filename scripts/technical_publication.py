"""Bind a technical revision to the already approved corpus and PDF set."""

import json
from pathlib import Path
import re
import subprocess

import release_chat as profiles

from knowledge.normalize import content_hash

from hosted_release import RELEASE_PATH, require, sha

HANDOFF = "release/publication.json"
PDFS = "release/pdfs/pdf-manifest.json"
APPROVALS = ("technicalApproval", "releaseAuthorization")
PROTECTED = ("content", "public/cv", "release", "contracts", "supabase",
             "services/knowledge/src", "services/knowledge/.python-version",
             "services/knowledge/pyproject.toml", "services/knowledge/uv.lock")


def git(root, *args):
    return subprocess.run(["git", *args], cwd=root, check=True, stdout=subprocess.PIPE).stdout


def unchanged(root, old, new, *paths):
    return subprocess.run(["git", "diff", "--quiet", old, new, "--", *paths], cwd=root).returncode == 0


def approvals(profile):
    if profile and profile["provider"] != profile["previousProvider"]:
        return (*APPROVALS, "privacyReview")
    return APPROVALS


def make_candidate(root, revision, previous_revision, chat, profile=None):
    if profile is not None:
        profiles.validate(profile, technical=True)
    transition = profile is not None and profile["provider"] != profile["previousProvider"]
    require(all(re.fullmatch(r"[a-f0-9]{40}", value) for value in (revision, previous_revision))
            and (revision != previous_revision or transition) and chat in {"enabled", "disabled"},
            "Expected a changed technical revision or explicit provider transition")
    require(git(root, "merge-base", previous_revision, revision).decode().strip() == previous_revision
            and unchanged(root, previous_revision, revision, *PROTECTED),
            "Technical publication requires the deployed editorial, corpus and artifact inputs unchanged")
    content = {
        "domain": "technical-publication-v1", "revision": revision, "previousRevision": previous_revision,
        "chat": chat, "corpusManifestSha256": sha(root / RELEASE_PATH), "pdfManifestSha256": sha(root / PDFS),
    }
    if profile is not None:
        content["chatProfile"] = profile
    return {"id": content_hash(content), "content": content}


def editorial_for(root, revision):
    prior = json.loads(git(root, "show", f"{revision}:{HANDOFF}"))
    return prior["editorial"] if prior["version"] == 2 else prior


def verify(publication, candidate_id, revision, chat):
    profile = profiles.selected(publication)
    names = approvals(profile)
    require(set(publication) == {"version", "candidate", "editorial", *names}
            and publication["version"] == 2, "Invalid technical publication handoff")
    root = Path.cwd()
    candidate = publication["candidate"]
    approved = candidate["content"]
    base = approved["revision"]
    require(candidate == make_candidate(root, base, approved["previousRevision"], chat, profile)
            and candidate["id"] == candidate_id and base != revision
            and git(root, "merge-base", base, revision).decode().strip() == base
            and unchanged(root, base, revision, ".", f":(exclude){HANDOFF}"),
            "The staged tree differs from the exact reviewed technical revision")
    require(publication["editorial"] == editorial_for(root, base),
            "The retained editorial approval differs from the deployed baseline")
    for name in names:
        record = publication[name]
        require(set(record) == {"candidateId", "sha256"} and record["candidateId"] == candidate_id
                and re.fullmatch(r"[a-f0-9]{64}", record["sha256"]),
                "Missing or stale technical publication approval")
    if "privacyReview" in names:
        require(all(publication["privacyReview"]["sha256"] != publication[k]["sha256"] for k in APPROVALS),
                "A separate privacy review is required for a provider transition")
    return approved
