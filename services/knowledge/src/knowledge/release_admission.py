"""Owner-serialized admission on an already authorized PostgreSQL connection."""
from dataclasses import dataclass

from .corpus_preparation import EmbeddingWorkload, PreparedCorpus, plan_embeddings, registrations
from .embedding_models import (PACED_VOYAGE_BATCH_TOKENS, PACED_VOYAGE_BILLABLE_RESERVATION,
                               PACED_VOYAGE_INTERVAL_SECONDS, PACED_VOYAGE_TIMEOUT_SECONDS)
from .indexer import embed_preparation, persist_preparation
from .models import Digest, StableId
from .normalize import content_hash
from .postgres_store import CommitOutcomeUnknown
from .releases import IndexingError, ReleaseManifest
from .validation import StrictModel


class AdmissionBinding(StrictModel):
    candidate_id: Digest
    snapshot_sha256: Digest
    release_id: Digest
    embedding_fingerprint: Digest
    previous_release_id: Digest
    previous_attempt_id: Digest | None
    previous_authority_sha256: Digest
    workload_sha256: Digest
    withdrawals: list[StableId]
    reuse_ready: bool


@dataclass(frozen=True, repr=False)
class AdmissionPlan:
    prepared: PreparedCorpus
    workload: EmbeddingWorkload
    binding: AdmissionBinding


def authority_hash(sources, revisions):
    return content_hash(dict(sources=sources, revision_authority=revisions))


def withdraw(store, *, source_id, kind, expected_withdrawal_id, withdrawal_id, check_current):
    """Apply an explicit owner action independently of any admission attempt."""
    check_current()
    source = store.source_authority().get(source_id)
    previous = store.revision_authority().get(source_id, {}).get('withdrawal_id')
    if (source is None or (source['visibility'], source['status']) != ('public', 'approved')
            or previous != expected_withdrawal_id):
        raise IndexingError()
    if kind == 'source':
        store.revoke_sources([source_id], check_current=check_current)
    elif kind == 'revision':
        store.withdraw_revisions(source_id, withdrawal_id, check_current=check_current)
    else:
        raise IndexingError()
    return dict(status='withdrawn', source_id=source_id, kind=kind, withdrawal_id=withdrawal_id,
                authority_sha256=authority_hash(store.source_authority(), store.revision_authority()))


def new_revision_approvals(release, store, revisions, *, reviewed_paths):
    approvals = []
    for document in release.manifest.documents:
        source_id = document.source.id
        authority = revisions.get(source_id)
        raw_hash = document.revision.raw_source_hash
        if authority is None or raw_hash in authority['approved_hashes']:
            continue
        if document.source.path not in reviewed_paths or store.has_retained_source_hash(source_id, raw_hash):
            raise IndexingError()
        approvals.append((source_id, authority['withdrawal_id'], raw_hash))
    return approvals


def verify_admitted_release(store, release):
    # A ready release remains immutable. Read-back for admission or routing
    # additionally requires every exact member to still be eligible.
    revisions = store.revision_authority()
    for document in release.manifest.documents:
        authority = revisions.get(document.source.id)
        if authority is not None and document.revision.raw_source_hash not in authority['approved_hashes']:
            raise IndexingError()
    store.verify_ready(release)


def plan_admission(prepared, store, provider, *, candidate_id, reviewed_paths, allow_fingerprint_transition=False,
                   paced_voyage=False, allow_paced_retry=False):
    """Use the latest admitted corpus as the comparison base, independent of deployment routing."""
    admitted = store.last_admitted_attempt()
    previous = store.find_release(admitted['release_id']) if admitted else store.find_latest_ready_release()
    release = prepared.release
    fingerprint = release.manifest.embedding_fingerprint
    if not previous or previous['status'] != 'ready':
        raise IndexingError()
    baseline = ReleaseManifest(release_id=previous['id'], manifest=previous['manifest'])
    previous_fingerprint = baseline.manifest.embedding_fingerprint
    transition = previous_fingerprint != fingerprint
    if previous['embedding_fingerprint'] != previous_fingerprint or (transition and not allow_fingerprint_transition):
        raise IndexingError()
    before = {d.source.path: d.revision.raw_source_hash for d in baseline.manifest.documents}
    after = {d.source.path: d.revision.raw_source_hash for d in release.manifest.documents}
    authority = store.source_authority()
    revisions = store.revision_authority()
    known_revoked_paths = {s['source_path'] for s in authority.values() if s['status'] == 'revoked'}
    if any(before.get(path) != after.get(path) for path in before.keys() | after.keys()
           if path not in reviewed_paths and not (path in known_revoked_paths and path not in after)):
        raise IndexingError()

    selected = {d.source.id: d.source for d in release.manifest.documents}
    withdrawals = []
    proposed = {s['id']: s for s in registrations(prepared.root)[1]}
    for source_id, old in authority.items():
        entry = proposed.get(source_id)
        if entry and (entry['source_type'], entry['path']) != (old['kind'], old['source_path']):
            raise IndexingError()
        if source_id in selected and old['status'] == 'revoked':
            raise IndexingError()
        if ((old['visibility'], old['status']) == ('public', 'approved') and source_id not in selected):
            if old['source_path'] not in reviewed_paths or (entry and entry['status'] != 'revoked'):
                raise IndexingError()
            withdrawals.append(source_id)
    new_revision_approvals(release, store, revisions, reviewed_paths=reviewed_paths)
    workload = plan_embeddings(prepared, provider, store, baseline_release_id=baseline.release_id)
    if transition:
        # Plan from the admitted baseline, never by vector dimension alone.
        # An exact, already ready target may be reused after full verification.
        if not workload.reuse_ready and (workload.reused_vectors or workload.summary['recompute_vectors'] != release.manifest.counts.chunks):
            raise IndexingError()
        workload.summary['fingerprint_transition'] = dict(previous=previous_fingerprint, target=fingerprint)
    if paced_voyage:
        if (provider.config.max_request_tokens, provider.config.timeout_seconds) != (
                PACED_VOYAGE_BATCH_TOKENS, PACED_VOYAGE_TIMEOUT_SECONDS):
            raise IndexingError()
        requests = workload.summary['requests']
        retry_requests = int(allow_paced_retry and 0 < requests < 3)
        workload.summary['voyage_pacing'] = dict(
            batch_input_tokens=PACED_VOYAGE_BATCH_TOKENS,
            billable_reservation_per_request=PACED_VOYAGE_BILLABLE_RESERVATION,
            interval_seconds=PACED_VOYAGE_INTERVAL_SECONDS,
            timeout_seconds=PACED_VOYAGE_TIMEOUT_SECONDS,
        )
        if allow_paced_retry:
            workload.summary['voyage_pacing']['retry_requests'] = retry_requests
        workload.summary['maximum_billable_tokens'] = (
            (requests + retry_requests) * PACED_VOYAGE_BILLABLE_RESERVATION)
    prepared.check_current()
    return AdmissionPlan(prepared, workload, AdmissionBinding(
        candidate_id=candidate_id, snapshot_sha256=content_hash(prepared.snapshot), release_id=release.release_id,
        embedding_fingerprint=fingerprint, previous_release_id=baseline.release_id,
        previous_attempt_id=admitted['id'] if admitted else None,
        previous_authority_sha256=authority_hash(authority, revisions), workload_sha256=content_hash(workload.summary),
        withdrawals=sorted(withdrawals), reuse_ready=workload.reuse_ready))


def workload_request_limits(workload):
    pacing = workload.get('voyage_pacing', {})
    retries = pacing.get('retry_requests', 0)
    return (workload['requests'] + retries,
            workload['input_tokens'] + retries * pacing.get('batch_input_tokens', 0))


def handoff(binding, attempt_id):
    return dict(status='ready', attempt_id=attempt_id, **binding.model_dump())


def admit(plan, store, provider, *, attempt_id, authorization_hash, reviewed_paths, check_current):
    """Call under the admission lock after the exact binding and budget are authorized."""
    binding = plan.binding
    release = plan.prepared.release
    check_current()
    revisions = store.revision_authority()
    if binding.previous_authority_sha256 != authority_hash(store.source_authority(), revisions):
        raise IndexingError()
    approvals = new_revision_approvals(release, store, revisions, reviewed_paths=reviewed_paths)
    try:
        store.begin_attempt(attempt_id, release.release_id, authorization_hash)
        check_current()
        store.revoke_sources(binding.withdrawals, check_current=check_current)
        vectors, usage = ({}, None) if plan.workload.reuse_ready else embed_preparation(plan.prepared, provider, plan.workload)
        check_current()
        with store.atomic_admission(release, create=not plan.workload.reuse_ready):
            if not plan.workload.reuse_ready:
                store.admit_sources(d.source for d in release.manifest.documents)
                store.approve_source_revisions(approvals)
                persist_preparation(plan.prepared, store, vectors)
            verify_admitted_release(store, release)
            store.finish_attempt(attempt_id, 'ready')
            check_current()
        verify_admitted_release(store, release)
        if store.find_attempt(attempt_id)['status'] != 'ready':
            raise IndexingError()
        check_current()
        store.confirm_admission_readback(attempt_id)
        check_current()
    except CommitOutcomeUnknown as error:
        error.release_id = release.release_id
        error.attempt_id = attempt_id
        raise
    return {**handoff(binding, attempt_id),
            'provider_usage': usage.model_dump() if usage else None}


def reconcile(store, binding, *, attempt_id, authorization_hash, verified_release):
    """Read exact durable evidence under the same lock, without any embedding capability."""
    attempt = store.find_attempt(attempt_id)
    target = store.find_release(binding.release_id)
    if attempt is None:
        return dict(status='not-started', attempt_id=attempt_id, release_id=binding.release_id)
    if (attempt['release_id'], attempt['authorization_sha256']) != (binding.release_id, authorization_hash):
        raise IndexingError()
    if attempt['status'] == 'ready':
        if (store.last_admitted_attempt() != dict(id=attempt_id, release_id=binding.release_id)
                or not target or target['status'] != 'ready'
                or target['embedding_fingerprint'] != binding.embedding_fingerprint):
            raise IndexingError()
        persisted = ReleaseManifest(release_id=target['id'], manifest=target['manifest'])
        if persisted.manifest.embedding_fingerprint != binding.embedding_fingerprint:
            raise IndexingError()
        if not attempt['read_back']:
            try:
                store.confirm_admission_readback(attempt_id)
            except CommitOutcomeUnknown as error:
                error.release_id = binding.release_id
                error.attempt_id = attempt_id
                raise
        release, check_current = verified_release()
        if release != persisted:
            raise IndexingError()
        verify_admitted_release(store, release)
        check_current()
        return handoff(binding, attempt_id)
    if attempt['status'] == 'pending':
        if (binding.reuse_ready and (target is None or target['status'] != 'ready')) or (
                not binding.reuse_ready and target is not None):
            raise IndexingError()
        try:
            store.close_unadmitted_attempt(attempt_id)
        except CommitOutcomeUnknown as error:
            error.release_id = binding.release_id
            error.attempt_id = attempt_id
            raise
    return dict(status='not-admitted', attempt_id=attempt_id, release_id=binding.release_id,
                authority_sha256=authority_hash(store.source_authority(), store.revision_authority()))
