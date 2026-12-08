"""Offline publication review and separately authorized use of the existing indexer."""
from datetime import datetime, timezone
from decimal import Decimal
import hashlib
import json
import os
import time
from pathlib import Path
from typing import Annotated, Literal

from pydantic import Field

from . import database_harness as db, database_ownership as own, persistent_database as persistent
from .corpus_preparation import plan_embeddings, prepare_corpus
from .embedding_http import StandardHttpsTransport
from .embeddings import VoyageEmbeddingProvider, provider_failure
from .indexer import RunBudget, index_corpus
from .postgres_store import CommitOutcomeUnknown, PostgresCorpusStore, vector_text
from .releases import IndexingError
from .validation import StrictModel

PRICE_URL = 'https://docs.voyageai.com/docs/pricing'
PRICE_CHECKED = '2026-10-23'
NANODOLLARS_PER_TOKEN = 120  # USD 0.12 per million; estimate, not an account quote.


def code_hashes():
    from .local_profile import BOUND_FILES
    names = (*BOUND_FILES, 'services/knowledge/src/knowledge/persistent_database.py',
             'services/knowledge/src/knowledge/real_publication.py', 'scripts/rag-index.mjs')
    return {n: hashlib.sha256((db.ROOT/n).read_bytes()).hexdigest() for n in names}


def review(root, store=None, *, baseline_release_id=None):
    prepared = prepare_corpus(root)
    provider = VoyageEmbeddingProvider()  # Default transport remains disabled.
    planned = plan_embeddings(prepared, provider, store, baseline_release_id=baseline_release_id).summary
    persistent.migration_hashes()
    usd = lambda tokens: format(Decimal(tokens*NANODOLLARS_PER_TOKEN)/Decimal(10**9), 'f')
    return prepared, dict(mode='publication-dry-run', published=False,
        sources=[dict(id=d.source.id, path=d.source.path, source_locale=d.revision.source_locale,
                      source_type=d.source.source_type, visibility=d.source.visibility, status=d.source.status,
                      document_revision=d.revision.document_revision,
                      raw_source_hash=d.revision.raw_source_hash) for d in prepared.release.manifest.documents],
        counts=prepared.release.manifest.counts.model_dump(), expected_release_id=prepared.release.release_id,
        embedding_fingerprint=provider.fingerprint, snapshot_sha256=own.digest(prepared.snapshot),
        embedding=dict(provider='voyage', model=provider.config.model, dimensions=1024, mode='document', **planned),
        cost=dict(currency='USD', price_per_million='0.12', estimate=usd(planned['input_tokens']),
                  conservative_request_envelope=usd(planned['maximum_billable_tokens']),
                  actual_charge=None, account_quota='not-verified', free_credit_assumed=False,
                  published_source=PRICE_URL, checked_on=PRICE_CHECKED),
        target=persistent.target_plan(), blockers=[
            'Owner approval of exact source snapshot and provider processing/retention settings',
            'Owner approval of request/token/cost limits; account quota and billing not verified',
            'Separate persistent database creation/migration execution approval and ownership receipt',
            'Restricted credentials and database identity/permissions must be verified live',
            'Fresh one-use real-publication authorization required'])


class PublicationApproval(StrictModel):
    version: Literal[1]
    scope: Literal['M1-07-real-publication']
    expires_at: str
    execution_nonce: str = Field(pattern=r'^[a-f0-9]{64}$')
    release_id: str = Field(pattern=r'^[a-f0-9]{64}$')
    embedding_fingerprint: str = Field(pattern=r'^[a-f0-9]{64}$')
    snapshot_sha256: str = Field(pattern=r'^[a-f0-9]{64}$')
    target_receipt_sha256: str = Field(pattern=r'^[a-f0-9]{64}$')
    code_sha256: dict[str, str]
    max_input_tokens: Annotated[int, Field(ge=0, le=30000)]
    max_requests: Annotated[int, Field(ge=0, le=100)]
    max_cost_nanodollars: Annotated[int, Field(ge=0, le=1000000000)]
    content_approved: Literal[True]
    provider_processing_approved: Literal[True]
    expense_approved: Literal[True]
    persistent_target_approved: Literal[True]
    publication_approved: Literal[True]


def read_approval(path):
    value = json.loads(own.read_private(Path(path)), object_pairs_hook=own.unique)
    approval = PublicationApproval.model_validate(value)
    # Literal equality alone must not accept integer 1 as an approval.
    if type(value['version']) is not int or any(value[n] is not True for n in value if n.endswith('_approved')):
        raise IndexingError()
    expiry = datetime.fromisoformat(approval.expires_at)
    now = datetime.now(timezone.utc)
    if expiry.tzinfo is None or not now < expiry or (expiry-now).total_seconds() > 3600:
        raise IndexingError()
    return approval


def write_attempt(path, value, *, create=False):
    """Durable single-use intent; ordinary failures never erase uncertain evidence."""
    flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW
    pending = path if create else path.with_suffix('.pending')
    fd = os.open(pending, flags, 0o600)
    with os.fdopen(fd, 'wb') as stream:
        stream.write(own.canonical(value)); stream.flush(); os.fsync(stream.fileno())
    if not create:
        os.replace(pending, path)
    own.sync_directory(path.parent)


class ApprovedTransport:
    def __init__(self, directory, prepared, plan, guard):
        self.directory, self.prepared, self.plan, self.guard = directory, prepared, plan, guard
        self.sent = self.next_batch = self.retried = 0
        self.resume_at = None

    def __repr__(self):
        return 'ApprovedTransport(credentials=redacted)'

    def _send(self, body, limits, pacing):
        if self.resume_at is not None:
            while (remaining := self.resume_at - time.monotonic()) > 0:
                time.sleep(min(remaining, 15))
        self.guard()
        self.prepared.check_current()
        key = own.read_private(self.directory/'voyage.key').decode().strip()
        self.sent += 1
        response = StandardHttpsTransport(api_key=key, allow_live=True).post(body, **limits)
        if pacing:
            self.resume_at = time.monotonic() + pacing['interval_seconds']
            if response.status == 200:
                try:
                    billed = json.loads(response.body)['usage']['total_tokens']
                except (ValueError, KeyError, TypeError):
                    raise IndexingError() from None
                if type(billed) is not int or not 1 <= billed <= pacing['billable_reservation_per_request']:
                    raise IndexingError()
        return response

    def post(self, body, **limits):
        pacing = self.plan.get('voyage_pacing', {})
        if (self.next_batch >= len(self.plan['request_sha256'])
                or hashlib.sha256(body).hexdigest() != self.plan['request_sha256'][self.next_batch]):
            self.guard()
            self.prepared.check_current()
            raise IndexingError()
        self.next_batch += 1  # An uncertain send cannot be replayed by another call to post().
        response = self._send(body, limits, pacing)
        if (response.status == 429 and self.retried < pacing.get('retry_requests', 0)
                and provider_failure(response) == 'rate_limit'):
            delay = response.retry_after_seconds
            if delay is None or 0 <= delay <= 120:
                if delay is not None:
                    self.resume_at = max(self.resume_at, time.monotonic() + delay)
                self.retried += 1  # Consume the reviewed reservation before the retry.
                response = self._send(body, limits, pacing)
        return response

def publish(root, approval_file):
    # No alternate corpus root, environment DSN, implicit key loading or SQL surface.
    if Path(root).resolve() != db.ROOT:
        raise IndexingError()
    db.reject_environment(dict(os.environ))
    approval_file = Path(approval_file)
    approval = read_approval(approval_file)
    prepared, dry = review(root)
    directory = approval_file.parent
    receipt_file = directory/'database-receipt.json'
    receipt, receipt_hash = persistent.read_receipt(receipt_file)
    if (approval.release_id != dry['expected_release_id']
            or approval.embedding_fingerprint != dry['embedding_fingerprint']
            or approval.snapshot_sha256 != dry['snapshot_sha256']
            or approval.target_receipt_sha256 != receipt_hash or approval.code_sha256 != code_hashes()
            or dry['embedding']['input_tokens'] > approval.max_input_tokens
            or dry['embedding']['requests'] > approval.max_requests
            or dry['embedding']['maximum_billable_tokens']*NANODOLLARS_PER_TOKEN > approval.max_cost_nanodollars):
        raise IndexingError()
    attempt = directory/'publication-attempt.json'
    # Any unresolved/previous attempt needs fresh operator review, not an auto retry.
    if attempt.exists() or attempt.with_suffix('.pending').exists():
        raise IndexingError()
    state = dict(version=1, execution_nonce=approval.execution_nonce, release_id=approval.release_id,
                 target_receipt_sha256=receipt_hash, status='intent', automatic_retry=False)
    write_attempt(attempt, state, create=True)
    store = None
    approved_plan = {}

    def guard():
        # Deliberately do NOT block source-revocation synchronization on snapshot
        # changes. The provider and existing preparation/readiness checks handle it.
        if (read_approval(approval_file) != approval or code_hashes() != approval.code_sha256
                or persistent.read_receipt(receipt_file)[1] != receipt_hash
                or (store is not None and store.release is not None and store.release.release_id != approval.release_id)):
            raise IndexingError()

    def check_workload(plan):
        guard()
        prepared.check_current()
        if (plan['release_id'] != approval.release_id
                or plan['embedding_fingerprint'] != approval.embedding_fingerprint
                or plan['maximum_billable_tokens']*NANODOLLARS_PER_TOKEN > approval.max_cost_nanodollars):
            raise IndexingError()
        approved_plan.update(plan)

    try:
        with persistent.connect(receipt, directory, guard) as connection:
            store = PostgresCorpusStore(connection, authorization_check=guard)
            provider = VoyageEmbeddingProvider(transport=ApprovedTransport(directory, prepared, approved_plan, guard))
            result = index_corpus(root, store, provider, RunBudget(max_input_tokens=approval.max_input_tokens,
                                                                 max_requests=approval.max_requests),
                                  check_workload=check_workload)
            if result['release_id'] != approval.release_id:
                raise IndexingError()
            # Reuse the validated bounded read-only lookup; no query-provider call
            # and no runtime retrieval RPC are needed for this publication smoke.
            from .publication_integration import LOOKUP
            selected = prepared.release.manifest.documents[0]
            document = store.find_document(selected.source.id, selected.revision.document_revision)
            chunks = store.find_chunks(document['id'], approval.embedding_fingerprint)
            with connection.cursor() as cursor:
                cursor.execute(LOOKUP, (approval.release_id, approval.embedding_fingerprint,
                                       vector_text(chunks[0]['vector'])))
                found = cursor.fetchall()
            valid_ids = set(store._snapshot(prepared.release).document_chunks)
            if not found or any(str(row['id']) not in valid_ids for row in found):
                raise IndexingError()
            result['queryability_smoke'] = True
            write_attempt(attempt, {**state, 'status': 'ready', 'reused_ready': result['reused_ready']})
            return result
    except CommitOutcomeUnknown:
        write_attempt(attempt, {**state, 'status': 'commit-outcome-unknown', 'reconciliation_required': True})
        raise
    except Exception:
        # Preserve the intent if even sanitized evidence recording fails.
        write_attempt(attempt, {**state, 'status': 'stopped', 'reconciliation_required': True})
        raise IndexingError() from None
