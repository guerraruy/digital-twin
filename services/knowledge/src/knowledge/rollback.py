"""Read-only assessment of one exact retained production deployment."""
from datetime import datetime, timedelta
import hashlib
import os
import re
import stat
import tarfile
from typing import Annotated, Literal
from urllib.parse import urlsplit

from pydantic import Field

from . import database_ownership as own
from .models import Confirmed, Digest, Locale
from .release_admission import authority_hash, verify_admitted_release
from .releases import IndexingError, ReleaseManifest
from .validation import StrictModel


Revision = Annotated[str, Field(pattern=r'^[a-f0-9]{40}$')]
LOCALES = ('en-US', 'it-IT', 'pt-BR')


class DisabledChat(StrictModel):
    status: Literal['disabled']
    verified: Confirmed


class ReadyChat(StrictModel):
    status: Literal['ready']
    release_id: Digest
    embedding_fingerprint: Digest
    supabase_url: str
    usable_until: str
    verified: Confirmed


class RollbackInventory(StrictModel):
    version: Literal[1]
    observed_at: str
    authority_sha256: Digest
    receipt_sha256: Digest
    artifact_sha256: Digest
    revision: Revision
    html_routes: list[str]
    surfaces_reviewed: Confirmed
    deployment_id: Annotated[str, Field(pattern=r'^dpl_[a-zA-Z0-9]+$')]
    deployment_url: str
    deployment_receipt_sha256: Digest
    deployment_artifact_sha256: Digest
    vercel_org_id: Annotated[str, Field(pattern=r'^team_[a-zA-Z0-9]+$')]
    vercel_project_id: Annotated[str, Field(pattern=r'^prj_[a-zA-Z0-9]+$')]
    target: Literal['production']
    status: Literal['READY']
    action: Literal['keep-current', 'promote', 'instant-rollback']
    assigned_aliases: list[str]
    protected_hosts: list[str]
    deployment_verified: Confirmed
    chat: Annotated[DisabledChat | ReadyChat, Field(discriminator='status')]


def hostname(value):
    url = urlsplit(value)
    if not url.hostname or value != 'https://' + url.hostname or not re.fullmatch(
            r'[a-z0-9-]+(?:\.[a-z0-9-]+)+', url.hostname):
        raise IndexingError()
    return url.hostname


def check_deployment(inventory, receipt, now):
    canonical = hostname(receipt['site_url'])
    generated = hostname(inventory.deployment_url)
    protected = set(inventory.protected_hosts)
    aliases = set(inventory.assigned_aliases)
    if (inventory.revision != receipt['revision']
            or inventory.deployment_receipt_sha256 != inventory.receipt_sha256
            or inventory.deployment_artifact_sha256 != inventory.artifact_sha256
            or inventory.vercel_org_id != receipt['vercel_org_id']
            or inventory.vercel_project_id != receipt['vercel_project_id']
            or not generated.endswith('.vercel.app') or generated not in protected
            or any(not hostname('https://' + host).endswith('.vercel.app') for host in protected)
            or len(aliases) != len(inventory.assigned_aliases)
            or (inventory.action == 'keep-current' and aliases - protected != {canonical})
            or (inventory.action == 'promote' and aliases)
            or (inventory.action == 'instant-rollback' and not aliases <= protected)):
        raise IndexingError()
    observed = datetime.fromisoformat(inventory.observed_at)
    if observed.tzinfo is None or not observed <= now < observed + timedelta(minutes=15):
        raise IndexingError()
    deadline = observed + timedelta(minutes=15)
    if isinstance(inventory.chat, ReadyChat):
        chat = inventory.chat
        expires = datetime.fromisoformat(chat.usable_until)
        if (expires.tzinfo is None or expires <= now or chat.release_id != receipt['release_id']
                or chat.embedding_fingerprint != receipt['embedding_fingerprint']
                or chat.supabase_url != receipt['supabase_url']):
            raise IndexingError()
        deadline = min(deadline, expires)
    return deadline


def check_surfaces(release, inventory):
    # Check that the coverage includes the localized professional content
    # routes. The owner attests the remaining routes, payloads and public assets
    # for the same archive and current withdrawal snapshot.
    routes = {'', '/cv', '/cv/print', '/courses'}
    routes.update('/courses/' + doc.source.path.removeprefix('content/courses/').removesuffix('.md')
                  for doc in release.manifest.documents if doc.source.source_type == 'course')
    if not {f'/{locale}{route}' for locale in LOCALES for route in routes} <= set(inventory.html_routes):
        raise IndexingError()


def check_archive(path, artifact_sha256, receipt, release):
    if receipt.get('version') == 2 and (receipt.get('artifact_sha256') != artifact_sha256
                                        or receipt.get('artifact_name') != 'prebuilt.tar.gz'):
        raise IndexingError()
    # Compare the entire prebuilt archive and read the PDF members in place.
    # Never extract or execute files from a retained artifact.
    own.private_directory(path.parent)
    with os.fdopen(os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK), 'rb') as stream:
        info = os.fstat(stream.fileno())
        if (not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid()
                or stat.S_IMODE(info.st_mode) != 0o600 or info.st_nlink != 1
                or hashlib.file_digest(stream, 'sha256').hexdigest() != artifact_sha256):
            raise IndexingError()
        stream.seek(0)
        if set(receipt['pdfs']) != set(LOCALES):
            raise IndexingError()
        expected = {}
        for locale, pdf in receipt['pdfs'].items():
            filename = pdf['filename']
            if (pdf['locale'] != locale or pdf['url'] != '/cv/' + filename
                    or not re.fullmatch(r'ruy-guerra-cv-' + re.escape(locale) + r'-[a-f0-9]{16}\.pdf', filename)):
                raise IndexingError()
            expected['.vercel/output/static/cv/' + filename] = pdf
        with tarfile.open(fileobj=stream, mode='r:gz') as archive:
            files = archive.getmembers()
            manifests = [member for member in files if member.isfile()
                         and member.name.startswith('.vercel/output/functions/')
                         and member.name.endswith('/content/generated/corpus-release.json')]
            for manifest in manifests:
                with archive.extractfile(manifest) as file:
                    data = file.read()
                if hashlib.sha256(data).hexdigest() == receipt['corpus_manifest_sha256']:
                    if ReleaseManifest.model_validate_json(data) != release:
                        raise IndexingError()
                    if receipt.get('version') == 2:
                        source_path = manifest.name.removesuffix('generated/corpus-release.json') + 'sources.yaml'
                        source = archive.getmember(source_path)
                        if not source.isfile():
                            raise IndexingError()
                        with archive.extractfile(source) as file:
                            if hashlib.file_digest(file, 'sha256').hexdigest() != receipt['source_manifest_sha256']:
                                raise IndexingError()
                    break
            else:
                raise IndexingError()
            members = [member for member in files
                       if member.name.startswith('.vercel/output/static/') and member.name.lower().endswith('.pdf')]
            if len(members) != len(expected) or {member.name for member in members} != expected.keys():
                raise IndexingError()
            for member in members:
                pdf = expected[member.name]
                if not member.isfile() or not 0 < member.size == pdf['byteLength']:
                    raise IndexingError()
                with archive.extractfile(member) as file:
                    if hashlib.file_digest(file, 'sha256').hexdigest() != pdf['artifactSha256']:
                        raise IndexingError()
        stream.seek(0)
        if hashlib.file_digest(stream, 'sha256').hexdigest() != artifact_sha256:
            raise IndexingError()


def assess_rollback(store, inventory, receipt, receipt_sha256, pdf_manifest, pdf_manifest_sha256,
                    archive_path, *, now):
    """Evaluate under the admission lock with fresh, owner-bound evidence."""
    digest = authority_hash(store.source_authority(), store.revision_authority())
    if (inventory.authority_sha256 != digest or inventory.receipt_sha256 != receipt_sha256
            or receipt['pdf_manifest_sha256'] != pdf_manifest_sha256
            or receipt['pdfs'] != pdf_manifest['locales']):
        raise IndexingError()
    deadline = check_deployment(inventory, receipt, now)
    if receipt.get('version') == 2:
        expected_chat = 'ready' if receipt['chat'] == 'enabled' else 'disabled'
        if (receipt['chat'] not in ('enabled', 'disabled') or inventory.chat.status != expected_chat
                or receipt['vercel_target'] != inventory.target
                or receipt['pdf_input_fingerprints'] != {locale: entry['inputHash']
                                                         for locale, entry in receipt['pdfs'].items()}):
            raise IndexingError()
        if expected_chat == 'ready':
            pricing_deadline = datetime.fromtimestamp(receipt['pricing']['validUntil'] / 1000, tz=now.tzinfo)
            deadline = min(deadline, pricing_deadline)
            if now >= deadline:
                raise IndexingError()
    row = store.find_release(receipt['release_id'])
    if row is None:
        raise IndexingError()
    release = ReleaseManifest(release_id=row['id'], manifest=row['manifest'])
    if release.manifest.embedding_fingerprint != receipt['embedding_fingerprint']:
        raise IndexingError()
    verify_admitted_release(store, release)
    check_surfaces(release, inventory)
    check_archive(archive_path, inventory.artifact_sha256, receipt, release)
    return dict(status='eligible', action=inventory.action, deployment_id=inventory.deployment_id,
                revision=inventory.revision, artifact_sha256=inventory.artifact_sha256, release_id=release.release_id,
                embedding_fingerprint=release.manifest.embedding_fingerprint, authority_sha256=digest,
                valid_before=deadline.isoformat())
