"""Offline rehearsal of the exact source, corpus, prebuilt and routing handoff."""
import base64
from datetime import datetime, timedelta, timezone
import importlib.util
import io
import json
from pathlib import Path
import subprocess
import sys
import tarfile
from types import SimpleNamespace
from urllib.error import HTTPError

import pytest

from knowledge.corpus_preparation import prepare_corpus
from knowledge.normalize import content_hash
from knowledge.release_admission import authority_hash
from knowledge.releases import IndexingError
from knowledge.rollback import RollbackInventory, assess_rollback

ROOT = Path(__file__).resolve().parents[3]
ORIGIN = "https://abcdefghijklmnopqrst.supabase.co"
REVISION = "a" * 40
PRIOR = "dpl_Previous"
STAGED = "dpl_Staged"
URL = "https://staged-fixture.vercel.app"
LOCALES = ("en-US", "it-IT", "pt-BR")


@pytest.fixture
def coordinator(monkeypatch):
    monkeypatch.syspath_prepend(str(ROOT / "scripts"))
    spec = importlib.util.spec_from_file_location("coordinator", ROOT / "scripts/stage-mvp-release.py")
    script = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(script)
    return script


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data if isinstance(data, bytes) else json.dumps(data).encode())


@pytest.fixture
def handoff(fixture_root, monkeypatch, coordinator):
    monkeypatch.chdir(fixture_root)
    prepared = prepare_corpus(fixture_root)
    release = prepared.release
    content = {
        "domain": "course-editorial-candidate-v1", "canonicalJsonVersion": 1,
        "synthetic": False, "slug": "synthetic-course",
        "sourceSha256": coordinator.sha(Path("content/courses/synthetic-course.md")),
        "manifestSha256": coordinator.sha(Path("content/sources.yaml")),
    }
    candidate = content_hash(content)
    sources = {document.source.id: {"status": "approved"} for document in release.manifest.documents}
    decisions = dict(editorialApproval=dict(candidateId=candidate, sha256="1"*64),
                     releaseAuthorization=dict(candidateId=candidate, sha256="2"*64))
    publication = dict(version=1, candidate=dict(id=candidate, content=content), **decisions,
                       reviewed_pdf_manifest_sha256=None, admission={
                           "attempt_id": "3"*64, "decision_sha256": "4"*64,
                           "target_receipt_sha256": "5"*64, "supabase_url": ORIGIN,
                           "authority_sha256": authority_hash(sources, {}),
                           "binding": dict(candidate_id=candidate, snapshot_sha256=content_hash(prepared.snapshot),
                                           release_id=release.release_id, previous_release_id="6"*64,
                                           previous_attempt_id=None, previous_authority_sha256="7"*64,
                                           embedding_fingerprint=release.manifest.embedding_fingerprint,
                                           workload_sha256="8"*64, withdrawals=[], reuse_ready=False),
                       })
    write(coordinator.PUBLICATION, publication)
    write(coordinator.RELEASE_PATH, release.model_dump(exclude_unset=True))
    fingerprints = {locale: "9"*64 for locale in LOCALES}
    monkeypatch.setattr(coordinator, "node_editorial", lambda *_: {
        "pdfFingerprints": fingerprints, "pricing": {"version": "gemini-3.5-flash-lite-fixture", "validUntil": 1900000000000},
    })
    for name, value in {
        "GITHUB_SHA": REVISION, "GITHUB_REF": "refs/heads/main", "GITHUB_EVENT_NAME": "workflow_dispatch",
        "GITHUB_REPOSITORY": coordinator.REPOSITORY, "GITHUB_ACTOR": coordinator.OWNER,
        "GITHUB_TRIGGERING_ACTOR": coordinator.OWNER, "VERCEL_ORG_ID": coordinator.TEAM,
        "VERCEL_PROJECT_ID": coordinator.PROJECT,
    }.items():
        monkeypatch.setenv(name, value)
    real_run = subprocess.run

    def git_stub(command, *args, **kwargs):
        if command[:2] == ["git", "rev-parse"]:
            return SimpleNamespace(stdout=REVISION + "\n", returncode=0)
        if command[:2] == ["git", "diff"]:
            return SimpleNamespace(returncode=0)
        return real_run(command, *args, **kwargs)

    monkeypatch.setattr(subprocess, "run", git_stub)
    args = SimpleNamespace(candidate=candidate, revision=REVISION, previous_deployment=PRIOR, chat="enabled")
    return args, prepared, publication, sources


def prebuilt(coordinator, release, fingerprints):
    output = Path(coordinator.OUTPUT)
    write(output / "config.json", {"version": 3})
    write(output / "builds.json", {"target": "production"})
    write(Path(".next/BUILD_ID"), b"fixture-build")
    for folder in (Path(".next"), output / "functions/api/chat.func/.next"):
        write(folder / "required-server-files.json", {"config": {"env": {"STATIC_CHAT_PROVIDER": "gemini"}}})
    documents = release.manifest.documents
    paths = [coordinator.RELEASE_PATH, Path("content/sources.yaml"), *(Path(d.source.path) for d in documents)]
    pdfs = {}
    for locale, fingerprint in fingerprints.items():
        home = b'<section id="chat-privacy"><a href="https://ai.google.dev/gemini-api/terms">Google Gemini</a></section>'
        write(Path(f".next/server/app/{locale}.html"), home)
        write(output / f"functions/{locale}.prerender-fallback.html", home)
        bundle = Path(f"content/generated/cv.{locale}.json")
        write(bundle, {})
        paths.append(bundle)
        data = f"%PDF fixture {locale}".encode()
        filename = f"ruy-guerra-cv-{locale}-{'9'*16}.pdf"
        file = output / "static/cv" / filename
        write(file, data)
        pdfs[locale] = dict(locale=locale, filename=filename, url=f"/cv/{filename}", inputHash=fingerprint,
                            byteLength=len(data), artifactSha256=coordinator.sha(file))
        for document in documents:
            route = "cv" if document.source.source_type == "cv" else "courses/synthetic-course"
            html = "".join(f'<section id="{chunk.citation.anchor}"></section>' for chunk in document.chunks)
            write(Path(f".next/server/app/{locale}/{route}.html"), html.encode())
    for path in paths:
        write(output / "functions/api/chat.func" / path, path.read_bytes())
    write(coordinator.PDF_MANIFEST, {"locales": pdfs})


def server(coordinator, monkeypatch, selected, chunks):
    expiry = int((datetime.now(timezone.utc) + timedelta(days=1)).timestamp())
    claims = dict(role="digital_twin_runtime", exp=expiry, iss=ORIGIN+"/auth/v1", aud="authenticated")
    token = "test." + base64.urlsafe_b64encode(json.dumps(claims).encode()).decode().rstrip("=") + ".signature"
    monkeypatch.setenv("SUPABASE_URL", ORIGIN)
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_fixture")
    monkeypatch.setenv("SUPABASE_RUNTIME_TOKEN", token)
    ids = {chunk["chunk_key"]: index for index, chunk in enumerate(chunks)}
    base = f"/v9/projects/{coordinator.PROJECT}"
    state = dict(protected=True, apex=PRIOR, anonymous_denied=True, meta={}, withdrawn=set(), deploys=0)

    def supabase(request, **_):
        def reply(status, value):
            result = io.BytesIO(json.dumps(value).encode())
            result.status = status
            return result
        if not request.get_header("Authorization") or "/document_chunks" in request.full_url:
            return reply(403, {"code": "42501"})
        payload = json.loads(request.data)
        if (payload["corpus_release_id"], payload["embedding_fingerprint"]) != (
            selected["release_id"], selected["embedding_fingerprint"],
        ):
            return reply(400, {"code": "55000"})
        rows = [dict(chunk, chunk_version_id=ids[chunk["chunk_key"]], release_id=selected["release_id"],
                     fingerprint=selected["embedding_fingerprint"], metadata={"chunk": chunk})
                for chunk in chunks if chunk["source_id"] not in state["withdrawn"]
                and all(chunk[key] == value for key, value in payload["filters"].items())]
        return reply(200, rows[:20])

    def vercel(path, **_):
        if path == base:
            return dict(id=coordinator.PROJECT, accountId=coordinator.TEAM, autoExposeSystemEnvs=True,
                        autoAssignCustomDomains=False, ssoProtection={"deploymentType": "all_except_custom_domains"}
                        if state["protected"] else None)
        if path == base + "/domains":
            return {"domains": [dict(name=coordinator.APEX, verified=True)]}
        if path == base + "/env":
            secrets = ("SUPABASE_PUBLISHABLE_KEY", "SUPABASE_RUNTIME_TOKEN", "VOYAGE_API_KEY", "GEMINI_API_KEY",
                       "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "CHAT_IDENTITY_SECRET")
            settings = ("SITE_URL", "SUPABASE_URL", "CHAT_LIMITER_NAMESPACE", "CHAT_LIMITER_EPOCH")
            return {"envs": [dict(key=key, type=kind, id=key, target=["production"])
                             for names, kind in [(secrets, "sensitive"), (settings, "plain")] for key in names]}
        if path.startswith(base + "/env/"):
            return {"value": selected["runtime"][path.rsplit("/", 1)[1]]}
        if path == f"/v4/aliases/{coordinator.APEX}":
            return dict(alias=coordinator.APEX, projectId=coordinator.PROJECT, deploymentId=state["apex"])
        if path.startswith("/v2/deployments/"):
            return {"aliases": [{"alias": coordinator.APEX}] if f"/{PRIOR}/" in path else []}
        if path.startswith("/v13/deployments/"):
            deployment_id = PRIOR if path.endswith(PRIOR) else STAGED
            return dict(id=deployment_id, projectId=coordinator.PROJECT, target="production", readyState="READY",
                        url=URL.removeprefix("https://"), alias=[], meta=state["meta"])
        raise AssertionError(path)

    def anonymous(url):
        if state["anonymous_denied"]:
            raise HTTPError(url, 401, "Protected", {}, None)
        return io.BytesIO(b"public")

    real_check_output = subprocess.check_output

    def upload(command, **kwargs):
        if command[0] != "/fixture/vercel":
            return real_check_output(command, **kwargs)
        assert command[1:6] == ["deploy", "--prebuilt", "--prod", "--skip-domain", "--yes"]
        assert "SUPABASE_RUNTIME_TOKEN" not in kwargs["env"]
        assert "CHAT_DEPLOYMENT_APPROVED=true" in command
        assert (kwargs["cwd"] / coordinator.OUTPUT / "config.json").is_file()
        state["deploys"] += 1
        state["meta"] = dict(command[index+1].split("=", 1) for index, value in enumerate(command) if value == "--meta")
        return URL + "\n"

    monkeypatch.setattr(sys.modules["hosted_release"], "build_opener", lambda *_: SimpleNamespace(open=supabase))
    monkeypatch.setattr(coordinator, "vercel", vercel)
    monkeypatch.setattr(coordinator, "request", anonymous)
    monkeypatch.setattr(coordinator, "check_main", lambda revision: None)
    monkeypatch.setattr(subprocess, "check_output", upload)
    return state


def test_exact_protected_release_and_withdrawal(handoff, coordinator, monkeypatch, tmp_path):
    args, prepared, publication, sources = handoff
    release, selected = coordinator.select_release(args)
    prebuilt(coordinator, release, selected["pdf_input_fingerprints"])
    directory = tmp_path / "verified"
    receipt = coordinator.package(release, selected, directory)
    directory.chmod(0o700)
    (directory / coordinator.ARCHIVE).chmod(0o600)
    state = server(coordinator, monkeypatch, selected, prepared.artifact["chunks"])

    for field, value in [("protected", False), ("apex", "dpl_Other"),
                         ("withdrawn", {"course-synthetic"})]:
        old = state[field]
        state[field] = value
        with pytest.raises(coordinator.VerificationError):
            coordinator.stage(release, selected, directory, tmp_path / field, Path("/fixture/vercel"))
        state[field] = old
        assert state["deploys"] == 0
    assert state["apex"] == PRIOR

    coordinator.stage(release, selected, directory, tmp_path / "stage", Path("/fixture/vercel"))
    staging = coordinator.read_json(directory / "staging.json")
    assert staging["deployment_id"] == STAGED
    assert state["deploys"] == 1 and state["apex"] == PRIOR
    state["anonymous_denied"] = False
    with pytest.raises(coordinator.VerificationError, match="Anonymous"):
        coordinator.check_staged(URL, state["meta"], PRIOR)

    now = datetime.now(timezone.utc)
    routes = ["", "/cv", "/cv/print", "/courses", "/courses/synthetic-course"]
    inventory = RollbackInventory.model_validate(dict(
        version=1, observed_at=now.isoformat(), authority_sha256=publication["admission"]["authority_sha256"],
        receipt_sha256=staging["receipt_sha256"], artifact_sha256=staging["artifact_sha256"],
        revision=REVISION, html_routes=[f"/{locale}{path}" for locale in LOCALES for path in routes],
        surfaces_reviewed=True, deployment_id=STAGED, deployment_url=URL,
        deployment_receipt_sha256=staging["receipt_sha256"], deployment_artifact_sha256=staging["artifact_sha256"],
        vercel_org_id=coordinator.TEAM, vercel_project_id=coordinator.PROJECT, target="production", status="READY",
        action="promote", assigned_aliases=[], protected_hosts=[URL.removeprefix("https://")],
        deployment_verified=True, chat=dict(status="ready", verified=True, release_id=release.release_id,
            embedding_fingerprint=release.manifest.embedding_fingerprint, supabase_url=ORIGIN,
            usable_until=(now+timedelta(days=1)).isoformat()),
    ))
    revisions = {}
    store = SimpleNamespace(source_authority=lambda: sources, revision_authority=lambda: revisions,
                            find_release=lambda _: dict(id=release.release_id,
                                                        manifest=release.manifest.model_dump(exclude_unset=True)),
                            verify_ready=lambda _: None)

    def evaluate(observed):
        return assess_rollback(store, observed, receipt, staging["receipt_sha256"],
                               coordinator.read_json(directory / "pdf-manifest.json"),
                               receipt["pdf_manifest_sha256"], directory / coordinator.ARCHIVE, now=now)

    assert evaluate(inventory)["deployment_id"] == STAGED
    assert evaluate(inventory.model_copy(update={"action": "instant-rollback"}))["status"] == "eligible"
    revisions["course-synthetic"] = {"withdrawal_id": "a"*64, "approved_hashes": []}
    with pytest.raises(IndexingError):
        evaluate(inventory)
    with pytest.raises(IndexingError):
        evaluate(inventory.model_copy(update={"action": "instant-rollback",
                                              "authority_sha256": authority_hash(sources, revisions)}))


@pytest.mark.parametrize(("path", "reason"), [
    ("api/chat.func/.env.example", "a prohibited environment or credential filename"),
    ("[locale]/404.func/.env.production", "a prohibited environment or credential filename"),
    ("api/chat.func/cv-review/synthetic-private.json", "a prohibited path component"),
    ("api/chat.func/indexer.pgpass", "a prohibited path component"),
    ("api/chat.func/release/publication.json", "a prohibited path component"),
])
def test_prebuilt_archive_rejects_prohibited_paths_without_logging_names(coordinator, path, reason):
    bundle = io.BytesIO()
    with tarfile.open(fileobj=bundle, mode="w") as archive:
        archive.addfile(tarfile.TarInfo(f"{coordinator.OUTPUT}/config.json"))
        member = f"{coordinator.OUTPUT}/functions/{path}"
        archive.addfile(tarfile.TarInfo(member))
    bundle.seek(0)
    with tarfile.open(fileobj=bundle, mode="r") as archive:
        with pytest.raises(coordinator.VerificationError) as error:
            coordinator.verify_members(archive, SimpleNamespace(manifest=SimpleNamespace(documents=[])))
    assert str(error.value) == f"Prebuilt archive member #2 has {reason}"


def test_drift_and_artifact_mismatch(handoff, coordinator, monkeypatch, tmp_path):
    args, _, publication, _ = handoff
    release, selected = coordinator.select_release(args)
    for record, key in [(publication["releaseAuthorization"], "candidateId"),
                        (publication["admission"]["binding"], "release_id")]:
        previous = record[key]
        record[key] = "0"*64
        write(coordinator.PUBLICATION, publication)
        with pytest.raises(coordinator.VerificationError):
            coordinator.select_release(args)
        record[key] = previous
    write(coordinator.PUBLICATION, publication)
    path = Path("content/courses/synthetic-course.md")
    before = path.read_bytes()
    path.write_bytes(before + b"\n")
    with pytest.raises(coordinator.VerificationError):
        coordinator.select_release(args)
    path.write_bytes(before)
    prebuilt(coordinator, release, selected["pdf_input_fingerprints"])
    pdf = next((Path(coordinator.OUTPUT) / "static/cv").iterdir())
    before = pdf.read_bytes()
    pdf.write_bytes(b"damaged")
    with pytest.raises(coordinator.VerificationError, match="PDF"):
        coordinator.package(release, selected, tmp_path / "wrong")
    pdf.write_bytes(before)
    directory = tmp_path / "ok"
    coordinator.package(release, selected, directory)
    with (directory / coordinator.ARCHIVE).open("ab") as archive:
        archive.write(b"damaged")
    with pytest.raises(coordinator.VerificationError, match="archived"):
        coordinator.verified_bundle(selected, directory)

    monkeypatch.setenv("GITHUB_EVENT_NAME", "push")
    with pytest.raises(coordinator.VerificationError, match="owner-dispatched"):
        coordinator.select_release(args)
    monkeypatch.setenv("GITHUB_EVENT_NAME", "workflow_dispatch")
    monkeypatch.setenv("GITHUB_TRIGGERING_ACTOR", "fixture")
    with pytest.raises(coordinator.VerificationError, match="owner-dispatched"):
        coordinator.select_release(args)


@pytest.mark.parametrize("pooler_host", [None, "aws-0-eu-central-1.pooler.supabase.com"])
def test_hosted_connector_binds_tls_and_checks_role(tmp_path, monkeypatch, pooler_host):
    from contextlib import nullcontext
    from knowledge import hosted_database as hosted

    directory = tmp_path / "operator"
    directory.mkdir(mode=0o700)
    ca = directory / "database-ca.pem"
    ca.touch(mode=0o600)
    ca.write_bytes(b"synthetic project CA")
    payload = dict(
        version=1, scope="M2-hosted-corpus", project_ref="abcdefghijklmnopqrst",
        login="digital_twin_fixture", ca_sha256=hosted.hashlib.sha256(ca.read_bytes()).hexdigest(),
        server_version_num="170011", vector_version="0.8.7",
    )
    if pooler_host is not None:
        payload["session_pooler_host"] = pooler_host
    receipt_path = directory / "database-receipt.json"
    receipt_path.touch(mode=0o600)
    receipt_path.write_text(json.dumps(payload))
    receipt, receipt_hash = hosted.read_receipt(receipt_path)
    assert receipt_hash == hosted.hashlib.sha256(receipt_path.read_bytes()).hexdigest()
    if pooler_host is None:
        host, user = "db.abcdefghijklmnopqrst.supabase.co", "digital_twin_fixture"
    else:
        host, user = pooler_host, "digital_twin_fixture.abcdefghijklmnopqrst"
    passfile = directory / "indexer.pgpass"
    passfile.touch(mode=0o600)
    passfile.write_text(f"{host}:5432:postgres:{user}:{'a'*64}\n")
    backend_login = "digital_twin_fixture"
    answers = iter([("30s", "3s", "30s"), ("postgres", backend_login, "170011", "0.8.7", None, True),
                    (True,), (True,), (True,)])
    queries = []
    cursor = SimpleNamespace(execute=queries.append, fetchone=lambda: next(answers))
    connection = SimpleNamespace(cursor=lambda: nullcontext(cursor))
    calls = []

    def connect(**kwargs):
        calls.append(kwargs)
        return nullcontext(connection)

    monkeypatch.setattr(hosted.platform, "python_version", lambda: "3.14.5")
    monkeypatch.setattr(hosted.psycopg, "connect", connect)
    monkeypatch.setenv("SUPABASE_URL", receipt.origin)
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "fixture-publishable-key")
    monkeypatch.setenv("SUPABASE_RUNTIME_TOKEN", "fixture-restricted-token")
    with monkeypatch.context() as environment:
        environment.setenv("SUPABASE_URL", "https://other.invalid")
        with pytest.raises(hosted.IsolationError):
            with hosted.connect(receipt, directory, lambda: None, require_admission=True):
                pytest.fail("A runtime origin for a different project must fail")
    with monkeypatch.context() as environment:
        environment.setenv("PGHOST", "other.invalid")
        with pytest.raises(hosted.IsolationError):
            with hosted.connect(receipt, directory, lambda: None, require_admission=True):
                pytest.fail("An ambient SQL connection override must fail")
    with hosted.connect(receipt, directory, lambda: None, require_admission=True) as observed:
        assert observed is connection
    assert queries == [hosted.SESSION_TIMEOUTS, hosted.local.IDENTITY,
                       "set role digital_twin_indexer", hosted.local.PERMISSIONS,
                       hosted.local.ADMISSION_SCHEMA, hosted.local.REVISION_AUTHORITY_SCHEMA]
    assert (calls[0]["host"], calls[0]["port"], calls[0]["user"]) == (host, 5432, user)
    assert calls[0]["sslmode"] == "verify-full" and calls[0]["gssencmode"] == "disable"
    assert calls[0]["sslrootcert"] == str(ca) and calls[0]["require_auth"] == "scram-sha-256"
    assert calls[0]["autocommit"] and calls[0]["prepare_threshold"] is None

    queries.clear()
    answers = iter([("30s", "3s", "30s"), ("postgres", "another_login", "170011", "0.8.7", None, True)])
    with pytest.raises(hosted.IsolationError):
        with hosted.connect(receipt, directory, lambda: None, require_admission=True):
            pytest.fail("A different backend login must fail before SET ROLE")
    assert queries == [hosted.SESSION_TIMEOUTS, hosted.local.IDENTITY]

    passfile.write_text(f"{host}:6543:postgres:{user}:{'a'*64}\n")
    with pytest.raises(hosted.IsolationError):
        with hosted.connect(receipt, directory, lambda: None, require_admission=True):
            pytest.fail("A transaction-pooler passfile must fail before connection")

    passfile.write_text(f"{host}:5432:postgres:{user}.other:{'a'*64}\n")
    with pytest.raises(hosted.IsolationError):
        with hosted.connect(receipt, directory, lambda: None, require_admission=True):
            pytest.fail("A mismatched passfile login must fail before connection")

    passfile.write_text(f"{host}:5432:postgres:{user}:{'a'*64}\n")
    ca.write_bytes(b"unexpected CA")
    with pytest.raises(hosted.IsolationError):
        with hosted.connect(receipt, directory, lambda: None, require_admission=True):
            pytest.fail("A different CA must fail before connection")
    assert len(calls) == 2


@pytest.mark.parametrize("host", [
    "aws-0-eu-central-1.pooler.supabase.com:6543",
    "aws-0-eu-central-1.pooler.supabase.com.example.org",
])
def test_hosted_connector_rejects_non_session_endpoint(host):
    from pydantic import ValidationError
    from knowledge.hosted_database import HostedReceipt

    with pytest.raises(ValidationError):
        HostedReceipt(
            version=1, scope="M2-hosted-corpus", project_ref="abcdefghijklmnopqrst",
            login="digital_twin_fixture", ca_sha256="a"*64, server_version_num="170011",
            vector_version="0.8.7", session_pooler_host=host,
        )


@pytest.mark.parametrize("provider", ["gemini", "openai"])
def test_profile_build_and_packaged_identity(coordinator, provider, tmp_path, monkeypatch):
    profiles = coordinator.profiles
    monkeypatch.chdir(tmp_path)
    other = "openai" if provider == "gemini" else "gemini"
    price = {"version": profiles.MODELS[provider] + "-fixture"}
    profile = dict(previousProvider=other, provider=provider, previousReceipt="d"*64,
                   pricingSha256=content_hash(price))
    release = SimpleNamespace(release_id="a"*64, manifest=SimpleNamespace(embedding_fingerprint="e"*64))
    runtime = coordinator.runtime_settings(release, SimpleNamespace(model_dump=lambda: {}), ORIGIN, "enabled", provider)
    receipt = dict(chat="enabled", candidate_id="b"*64, runtime=runtime, pricing=price, chatProfile=profile,
                   privacyReview=dict(candidateId="b"*64, sha256="c"*64))
    assert profiles.verify_receipt(receipt, profile) == provider
    assert runtime["CHAT_LIMITER_NAMESPACE"] == "digital-twin-production" and runtime["CHAT_LIMITER_EPOCH"] == "v1"
    assert not set(profiles.CREDENTIAL.values()) & runtime.keys()
    for key in ("LLM_PROVIDER", "LLM_CHAT_MODEL", "LLM_SERVICE_TIER", "CHAT_PRIVACY_REVIEWED_PROVIDER"):
        with pytest.raises(coordinator.VerificationError):
            profiles.verify_receipt({**receipt, "runtime": {**runtime, key: "unexpected"}}, profile)
    for change in ({"pricing": {**price, "validUntil": 0}}, {"privacyReview": {}}):
        with pytest.raises(coordinator.VerificationError):
            profiles.verify_receipt({**receipt, **change}, profile)
    assert profiles.verify_previous(receipt, {"releaseChat": other, "releaseReceipt": "d"*64}) == other
    output = Path(coordinator.OUTPUT)
    packed = output / "functions/api/chat.func/.next/required-server-files.json"
    cfg = {"config": {"env": {"STATIC_CHAT_PROVIDER": provider}}}
    for path in (Path(".next/required-server-files.json"), packed):
        write(path, cfg)
    for locale in LOCALES:
        html = f'<section id="chat-privacy"><a href="{profiles.LINKS[provider]}">Policy</a></section>'
        write(Path(f".next/server/app/{locale}.html"), html.encode())
        page = output / f"functions/{locale}.prerender-fallback.html"
        write(page, html.encode())
    profiles.verify_build(receipt, output)
    for bad in ({"STATIC_CHAT_PROVIDER": other}, {"STATIC_CHAT_PROVIDER": provider, "NEXT_PUBLIC_GEMINI_API_KEY": "fixture"}):
        write(packed, {"config": {"env": bad}})
        with pytest.raises(coordinator.VerificationError):
            profiles.verify_build(receipt, output)
    write(packed, cfg)
    write(page, html.replace(profiles.LINKS[provider], profiles.LINKS[other]).encode())
    with pytest.raises(coordinator.VerificationError):
        profiles.verify_build(receipt, output)


@pytest.mark.parametrize("provider", ["openai", "gemini"])
def test_selected_and_rollback_credentials(coordinator, monkeypatch, provider):
    profiles = coordinator.profiles
    settings = {k: "fixture" for k in ("SITE_URL", "SUPABASE_URL", "CHAT_LIMITER_NAMESPACE", "CHAT_LIMITER_EPOCH")}
    receipt = {"runtime": {**settings, **profiles.settings(provider)}}
    secrets = ["SUPABASE_PUBLISHABLE_KEY", "SUPABASE_RUNTIME_TOKEN", "VOYAGE_API_KEY", "UPSTASH_REDIS_REST_URL",
               "UPSTASH_REDIS_REST_TOKEN", "CHAT_IDENTITY_SECRET", profiles.CREDENTIAL[provider]]
    def lookup(path):
        if path == "/project/env":
            return {"envs": [{"key": k, "type": "sensitive" if k in secrets else "plain",
                              "target": ["production"], "id": k} for k in [*settings, *secrets]]}
        return {"value": settings[path.split("/")[-1]]}
    monkeypatch.setattr(coordinator, "vercel", lookup)
    coordinator.check_runtime("/project", receipt)
    with pytest.raises(coordinator.VerificationError):
        coordinator.check_runtime("/project", receipt, providers=set(profiles.MODELS))
    secrets.pop()
    with pytest.raises(coordinator.VerificationError):
        coordinator.check_runtime("/project", receipt)
    secrets.extend(profiles.CREDENTIAL.values())
    coordinator.check_runtime("/project", receipt, providers=set(profiles.MODELS))
    secrets.append("LLM_SERVICE_TIER")
    with pytest.raises(coordinator.VerificationError):
        coordinator.check_runtime("/project", receipt)
