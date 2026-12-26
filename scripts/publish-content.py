"""Review and continue one exact routine publication using owner-local access."""
import argparse
from base64 import b64encode
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from decimal import Decimal
import fcntl
import json
import os
from pathlib import Path
from secrets import token_hex
import subprocess
from tempfile import mkdtemp
from urllib.error import HTTPError

from knowledge import admission_cli as admission, database_ownership as own, hosted_database
from knowledge.corpus_preparation import prepare_corpus, read_input
from knowledge.embeddings import VoyageEmbeddingProvider
from knowledge.indexer import RunBudget
from knowledge.normalize import content_hash
from knowledge.postgres_store import PostgresCorpusStore
from knowledge.real_publication import NANODOLLARS_PER_TOKEN
from knowledge.release_admission import plan_admission, workload_request_limits

import publication_hosted as hosted
import technical_publication as technical
from hosted_release import VerificationError, require

stage = hosted.stage
profiles = stage.profiles
ROOT = Path(__file__).resolve().parents[1]
REPORT = "publication-review.json"
DECISION = "decision.json"
CREDENTIALS = ("GH_TOKEN", "SUPABASE_URL", "SUPABASE_RUNTIME_TOKEN", "SUPABASE_PUBLISHABLE_KEY")
PUBLICATION_CODE = (
    "scripts/publish-content.py", "scripts/publication_hosted.py", "scripts/select-publication.ts",
    "scripts/publication-candidate.ts",
    "scripts/release-editorial.ts", "scripts/stage-mvp-release.py", "scripts/hosted_release.py",
    "scripts/protected-release-control.py", "scripts/cv-review/snapshot.ts", "scripts/project-review/snapshot.ts", "scripts/project-review.ts", ".github/workflows/validate.yml",
    "scripts/release_chat.py", "scripts/technical_publication.py", "scripts/pdf-render-impact.mjs", "scripts/validate-ci.sh",
)


def now():
    return datetime.now(timezone.utc)


def json_bytes(value):
    return (json.dumps(value, indent=2, sort_keys=True) + "\n").encode()


def save(path, value):
    pending = path.with_suffix(".pending")
    with pending.open("wb") as file:
        file.write(json_bytes(value))
        file.flush()
        os.fsync(file.fileno())
    os.replace(pending, path)
    own.sync_directory(path.parent)


def optional_json(path, default=None):
    if path.exists():
        return admission.private_json(path)[0]
    return default


def digest(data):
    return admission.sha256(data)


def review_binding(report, report_sha, decisions):
    suffix = " | publication-review-sha256:" + report_sha
    names = technical.approvals(report.get("chatProfile")) if report.get("technical") else stage.APPROVALS
    for name in names:
        record = decisions.get(name)
        require(record and record.get("candidateId") == report["candidate"]
                and record.get("evidence", "").endswith(suffix)
                and record["evidence"].removesuffix(suffix).strip(),
                "The exact handoff requires all owner decisions including any provider privacy review")
    if "privacyReview" in names:
        reference = decisions["privacyReview"]["evidence"].removesuffix(suffix)
        prefix = "privacy-reviewed-by-owner | "
        require(reference.startswith(prefix) and reference.removeprefix(prefix).strip()
                and all(decisions[k]["evidence"] != decisions["privacyReview"]["evidence"] for k in technical.APPROVALS),
                "Record the explicit human provider privacy review separately")


def selection_paths(selection):
    return tuple(selection["paths"]) if "paths" in selection else (selection["path"],)


def workload_bounds(summary):
    requests, tokens = workload_request_limits(summary)
    bounds = dict(max_requests=requests, max_input_tokens=tokens,
                  max_cost_nanodollars=summary["maximum_billable_tokens"] * NANODOLLARS_PER_TOKEN)
    RunBudget.model_validate({key: value for key, value in bounds.items() if key != "max_cost_nanodollars"})
    require(bounds["max_cost_nanodollars"] <= 1_000_000_000, "The workload exceeds the existing admission ceiling")
    return bounds


def command(args, cwd, *, git_env=None):
    env = {key: value for key, value in os.environ.items()
           if key in {"PATH", "HOME", "LANG", "LC_ALL", "TMPDIR"}}
    env.update(PYTHONDONTWRITEBYTECODE="1", NEXT_TELEMETRY_DISABLED="1", GIT_TERMINAL_PROMPT="0")
    if git_env:
        env.update(git_env)
    return subprocess.run(args, cwd=cwd, env=env, check=True, capture_output=True, timeout=180).stdout


def git(cwd, *args, git_env=None):
    configuration = {"GIT_CONFIG_GLOBAL": os.devnull, "GIT_CONFIG_NOSYSTEM": "1", **(git_env or {})}
    return command(["git", "-c", f"core.hooksPath={os.devnull}", *args], cwd,
                   git_env=configuration).decode().strip()


def node(cwd, script, *args):
    return command(["node", "--experimental-strip-types", str(ROOT / "scripts" / script), *map(str, args)], cwd)


def selected_files(root, files):
    return {path: digest(read_input(root, path)) for path in files}


class Publication:
    def __init__(self, review, profile, previous_archive):
        self.review = own.private_directory(review)
        self.profile = own.private_directory(profile)
        self.previous_archive = own.private_directory(previous_archive)
        self.checkout = None
        self.archive = None
        self.state = optional_json(self.review / "publication-progress.json", {})
        self.receipt, self.receipt_hash = hosted_database.read_receipt(self.profile / "database-receipt.json")
        require(isinstance(self.receipt, hosted_database.HostedReceipt), "Select the existing hosted owner profile")
        require(all(os.environ.get(key) for key in CREDENTIALS)
                and os.environ["SUPABASE_URL"].rstrip("/") == self.receipt.origin,
                "The owner-local GitHub and restricted Supabase access is incomplete")
        self.code = admission.admission_code_hashes()
        self.publication_code = selected_files(ROOT, PUBLICATION_CODE)

    def checkpoint(self, **values):
        self.state.update(values)
        save(self.review / "publication-progress.json", self.state)

    def verify_local_code(self):
        require(not git(ROOT, "status", "--porcelain", "--untracked-files=normal"),
                "Use the reviewed, clean checkout of the publication tooling")

    @contextmanager
    def store(self, guard):
        with hosted_database.connect(self.receipt, self.profile, guard, require_admission=True) as connection:
            store = PostgresCorpusStore(connection, authorization_check=guard)
            with store.admission_lock():
                yield store

    def select(self, mode):
        try:
            return json.loads(node(self.checkout, "select-publication.ts", mode, self.review))
        except subprocess.CalledProcessError:
            raise VerificationError("Exact candidate selection failed; check the baseline, review and PDF files") from None

    def prepare_checkout(self, base):
        self.checkout = Path(mkdtemp(prefix="publication-checkout-", dir=self.review))
        git(self.review, "clone", "--shared", "--no-checkout", str(ROOT), str(self.checkout))
        git(self.checkout, "checkout", "--detach", base)
        (self.checkout / "node_modules").symlink_to(ROOT / "node_modules", target_is_directory=True)
        (self.checkout / "services/knowledge/.venv").symlink_to(
            ROOT / "services/knowledge/.venv", target_is_directory=True
        )
        with (self.checkout / ".git/info/exclude").open("a") as exclude:
            exclude.write("\n/node_modules\n/services/knowledge/.venv\n")

    def inspect_routing(self, revision, deployment):
        require(stage.matches(stage.DEPLOYMENT_ID, deployment), "The retained production deployment ID is invalid")
        payload = {"revision": revision, "deployment": deployment, "nonce": token_hex(32)}
        directory = Path(mkdtemp(prefix="routing-inspection-", dir=self.review))
        observed = hosted.control_result("inspect", payload, directory)["routing"]
        require(observed["apex"] == observed["target"] == deployment and observed["auto_assign"] is False,
                "The retained deployment is not the verified current production target")
        return observed

    def estimate(self, *, allow_fingerprint_transition=False, technical_only=False, chat_profile=None):
        require(not (self.review / REPORT).exists(), "Reuse the existing review handoff for this candidate")
        self.verify_local_code()
        hosted.readiness()
        base = hosted.main_head()
        require(git(ROOT, "rev-parse", "HEAD") == base, "Sync the reviewed checkout with protected main before preparing the handoff")
        prior, prior_hash = admission.private_json(self.previous_archive / "release.json")
        previous = admission.private_json(self.previous_archive / "staging.json")[0]["deployment_id"]
        observation = self.inspect_routing(base, previous)
        require(not chat_profile or technical_only, "Provider changes require a technical review")
        policies = json.loads(node(ROOT, "release-editorial.ts", "technical"))
        profile = profiles.plan(prior, prior_hash, policies, chat_profile)
        profiles.verify_receipt(prior, prior.get("chatProfile"))
        require(profile["provider"] in observation["credential_profiles"],
                "The target provider lacks a verified sensitive Production setting")
        if technical_only:
            self.estimate_technical(base, prior, prior_hash, previous, observation, profile)
            return
        candidate, candidate_hash = admission.private_json(self.review / "candidate.json")
        require(not any(admission.private_json(self.review / DECISION)[0].values()),
                "Prepare the bounded handoff before recording the owner decisions")
        if candidate["content"]["domain"] == "course-editorial-candidate-v1":
            node(ROOT, "course-review.ts", "status", self.review)
        elif candidate["content"]["domain"] == "project-editorial-candidate-v1":
            node(ROOT, "project-review.ts", "status", self.review)
        self.prepare_checkout(base)
        selection = self.select("review")
        require(selection["candidate"] == candidate["id"], "The selected source does not match the reviewed candidate")
        prepared = prepare_corpus(self.checkout)
        with self.store(self.verify_local_code) as store:
            if any(path.startswith("content/projects/") for path in selection_paths(selection)):
                require(store.supports_project_evidence(),
                        "The selected publication database needs the separately approved M3 migration")
            # Verify the exact recovery target while the apex is still serving it.
            eligible, _ = hosted.eligibility(store, self.previous_archive, "keep-current", observation)
            require(eligible["deployment_id"] == previous, "Supply the archive of the deployment currently serving the apex")
            if not allow_fingerprint_transition:
                admitted = store.last_admitted_attempt()
                baseline = store.find_release(admitted["release_id"]) if admitted else store.find_latest_ready_release()
                require(baseline and baseline["embedding_fingerprint"] == prepared.release.manifest.embedding_fingerprint,
                        "Review the fingerprint change explicitly with --allow-fingerprint-transition")
            provider = VoyageEmbeddingProvider(admission.voyage_config(True))
            plan = plan_admission(prepared, store, provider, candidate_id=candidate["id"],
                                  reviewed_paths=selection_paths(selection),
                                  allow_fingerprint_transition=allow_fingerprint_transition,
                                  paced_voyage=True, allow_paced_retry=True)
        bounds = workload_bounds(plan.workload.summary)
        require(not plan.binding.withdrawals, "Use the owner-operated withdrawal procedure")
        provider = None
        if bounds["max_requests"]:
            provider, provider_hash = admission.private_json(self.profile / "voyage-readiness.json")
            require(provider["model"] == "voyage-context-4"
                    and provider["nanodollars_per_token"] == NANODOLLARS_PER_TOKEN
                    and now() < datetime.fromisoformat(provider["valid_until"])
                    and provider["terms_quota_and_price_evidence"].strip(),
                    "Refresh the existing Voyage terms, quota and rate evidence")
            own.read_private(self.profile / "voyage.key")
            provider = {"sha256": provider_hash, "valid_until": provider["valid_until"],
                        "model": provider["model"]}
        report = dict(version=1, prepared_at=now().isoformat(), base=base,
                      candidate=candidate["id"], candidate_sha256=candidate_hash,
                      checkout=self.checkout.name,
                      selection=selection, binding=plan.binding.model_dump(), bounds=bounds,
                      workload=plan.workload.summary, previous=previous, previous_receipt_sha256=prior_hash,
                      previous_archive=str(self.previous_archive),
                      chat=prior["chat"], chatProfile=profile, target_receipt_sha256=self.receipt_hash, code=self.code,
                      publication_code=self.publication_code,
                      provider=provider, routing=observation)
        save(self.review / REPORT, report)
        report_sha = stage.sha(self.review / REPORT)
        dollars = Decimal(bounds["max_cost_nanodollars"]) / Decimal(1_000_000_000)
        print(f"Candidate {candidate['id']}  |  Publication review {report_sha}")
        print(f"Corpus {plan.binding.previous_release_id} → {plan.binding.release_id}")
        if pacing := report["workload"].get("voyage_pacing"):
            print(f"Voyage request spacing: {pacing['interval_seconds']}s; "
                  f"up to {pacing['batch_input_tokens']} local input tokens per batch; "
                  f"{pacing['retry_requests']} reserved retries.")
        if transition := report["workload"].get("fingerprint_transition"):
            print(f"Embedding space {transition['previous']} → {transition['target']}")
        print(f"{report['workload']['reusable_vectors']} reusable vectors, "
              f"{report['workload']['recompute_vectors']} to recompute, "
              f"{len(report['workload']['removed_groups'])} removed groups")
        print(f"Maximum {bounds['max_requests']} Voyage requests, "
              f"{bounds['max_input_tokens']} local input tokens, "
              f"{report['workload']['maximum_billable_tokens']} estimated billable tokens, up to US${dollars:.9f}")
        print(f"All three PDF identities bound. Prior eligible deployment {previous}. Chat stays {prior['chat']}.")
        print("Cutover uses protected Actions with exact-target read-back and conditional auto-assignment repair.")

    def estimate_technical(self, base, prior, prior_hash, previous, observation, profile):
        require(not any((self.review / name).exists() for name in (DECISION, "candidate.json")),
                "Use a fresh private workspace for a technical review")
        self.prepare_checkout(base)
        candidate = technical.make_candidate(self.checkout, base, prior["revision"], prior["chat"], profile)
        approved = candidate["content"]
        require(node(self.checkout, "pdf-render-impact.mjs", prior["revision"], base).strip() == b"reuse",
                "The technical change requires print review and cannot reuse the approved PDFs")
        pdfs = json.loads(node(self.checkout, "release-editorial.ts", "technical"))
        local_release, space = stage.release_inputs()
        require(approved["corpusManifestSha256"] == prior["corpus_manifest_sha256"]
                and approved["pdfManifestSha256"] == prior["pdf_manifest_sha256"]
                and pdfs["pdfFingerprints"] == prior["pdf_input_fingerprints"]
                and profiles.plan(prior, prior_hash, pdfs, profile["provider"]) == profile
                and stage.runtime_settings(local_release, space, self.receipt.origin, prior["chat"], profile["previousProvider"]) == prior["runtime"]
                and node(self.checkout, "release-pdfs.ts").strip() == b"reuse",
                "The technical review differs from the deployed corpus, chat configuration or approved PDFs")
        with self.store(self.verify_local_code) as store:
            eligible, release = hosted.eligibility(store, self.previous_archive, "keep-current", observation)
            require(eligible["deployment_id"] == previous
                    and eligible["authority_sha256"] == prior["authority_sha256_at_admission"]
                    and release.release_id == prior["release_id"],
                    "The deployed corpus or current authority differs from the retained release")
        workload = dict(requests=0, input_tokens=0, maximum_billable_tokens=0,
                        reusable_vectors=release.manifest.counts.chunks, recompute_vectors=0)
        save(self.review / "candidate.json", candidate)
        save(self.review / DECISION, dict.fromkeys(technical.approvals(profile)))
        report = dict(version=1, technical=True, chatProfile=profile, prepared_at=now().isoformat(), base=base,
                      candidate=candidate["id"], candidate_sha256=stage.sha(self.review / "candidate.json"),
                      checkout=self.checkout.name, previous=previous, previous_archive=str(self.previous_archive),
                      previous_receipt_sha256=prior_hash, chat=prior["chat"], routing=observation,
                      binding=dict(release_id=release.release_id, embedding_fingerprint=release.manifest.embedding_fingerprint,
                                   withdrawals=[], workload_sha256=content_hash(workload)),
                      selection=dict(files={}, pdfFingerprints=pdfs["pdfFingerprints"],
                                     pdfManifestSha256=approved["pdfManifestSha256"]),
                      workload=workload, bounds=workload_bounds(workload), provider=None,
                      target_receipt_sha256=self.receipt_hash, code=self.code, publication_code=self.publication_code)
        save(self.review / REPORT, report)
        print(f"Chat profile {profile['previousProvider']} to {profile['provider']}. "
              "A change requires explicit owner privacy review for this handoff.")
        print(f"Technical candidate {candidate['id']}  |  Publication review {stage.sha(self.review / REPORT)}")
        print(f"Revision {base}  |  Corpus {release.release_id}  |  {workload['reusable_vectors']} existing vectors")
        print(f"Maximum 0 Voyage requests, 0 tokens, US$0.00. All three PDFs verified. Chat stays {prior['chat']}.")

    def technical_handoff(self, report, decisions):
        candidate, _ = admission.private_json(self.review / "candidate.json")
        prior, prior_hash = admission.private_json(self.previous_archive / "release.json")
        require(prior_hash == report["previous_receipt_sha256"], "The retained recovery release changed")
        profile = report["chatProfile"]
        policies = json.loads(node(self.checkout, "release-editorial.ts", "technical"))
        require(profiles.plan(prior, prior_hash, policies, profile["provider"]) == profile,
                "The reviewed provider configuration changed")
        current = technical.make_candidate(self.checkout, report["base"], prior["revision"], prior["chat"], profile)
        require(candidate == current and candidate["id"] == report["candidate"]
                and not report["bounds"]["max_requests"] and not report["bounds"]["max_cost_nanodollars"],
                "The technical handoff changed or includes indexing work")
        return {"version": 2, "candidate": candidate, "editorial": technical.editorial_for(self.checkout, report["base"]),
                **{name: {"candidateId": candidate["id"], "sha256": content_hash(decisions[name])}
                   for name in technical.approvals(profile)}}

    def admit(self, report, report_sha, decision_sha, prepared, guard):
        access_file = self.review / "admission.json"
        common = dict(version=1, expires_at=(now() + timedelta(minutes=45)).isoformat(),
                      code_sha256=self.code, target_receipt_sha256=self.receipt_hash)
        def run(file, mode):
            return admission.run(self.checkout, file, mode, publication_workspace=self.review,
                                 prepared=prepared, credential_directory=self.profile, publication_guard=guard)

        attempt = content_hash({"domain": "routine-publication-v1", "review": report_sha, "decision": decision_sha})
        if self.state.get("admission_requested"):
            access, access_sha = admission.private_json(access_file)
            require(access["attempt_id"] == attempt and access["decision_sha256"] == decision_sha,
                    "Retain the original admission capability for reconciliation")
            reconcile_file = self.review / "publication-reconcile.json"
            save(reconcile_file, dict(**common, scope="M2-02-reconcile", attempt_id=attempt,
                                     release_id=report["binding"]["release_id"], authorization_sha256=access_sha))
            result = run(reconcile_file, "reconcile")
            require(result["status"] in {"ready", "not-started"}, "Admission was interrupted; its provider spend requires reconciliation")
            if result["status"] == "ready":
                return {**result, "provider_usage": self.state.get("provider_usage")}
        if report["provider"]:
            previous_guard = guard

            def guard():
                previous_guard()
                evidence, sha = admission.private_json(self.profile / "voyage-readiness.json")
                require(sha == report["provider"]["sha256"] and now() < datetime.fromisoformat(evidence["valid_until"]),
                        "The reviewed Voyage readiness evidence is no longer current")
        guard()
        # The admission entry point re-plans under the advisory lock and checks
        # exact workload, authority, source and cost before it can call Voyage.
        save(access_file, dict(**common, scope="M2-02-admit", attempt_id=attempt,
                              binding=report["binding"], decision_sha256=decision_sha, **report["bounds"],
                              allow_fingerprint_transition="fingerprint_transition" in report["workload"],
                              paced_voyage="voyage_pacing" in report["workload"],
                              allow_paced_retry="retry_requests" in report["workload"].get("voyage_pacing", {}),
                              provider_processing_approved=True, expense_approved=True))
        self.checkpoint(admission_requested=True)
        result = run(access_file, "admit")
        self.checkpoint(provider_usage=result.get("provider_usage"))
        return result

    def git_release(self, report, selected, ready, prepared, guard, *, technical_handoff=None):
        if not self.state.get("commit"):
            guard()
            if technical_handoff is None:
                corpus_path = self.checkout / stage.RELEASE_PATH
                corpus_path.write_bytes(json_bytes(prepared.release.model_dump(exclude_unset=True)))
                ready_path = self.review / "publication-ready.json"
                old_cwd = Path.cwd()
                try:
                    os.chdir(self.checkout)
                    publication = stage.export_publication(self.review, ready_path)
                    profiles.validate(report["chatProfile"])
                    publication["chatProfile"] = report["chatProfile"]
                finally:
                    os.chdir(old_cwd)
            else:
                publication = technical_handoff
            (self.checkout / stage.PUBLICATION).write_bytes(json_bytes(publication))
            tracked = set(git(self.checkout, "ls-files", "release/pdfs").splitlines())
            retired = tracked - selected["files"].keys() if technical_handoff is None else set()
            for path in retired:
                require(stage.matches(r"release/pdfs/ruy-guerra-cv-(?:en-US|pt-BR|it-IT)-[a-f0-9]{16}\.pdf", path),
                        "The previous PDF transport contains an unexpected path")
                (self.checkout / path).unlink(missing_ok=True)
            allowed = set(selected["files"]) | retired | {str(stage.PUBLICATION)}
            if technical_handoff is None:
                allowed.add(str(stage.RELEASE_PATH))
            git(self.checkout, "add", "-A", "--", *sorted(allowed))
            require(set(git(self.checkout, "diff", "--cached", "--name-only", report["base"]).splitlines()) <= allowed
                    and not git(self.checkout, "diff", "--name-only")
                    and not git(self.checkout, "ls-files", "--others", "--exclude-standard")
                    and git(self.checkout, "rev-parse", "HEAD") == report["base"],
                    "The isolated checkout contains changes beyond the exact release files")
            require(selected_files(self.checkout, selected["files"]) == selected["files"],
                    "Selected files changed before publication")
            tree = git(self.checkout, "write-tree")
            commit = git(self.checkout, "-c", f"user.name={stage.OWNER}", "-c",
                         f"user.email={stage.OWNER}@users.noreply.github.com", "-c", "commit.gpgSign=false",
                         "commit-tree", tree, "-p", report["base"], "-m", "Publish reviewed portfolio revision",
                         "-m", f"Candidate: {report['candidate']}", git_env={
                             "GIT_AUTHOR_DATE": report["prepared_at"],
                             "GIT_COMMITTER_DATE": report["prepared_at"],
                         })
            self.checkpoint(commit=commit, tree=tree)
        require(git(self.checkout, "rev-parse", f"{self.state['commit']}^{{tree}}") == self.state["tree"]
                and git(self.checkout, "rev-parse", f"{self.state['commit']}^") == report["base"],
                "The retained release commit no longer matches the original tree and base")
        return self.state["commit"]

    def merge(self, report, commit, guard):
        branch = f"publish/{report['candidate']}"
        pr = hosted.pr_for(branch, commit)
        if pr is None:
            require(hosted.main_head() == report["base"], "Protected main changed before the release PR")
            guard()
            try:
                remote = hosted.github(f"/git/ref/heads/{branch}")["object"]["sha"]
            except HTTPError as error:
                if error.code != 404:
                    raise
                remote = None
            if remote is None:
                require(not self.state.get("push_requested"), "The branch push outcome is uncertain; reconcile the remote ref")
                self.checkpoint(push_requested=True)
                url = f"https://github.com/{stage.REPOSITORY}.git"
                authorization = b64encode(f"x-access-token:{os.environ['GH_TOKEN']}".encode()).decode()
                git(self.checkout, "push", url, f"{commit}:refs/heads/{branch}", git_env={
                    "GIT_CONFIG_COUNT": "2",
                    "GIT_CONFIG_KEY_0": f"http.{url}.extraHeader",
                    "GIT_CONFIG_VALUE_0": f"Authorization: Basic {authorization}",
                    "GIT_CONFIG_KEY_1": "http.followRedirects", "GIT_CONFIG_VALUE_1": "false",
                })
                remote = hosted.github(f"/git/ref/heads/{branch}")["object"]["sha"]
            require(remote == commit and not self.state.get("pr_requested"),
                    "The public branch or PR outcome needs reconciliation")
            self.checkpoint(pr_requested=True)
            hosted.github("/pulls", method="POST", data={
                "head": branch, "base": "main", "title": "Publish reviewed portfolio revision",
                "body": f"Exact candidate: `{report['candidate']}`. The release handoff binds the ready corpus and verified PDFs.",
            })
            pr = hosted.pr_for(branch, commit)
            require(pr is not None, "The corresponding pull request is not yet visible; resume to reconcile it")
        if not pr["merged"]:
            require(pr["state"] == "open" and hosted.main_head() == report["base"]
                    and not self.state.get("merge_requested"), "The merge outcome or current main needs reconciliation")
            self.checkpoint(pr=pr["number"], pr_validation=hosted.validate_ci(commit, pr=pr))
            guard()
            require(hosted.main_head() == report["base"], "Protected main moved during mandatory validation")
            self.checkpoint(merge_requested=True)
            merged = hosted.github(f"/pulls/{pr['number']}/merge", method="PUT",
                                   data={"sha": commit, "merge_method": "merge"})
            require(merged["merged"], "GitHub refused the protected merge")
            pr = hosted.pr_for(branch, commit)
        require(pr and pr["merged"], "GitHub has not confirmed the exact merge")
        revision = pr.get("merge_commit_sha")
        if revision is None:
            revision = hosted.main_head()
            associated = hosted.github(f"/commits/{revision}/pulls")
            require(any(item["number"] == pr["number"] for item in associated),
                    "GitHub has not associated the current main revision with the exact pull request")
        observed = hosted.github(f"/git/commits/{revision}")
        require(hosted.main_head() == revision and observed["tree"]["sha"] == self.state["tree"]
                and [parent["sha"] for parent in observed["parents"]] == [report["base"], commit],
                "Merged main does not contain the exact approved release tree")
        if not self.state.get("main_validation"):
            self.checkpoint(pr=pr["number"], revision=revision, main_validation=hosted.validate_ci(revision))
        return revision

    def stage(self, report, revision, guard):
        inputs = dict(revision=revision, candidate=report["candidate"],
                      previous_deployment=report["previous"], chat=report["chat"])
        run = None
        staged = self.archive / "staging.json"
        if not (self.state.get("downloaded") and self.state.get("stage_attempt")
                and staged.exists() and (self.archive / "routing.json").exists()):
            run = hosted.staging_run(revision, inputs, self.state.get("run"))
            if run is not None and not self.state.get("run"):
                self.checkpoint(run=run["id"])
            if run is None:
                guard()
                require(not self.state.get("dispatch_requested") and hosted.main_head() == revision,
                        "The dispatch outcome or protected main needs reconciliation")
                self.checkpoint(dispatch_requested=True)
                dispatched = hosted.github(f"/actions/workflows/{hosted.WORKFLOW}/dispatches", method="POST",
                                           data={"ref": "main", "inputs": {"operation": "stage", **inputs}})
                if dispatched and dispatched.get("workflow_run_id"):
                    self.checkpoint(run=dispatched["workflow_run_id"])

            def finished():
                observed = hosted.staging_run(revision, inputs, self.state.get("run"))
                if observed is not None:
                    if not self.state.get("run"):
                        self.checkpoint(run=observed["id"])
                    if observed["status"] == "completed":
                        return observed
                return None

            if run is None or run["status"] != "completed":
                run = hosted.wait_for(finished, "protected staging")
            self.checkpoint(stage_attempt=run["run_attempt"])
        self.archive.mkdir(exist_ok=True, mode=0o700)
        own.private_directory(self.archive)
        if not self.state.get("downloaded"):
            hosted.artifact(run, "prebuilt", hosted.ARCHIVE_FILES, self.archive)
            self.checkpoint(downloaded=True)
        receipt, _ = admission.private_json(self.archive / "release.json")
        if "chatProfile" in report:
            profiles.verify_receipt(receipt, report["chatProfile"])
        require(receipt["revision"] == revision and receipt["candidate_id"] == report["candidate"]
                and receipt["previous_deployment_id"] == report["previous"] and receipt["chat"] == report["chat"]
                and receipt["release_id"] == report["binding"]["release_id"]
                and receipt["embedding_fingerprint"] == report["binding"]["embedding_fingerprint"]
                and receipt["supabase_url"] == self.receipt.origin
                and receipt["publication_sha256"] == stage.sha(self.checkout / stage.PUBLICATION)
                and receipt["pdf_manifest_sha256"] == report["selection"]["pdfManifestSha256"]
                and receipt["pdf_input_fingerprints"] == report["selection"]["pdfFingerprints"],
                "Staging archive does not match the exact approved release")
        if not (staged.exists() and (self.archive / "routing.json").exists()):
            hosted.download_staging(self.archive, run)
        return receipt

    def promotion_readback(self, permit):
        run_id = self.state.get("promotion_run")
        observed = hosted.control_run("promote", permit, run_id)
        try:
            result = hosted.control_result("promote", permit, self.archive / "promote",
                                           run_id=observed["id"] if observed else run_id, dispatch=False,
                                           seconds=hosted.CUTOVER_SECONDS)
        except VerificationError:
            observed = hosted.control_run("promote", permit, run_id)
            require((observed and observed["status"] == "completed")
                    or (observed is None and now().timestamp() >= permit["expires_at"]),
                    "The original protected promotion is still unresolved; resume to read its exact outcome")
            payload = {**permit, "inspection_nonce": token_hex(32)}
            location = Path(mkdtemp(prefix="reconcile-", dir=self.archive))
            result = hosted.control_result("reconcile", payload, location)
        if observed:
            self.checkpoint(promotion_run=observed["id"])
        return result["routing"]

    def cutover(self, report, receipt, guard):
        staged, _ = admission.private_json(self.archive / "staging.json")
        deployment = staged["deployment_id"]
        pending_path = self.profile / admission.CUTOVER_FENCE
        with self.store(guard) as store:
            guard()
            permit = self.state.get("promotion")
            pending = optional_json(pending_path)
            require(pending is None or pending == permit,
                    "Another protected cutover must be reconciled before the release can continue")
            if permit is None:
                require(hosted.main_head() == receipt["revision"], "Protected main changed before routing")
                prior, prior_hash = admission.private_json(self.previous_archive / "release.json")
                require(prior_hash == report["previous_receipt_sha256"], "The retained recovery release changed")
                observed = admission.private_json(self.archive / "routing.json")[0]
                fallback, _ = hosted.eligibility(store, self.previous_archive, "keep-current", observed)
                require(fallback["deployment_id"] == report["previous"] and prior["chat"] == receipt["chat"],
                        "The previous deployment is no longer an eligible recovery target")
                eligible, _ = hosted.eligibility(store, self.archive, "promote", observed)
                guard()
                expiry = int(min(
                    (now() + timedelta(seconds=hosted.CUTOVER_SECONDS)).timestamp(),
                    datetime.fromisoformat(eligible["valid_before"]).timestamp(),
                    datetime.fromisoformat(fallback["valid_before"]).timestamp(),
                ))
                require(expiry > now().timestamp() + 60 and eligible["authority_sha256"] == receipt["authority_sha256_at_admission"],
                        "Fresh cutover eligibility does not match the admitted authority or has insufficient time")
                permit = {
                    "revision": receipt["revision"], "candidate": report["candidate"],
                    "previous_deployment": report["previous"], "chat": report["chat"],
                    "deployment": deployment, "stage_run": self.state["run"], "stage_attempt": self.state["stage_attempt"],
                    "release_sha256": stage.sha(self.archive / "release.json"), "staging_sha256": stage.sha(self.archive / "staging.json"),
                    "routing_sha256": stage.sha(self.archive / "routing.json"),
                    "authority_sha256": eligible["authority_sha256"], "previous_revision": prior["revision"],
                    "previous_manifest_sha256": prior["corpus_manifest_sha256"], "expires_at": expiry,
                    "review_sha256": self.state["review_sha256"],
                }
                # Persist the exact write intent and fence before the remote
                # request. Loss of the dispatch response cannot replay it.
                self.checkpoint(promotion=permit)
                save(pending_path, permit)
                run_id = hosted.dispatch_control("promote", permit)
                if run_id is not None:
                    self.checkpoint(promotion_run=run_id)

            evidence = self.promotion_readback(permit)
            guard()
            eligible, release = hosted.eligibility(store, self.archive, "keep-current", evidence)
            require(eligible["deployment_id"] == deployment and eligible["authority_sha256"] == permit["authority_sha256"]
                    and evidence["target"] == evidence["apex"] == deployment,
                    "Public routing or withdrawal authority changed during cutover")
            hosted.verify_public(receipt, release)
            save(self.profile / "current-release-archive.json", {"directory": str(self.archive)})
            self.checkpoint(complete=True, deployment=deployment, release_id=release.release_id)
            pending_path.unlink(missing_ok=True)
            own.sync_directory(self.profile)
        return True

    def prepare_editorial_commit(self, report, report_sha, decision_sha, guard):
        if not self.state.get("approved_files"):
            material = {path: sha for path, sha in report["selection"]["files"].items()
                        if not path.startswith("content/generated/cv.")}
            require(selected_files(self.checkout, material) == material,
                    "The selected draft inputs changed after review")
            selected = self.select("approve")
            require(selection_paths(selected) == selection_paths(report["selection"])
                    and all(selected[key] == report["selection"][key]
                            for key in ("candidate", "pdfFingerprints", "pdfManifestSha256"))
                    and all(selected["files"].get(path) == sha
                            for path, sha in report["selection"]["files"].items()
                            if not path.startswith("content/generated/cv.")),
                    "Material reviewed inputs changed during approval")
            self.checkpoint(approved_files=selected)
        selected = self.state["approved_files"]
        require(selected_files(self.checkout, selected["files"]) == selected["files"],
                "Approved release files changed")
        prepared = prepare_corpus(self.checkout)
        require(content_hash(prepared.snapshot) == report["binding"]["snapshot_sha256"]
                and prepared.release.release_id == report["binding"]["release_id"], "The approved corpus inputs changed")
        ready = optional_json(self.review / "publication-ready.json")
        if ready is None:
            print("Checking the exact bounded corpus admission.", flush=True)
            ready = self.admit(report, report_sha, decision_sha, prepared, guard)
            require(ready["status"] == "ready", "The exact admission has no ready read-back")
            save(self.review / "publication-ready.json", ready)
        require(ready["status"] == "ready" and ready["decision_sha256"] == decision_sha
                and ready["target_receipt_sha256"] == self.receipt_hash
                and all(ready[key] == value for key, value in report["binding"].items()),
                "Ready corpus evidence does not match the authorized admission")
        self.git_release(report, selected, ready, prepared, guard)

    def publish(self):
        self.verify_local_code()
        report, report_sha = admission.private_json(self.review / REPORT)
        decisions, decision_sha = admission.private_json(self.review / DECISION)
        review_binding(report, report_sha, decisions)
        require(stage.matches(r"publication-checkout-[a-z0-9_]+", report["checkout"]),
                "The isolated checkout reference is invalid")
        self.checkout = own.private_directory(self.review / report["checkout"])
        archive_root = self.profile / "release-archives"
        archive_root.mkdir(exist_ok=True, mode=0o700)
        require(stage.matches(stage.DIGEST, report["candidate"]), "The candidate ID is invalid")
        self.archive = own.private_directory(archive_root) / f"candidate-{report['candidate']}"
        require(report["bounds"] == workload_bounds(report["workload"])
                and content_hash(report["workload"]) == report["binding"]["workload_sha256"]
                and not report["binding"]["withdrawals"],
                "The workload handoff is inconsistent or requires withdrawal handling")

        def guard():
            require(admission.private_json(self.review / REPORT)[1] == report_sha
                    and admission.private_json(self.review / DECISION)[1] == decision_sha
                    and admission.private_json(self.review / "candidate.json")[1] == report["candidate_sha256"]
                    and selected_files(ROOT, PUBLICATION_CODE) == report["publication_code"]
                    and hosted_database.read_receipt(self.profile / "database-receipt.json")[1]
                    == report["target_receipt_sha256"],
                    "The exact handoff, owner decisions, database target or candidate changed")

        require(report["target_receipt_sha256"] == self.receipt_hash and report["code"] == self.code
                and report["publication_code"] == self.publication_code
                and git(ROOT, "rev-parse", "HEAD") in {report["base"], self.state.get("revision")},
                "Use the reviewed code, target and routing capability")
        require(self.state.get("review_sha256", report_sha) == report_sha
                and self.state.get("decision_sha256", decision_sha) == decision_sha,
                "The existing publication belongs to a different approval")
        guard()
        if self.state.get("complete"):
            pending_path = self.profile / admission.CUTOVER_FENCE
            if pending_path.exists() and optional_json(pending_path) == self.state.get("promotion"):
                pending_path.unlink()
                own.sync_directory(self.profile)
            print(f"Already verified {self.state['deployment']} for corpus {self.state['release_id']}.")
            return
        self.checkpoint(review_sha256=report_sha, decision_sha256=decision_sha)
        pending = optional_json(self.profile / admission.CUTOVER_FENCE)
        require(pending is None or pending == self.state.get("promotion"),
                "Reconcile the previous protected cutover before another publication")
        if not self.state.get("commit"):
            require(hosted.main_head() == report["base"], "Protected main changed since review")
            if now() >= datetime.fromisoformat(report["routing"]["observed_at"]) + timedelta(minutes=5):
                refreshed = self.inspect_routing(report["base"], report["previous"])
                require(refreshed["configuration_sha256"] == report["routing"]["configuration_sha256"],
                        "Protected production configuration changed since review")
            if report.get("technical"):
                handoff = self.technical_handoff(report, decisions)
                self.git_release(report, report["selection"], None, None, guard, technical_handoff=handoff)
            else:
                self.prepare_editorial_commit(report, report_sha, decision_sha, guard)
        revision = self.state.get("revision")
        if not revision:
            print("Preparing the protected pull request and waiting for mandatory validation.", flush=True)
            revision = self.merge(report, self.state["commit"], guard)
        print(f"Checking protected staging for main {revision}.", flush=True)
        receipt = self.stage(report, revision, guard)
        if self.cutover(report, receipt, guard):
            print(f"Published {report['candidate']} at {stage.SITE_URL}")
            print(f"Main {revision}, PR #{self.state['pr']}, staging run {self.state['run']}, "
                  f"promotion run {self.state.get('promotion_run') or 'reconciled by read-back'}, "
                  f"deployment {self.state['deployment']}, corpus {receipt['release_id']}")
            print(f"Verified archive {self.archive}. Previous eligible release {self.previous_archive} retained.")
            usage = self.state.get("provider_usage")
            print("Voyage workload was zero." if not report["bounds"]["max_requests"]
                  else "Voyage usage is recorded in publication-progress.json." if usage is not None
                  else "Admission was reconciled. Actual Voyage usage requires the original provider receipt.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=("review", "publish"))
    parser.add_argument("review_directory", type=Path)
    parser.add_argument("--profile", required=True, type=Path)
    parser.add_argument("--previous-archive", type=Path)
    parser.add_argument("--chat-profile", choices=tuple(profiles.MODELS), help="Technical review only. Default retains the deployed profile.")
    parser.add_argument("--technical", action="store_true", help="Review the exact protected main revision without editorial or indexing work")
    parser.add_argument("--allow-fingerprint-transition", action="store_true",
                        help="Include an incompatible baseline and bounded reindex in the review")
    parser.add_argument("--paced-voyage", action="store_true",
                        help="Compatibility alias; Voyage requests are paced by default")
    args = parser.parse_args()
    require(not args.chat_profile or args.technical, "Only technical review can select the provider")
    require(args.mode == "review" or not (args.allow_fingerprint_transition or args.paced_voyage or args.technical),
            "The reviewed workload determines publication scope")
    require(not args.technical or not (args.allow_fingerprint_transition or args.paced_voyage),
            "Technical publication has no indexing or provider workload")
    require(Path.cwd().resolve() == ROOT, "Run from the root of the reviewed checkout")
    require(admission.PROJECT_ROOT == ROOT, "Use the pinned Python environment installed for this checkout")
    os.umask(0o077)
    own.private_directory(args.profile)
    with (args.profile / "routine-publication.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        if args.mode == "publish":
            record, _ = admission.private_json(args.review_directory / REPORT)
            previous = Path(record["previous_archive"])
            require(args.previous_archive in {None, previous}, "The recovery archive differs from the reviewed handoff")
        else:
            previous = args.previous_archive
            if previous is None:
                retained = optional_json(args.profile / "current-release-archive.json")
                require(retained is not None, "Select the accepted previous archive once with --previous-archive")
                previous = Path(retained["directory"])
        publication = Publication(args.review_directory, args.profile, previous)
        if args.mode == "review":
            publication.estimate(allow_fingerprint_transition=args.allow_fingerprint_transition,
                                 technical_only=args.technical, chat_profile=args.chat_profile)
        else:
            publication.publish()


if __name__ == "__main__":
    try:
        main()
    except VerificationError as error:
        raise SystemExit(f"Publication paused. {error}.") from None
    except HTTPError as error:
        raise SystemExit(f"Publication paused after HTTP {error.code}. Resume the same command to reconcile prior work.") from None
    except BlockingIOError:
        raise SystemExit("A publication is already running under this owner profile.") from None
    except Exception:
        raise SystemExit("Publication paused. Check the private handoff and progress before resuming the same command.") from None
