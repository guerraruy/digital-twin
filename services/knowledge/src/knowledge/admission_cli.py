"""Private capabilities for review, admission and fresh reconciliation."""
import re
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
from typing import Annotated, Literal

from pydantic import Field, TypeAdapter

from . import database_harness as db, database_ownership as own, hosted_database
from .corpus_preparation import prepare_corpus, read_input, registrations
from .embedding_models import EmbeddingConfig, PACED_VOYAGE_BATCH_TOKENS, PACED_VOYAGE_TIMEOUT_SECONDS
from .embeddings import VoyageEmbeddingProvider
from .indexer import RunBudget
from .models import Confirmed, Digest, StableId
from .normalize import content_hash
from .postgres_store import PostgresCorpusStore
from .real_publication import ApprovedTransport, NANODOLLARS_PER_TOKEN, code_hashes
from .release_admission import (AdmissionBinding, admit, authority_hash, plan_admission, reconcile,
                                withdraw, workload_request_limits)
from .releases import IndexingError
from .rollback import RollbackInventory, assess_rollback
from .validation import StrictModel


MIGRATION = 'supabase/migrations/20261204000100_release_admission.sql'
WITHDRAWAL_MIGRATION = 'supabase/migrations/20261204000200_revision_withdrawals.sql'
PROJECT_MIGRATION = 'supabase/migrations/20261207000100_curated_projects.sql'
LOCALES = ('en-US', 'it-IT', 'pt-BR')
PROJECT_ROOT = db.ROOT
CUTOVER_FENCE = 'routine-cutover.json'


def check_cutover_fence(directory, mode):
    """Keep local writer operations serialized even if the polling process exits."""
    path = directory / CUTOVER_FENCE
    if path.exists():
        permit, _ = private_json(path)
        if mode == 'admit' or datetime.now(timezone.utc).timestamp() < permit['expires_at']:
            raise IndexingError()


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def private_json(path):
    raw = own.read_private(path)
    return json.loads(raw, object_pairs_hook=own.unique), sha256(raw)


def admission_code_hashes():
    files = (MIGRATION, WITHDRAWAL_MIGRATION, PROJECT_MIGRATION, 'services/knowledge/src/knowledge/sources/projects.py', 'scripts/validate-translations.ts', 'scripts/publication-candidate.ts',
             'services/knowledge/src/knowledge/admission_cli.py',
             'services/knowledge/src/knowledge/release_admission.py',
             'services/knowledge/src/knowledge/rollback.py',
             'services/knowledge/src/knowledge/hosted_database.py')
    return {**code_hashes(), **{file: sha256(read_input(db.ROOT, file)) for file in files}}


class Access(StrictModel):
    version: Literal[1]
    expires_at: str
    target_receipt_sha256: Digest
    code_sha256: dict[str, Digest]


class ReviewAccess(Access):
    scope: Literal['M2-02-admission-review']
    candidate_id: Digest
    allow_fingerprint_transition: bool = False
    paced_voyage: bool = False


class ReleaseAuthorization(Access, RunBudget):
    scope: Literal['M2-02-admit']
    attempt_id: Digest
    binding: AdmissionBinding
    decision_sha256: Digest
    max_cost_nanodollars: Annotated[int, Field(ge=0, le=1000000000)]
    provider_processing_approved: Confirmed
    expense_approved: Confirmed
    allow_fingerprint_transition: bool = False
    paced_voyage: bool = False
    allow_paced_retry: bool = False


class ReconciliationAccess(Access):
    scope: Literal['M2-02-reconcile']
    attempt_id: Digest
    release_id: Digest
    authorization_sha256: Digest


class WithdrawalAccess(Access):
    scope: Literal['M2-03-withdraw']
    kind: Literal['source', 'revision']
    source_id: StableId
    expected_withdrawal_id: Digest | None
    withdrawal_id: Digest
    withdrawal_approved: Confirmed


class RollbackAccess(Access):
    scope: Literal['M2-03-rollback-check']
    inventory_sha256: Digest | None


class Decision(StrictModel):
    candidateId: Digest
    evidence: Annotated[str, Field(min_length=1, max_length=1000, pattern=r'^[^\r\n]+$')]


class Decisions(StrictModel):
    editorialApproval: Decision
    releaseAuthorization: Decision | None


def read_access(path, schema, *, historical=False):
    value, digest = private_json(path)
    grant = schema.model_validate(value)
    expiry = datetime.fromisoformat(grant.expires_at)
    now = datetime.now(timezone.utc)
    if type(value['version']) is not int or expiry.tzinfo is None or (
            not historical and not now < expiry <= now + timedelta(hours=1)):
        raise IndexingError()
    if schema is ReleaseAuthorization and not {'max_requests', 'max_input_tokens'} <= value.keys():
        raise IndexingError()
    return grant, digest


@dataclass(frozen=True, repr=False)
class EditorialInputs:
    root: Path
    directory: Path
    candidate_sha256: str
    decision_sha256: str
    reviewed_paths: tuple[str, ...]
    file_hashes: dict[str, str]

    def check_current(self):
        if (private_json(self.directory/'candidate.json')[1] != self.candidate_sha256
                or private_json(self.directory/'decision.json')[1] != self.decision_sha256
                or any(sha256(read_input(self.root, path)) != digest for path, digest in self.file_hashes.items())):
            raise IndexingError()


def voyage_config(paced):
    if paced:
        return EmbeddingConfig(max_request_tokens=PACED_VOYAGE_BATCH_TOKENS,
                               timeout_seconds=PACED_VOYAGE_TIMEOUT_SECONDS)
    return EmbeddingConfig()


def translation_inputs(root):
    # Use the same production checks and PDF input identity as the website.
    node = shutil.which('node')
    if node is None:
        raise IndexingError()
    result = subprocess.run([node, '--experimental-strip-types', 'scripts/validate-translations.ts', '--release-inputs'],
                            cwd=root, env={'PATH': os.defpath, 'LANG': 'C'}, capture_output=True, timeout=30, check=True)
    return json.loads(result.stdout, object_pairs_hook=own.unique)


def editorial_inputs(root, directory, candidate_id, *, approved_for_release):
    candidate, candidate_hash = private_json(directory/'candidate.json')
    records, decision_hash = private_json(directory/'decision.json')
    records = Decisions.model_validate(records)
    content = candidate['content']
    if (candidate['id'] != candidate_id or content_hash(content) != candidate_id
            or content['synthetic'] is not False or type(content['canonicalJsonVersion']) is not int
            or content['canonicalJsonVersion'] != 1 or records.editorialApproval.candidateId != candidate_id
            or not records.editorialApproval.evidence.strip()
            or (approved_for_release and records.releaseAuthorization is None)
            or (records.releaseAuthorization and (records.releaseAuthorization.candidateId != candidate_id
                                                  or not records.releaseAuthorization.evidence.strip()))):
        raise IndexingError()

    hashes = {'content/sources.yaml': content['manifestSha256']}
    for locale in LOCALES:
        path = f'content/generated/cv.{locale}.json'
        hashes[path] = sha256(read_input(root, path))
    translations = translation_inputs(root)
    combined = content['domain'] == 'combined-editorial-candidate-v1'
    members = content['members'] if combined else [candidate]
    if combined:
        if len(members) < 2 or content['cvPdfFingerprints'] != {b['locale']: b['pdfFingerprint'] for b in translations['locales']}:
            raise IndexingError()
        pdf_manifest = 'release/pdfs/pdf-manifest.json'
        hashes[pdf_manifest] = content['pdfManifestSha256']
        pdfs = json.loads(read_input(root, pdf_manifest), object_pairs_hook=own.unique)
        if set(pdfs['locales']) != set(LOCALES):
            raise IndexingError()
        for pdf in pdfs['locales'].values():
            name = pdf['filename']
            if not re.fullmatch(r'[A-Za-z0-9-]+\.pdf', name):
                raise IndexingError()
            hashes['release/pdfs/' + name] = pdf['artifactSha256']
    reviewed_paths = []
    for member in members:
        source = member['content']
        if content_hash(source) != member['id'] or source['synthetic'] is not False:
            raise IndexingError()
        for path, digest in source['presentation'].items():
            if path in hashes and hashes[path] != digest:
                raise IndexingError()
            hashes[path] = digest
        if source['domain'] == 'cv-editorial-candidate-v1':
            reviewed_path = 'content/cv.md'
            expected = [dict(locale=b['locale'], translationHash=b['translationHash'], fallback=[])
                        for b in translations['locales']]
            if (sorted(source['locales'], key=lambda b: b['locale']) != sorted(expected, key=lambda b: b['locale'])
                    or source['printTemplateVersion'] != translations['printTemplateVersion']):
                raise IndexingError()
        elif source['domain'] in {'course-editorial-candidate-v1', 'project-editorial-candidate-v1'}:
            slug = TypeAdapter(StableId).validate_python(source['slug'], strict=True)
            folder = 'projects' if source['domain'] == 'project-editorial-candidate-v1' else 'courses'
            reviewed_path = f'content/{folder}/{slug}.md'
            if folder == 'projects':
                for file, digest in source['assets'].items():
                    if not re.fullmatch(rf'content/projects/{slug}/[a-z][a-z0-9]*(?:-[a-z0-9]+)*\.(?:png|jpg|webp)', file):
                        raise IndexingError()
                    hashes[file] = digest
            if (not combined and source['cvPdfFingerprints'] !=
                    {b['locale']: b['pdfFingerprint'] for b in translations['locales']}):
                raise IndexingError()
        else:
            raise IndexingError()
        if reviewed_path in reviewed_paths:
            raise IndexingError()
        reviewed_paths.append(reviewed_path)
        if source['sourceSha256'] is not None:
            hashes[reviewed_path] = source['sourceSha256']
        elif (combined or reviewed_path == 'content/cv.md'
              or any(e['path'] == reviewed_path and e['status'] != 'revoked' for e in registrations(root)[1])):
            raise IndexingError()
    inputs = EditorialInputs(root, directory, candidate_hash, decision_hash, tuple(reviewed_paths), hashes)
    inputs.check_current()
    return inputs


def run(root, access_file, mode, *, publication_workspace=None, prepared=None,
        credential_directory=None, publication_guard=None):
    if root.resolve() != PROJECT_ROOT and (
            publication_workspace is None or mode not in {'admit', 'reconcile'}):
        raise IndexingError()
    if publication_workspace is None:
        db.reject_environment(dict(os.environ))
    # The target-bound connector validates the coordinator's environment,
    # including the segregated gateway-only inputs, before it connects.
    access_file = Path(access_file)
    directory = access_file.parent
    editorial_directory = publication_workspace or directory
    credentials = credential_directory or directory
    schema = {'admission-review': ReviewAccess, 'admit': ReleaseAuthorization, 'reconcile': ReconciliationAccess,
              'withdraw': WithdrawalAccess, 'rollback-check': RollbackAccess}[mode]
    access, access_hash = read_access(access_file, schema)
    receipt_file = credentials/'database-receipt.json'
    receipt, receipt_hash = hosted_database.read_receipt(receipt_file)

    def guard():
        if publication_guard is not None:
            publication_guard()
        if (read_access(access_file, schema)[1] != access_hash or access.target_receipt_sha256 != receipt_hash
                or hosted_database.read_receipt(receipt_file)[1] != receipt_hash or access.code_sha256 != admission_code_hashes()):
            raise IndexingError()

    if mode == 'reconcile':
        original, original_hash = read_access(directory/'admission.json', ReleaseAuthorization, historical=True)
        if (original_hash != access.authorization_sha256 or original.attempt_id != access.attempt_id
                or original.binding.release_id != access.release_id or original.target_receipt_sha256 != receipt_hash):
            raise IndexingError()
    elif mode == 'admit' and access_file.name != 'admission.json':
        raise IndexingError()

    def ready_output(result, decision_hash):
        if result['status'] != 'ready':
            return result
        return {**result, 'decision_sha256': decision_hash, 'target_receipt_sha256': receipt_hash,
                'supabase_url': getattr(receipt, 'origin', None),
                'authority_sha256': authority_hash(store.source_authority(), store.revision_authority())}

    with hosted_database.connect(receipt, credentials, guard, require_admission=True) as connection:
        store = PostgresCorpusStore(connection, authorization_check=guard)
        with store.admission_lock():
            if mode in {'admit', 'withdraw'}:
                check_cutover_fence(credentials, mode)
            if mode == 'withdraw':
                return withdraw(store, source_id=access.source_id, kind=access.kind,
                                expected_withdrawal_id=access.expected_withdrawal_id,
                                withdrawal_id=access.withdrawal_id, check_current=guard)
            if mode == 'rollback-check':
                return rollback_check(store, directory, access.inventory_sha256, guard,
                                      supabase_url=getattr(receipt, 'origin', None))
            if mode == 'reconcile':
                def verified_release():
                    inputs = editorial_inputs(root, editorial_directory, original.binding.candidate_id, approved_for_release=True)
                    selected = prepared or prepare_corpus(root)
                    if (inputs.decision_sha256 != original.decision_sha256
                            or content_hash(selected.snapshot) != original.binding.snapshot_sha256):
                        raise IndexingError()

                    def check_current():
                        guard()
                        inputs.check_current()
                        selected.check_current()

                    return selected.release, check_current

                return ready_output(reconcile(store, original.binding, attempt_id=access.attempt_id,
                                 authorization_hash=original_hash, verified_release=verified_release), original.decision_sha256)

            candidate_id = access.candidate_id if mode == 'admission-review' else access.binding.candidate_id
            inputs = editorial_inputs(root, editorial_directory, candidate_id, approved_for_release=mode == 'admit')
            prepared = prepared or prepare_corpus(root)
            config = voyage_config(access.paced_voyage)
            plan = plan_admission(prepared, store, VoyageEmbeddingProvider(config), candidate_id=candidate_id,
                                  reviewed_paths=inputs.reviewed_paths, allow_fingerprint_transition=access.allow_fingerprint_transition,
                                  paced_voyage=access.paced_voyage,
                                  allow_paced_retry=(mode == 'admit' and access.allow_paced_retry
                                                     and publication_workspace is not None))
            workload = plan.workload.summary

            def check_current():
                guard()
                inputs.check_current()
                prepared.check_current()

            check_current()
            max_cost = workload['maximum_billable_tokens'] * NANODOLLARS_PER_TOKEN
            if mode == 'admission-review':
                return dict(binding=plan.binding.model_dump(), workload=workload,
                            maximum_cost_nanodollars=max_cost, target_receipt_sha256=receipt_hash,
                            code_sha256=access.code_sha256)
            requests, input_tokens = workload_request_limits(workload)
            if (plan.binding != access.binding or inputs.decision_sha256 != access.decision_sha256
                    or requests > access.max_requests or input_tokens > access.max_input_tokens
                    or max_cost > access.max_cost_nanodollars):
                raise IndexingError()
            transport = ApprovedTransport(credentials, prepared, workload, check_current)
            provider = VoyageEmbeddingProvider(config, transport=transport)
            result = admit(
                plan, store, provider, attempt_id=access.attempt_id, authorization_hash=access_hash,
                reviewed_paths=inputs.reviewed_paths, check_current=check_current,
            )
            if transport.retried:
                result['provider_usage'].update(
                    request_count=transport.sent, retry_requests=transport.retried,
                    uncertain_billable_tokens=transport.retried * workload['voyage_pacing']['billable_reservation_per_request'],
                )
            return ready_output(result, inputs.decision_sha256)


def rollback_check(store, directory, inventory_sha256, guard, *, supabase_url=None):
    if inventory_sha256 is None:
        sources = store.source_authority()
        revisions = store.revision_authority()
        return dict(authority_sha256=authority_hash(sources, revisions),
                    withdrawn_sources=sorted(sid for sid, source in sources.items() if source['status'] == 'revoked'),
                    revision_authority=revisions)
    evidence, digest = private_json(directory/'rollback-inventory.json')
    if digest != inventory_sha256:
        raise IndexingError()
    inventory = RollbackInventory.model_validate(evidence)
    receipt, receipt_hash = private_json(directory/'release.json')
    if supabase_url is not None and receipt['supabase_url'] != supabase_url:
        raise IndexingError()
    staging_hash = None
    if receipt.get('version') == 2:
        staging, staging_hash = private_json(directory/'staging.json')
        if ((staging['deployment_id'], staging['deployment_url'], staging['receipt_sha256'],
             staging['artifact_sha256'], staging['previous_deployment_id'])
                != (inventory.deployment_id, inventory.deployment_url, receipt_hash,
                    inventory.artifact_sha256, receipt['previous_deployment_id'])):
            raise IndexingError()
    pdfs, pdf_hash = private_json(directory/'pdf-manifest.json')
    result = assess_rollback(store, inventory, receipt, receipt_hash, pdfs, pdf_hash, directory/'prebuilt.tar.gz',
                             now=datetime.now(timezone.utc))
    guard()
    if (private_json(directory/'rollback-inventory.json')[1] != digest
            or private_json(directory/'release.json')[1] != receipt_hash
            or private_json(directory/'pdf-manifest.json')[1] != pdf_hash
            or (staging_hash is not None and private_json(directory/'staging.json')[1] != staging_hash)
            or datetime.now(timezone.utc) >= datetime.fromisoformat(result['valid_before'])):
        raise IndexingError()
    return result
