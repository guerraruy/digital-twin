"""Owner-serialized admission on an already authorized PostgreSQL connection."""
from dataclasses import dataclass

from .corpus_preparation import EmbeddingWorkload, PreparedCorpus, plan_embeddings, registrations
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


def plan_admission(prepared, store, provider, *, candidate_id, reviewed_path):
    """Use the latest admitted corpus as the comparison base, independent of deployment routing."""
    admitted = store.last_admitted_attempt()
    previous = store.find_release(admitted['release_id']) if admitted else store.find_latest_ready_release()
    release = prepared.release
    fingerprint = release.manifest.embedding_fingerprint
    if not previous or previous['status'] != 'ready' or previous['embedding_fingerprint'] != fingerprint:
        raise IndexingError()
    baseline = ReleaseManifest(release_id=previous['id'], manifest=previous['manifest'])
    if baseline.manifest.embedding_fingerprint != fingerprint:
        raise IndexingError()
    before = {d.source.path: d.revision.raw_source_hash for d in baseline.manifest.documents}
    after = {d.source.path: d.revision.raw_source_hash for d in release.manifest.documents}
    authority = store.source_authority()
    known_revoked_paths = {s['source_path'] for s in authority.values() if s['status'] == 'revoked'}
    if any(before.get(path) != after.get(path) for path in before.keys() | after.keys()
           if path != reviewed_path and not (path in known_revoked_paths and path not in after)):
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
            if old['source_path'] != reviewed_path or (entry and entry['status'] != 'revoked'):
                raise IndexingError()
            withdrawals.append(source_id)
    workload = plan_embeddings(prepared, provider, store, baseline_release_id=baseline.release_id)
    prepared.check_current()
    return AdmissionPlan(prepared, workload, AdmissionBinding(
        candidate_id=candidate_id, snapshot_sha256=content_hash(prepared.snapshot), release_id=release.release_id,
        embedding_fingerprint=fingerprint, previous_release_id=baseline.release_id,
        previous_attempt_id=admitted['id'] if admitted else None,
        previous_authority_sha256=content_hash(authority), workload_sha256=content_hash(workload.summary),
        withdrawals=sorted(withdrawals), reuse_ready=workload.reuse_ready))


def handoff(binding, attempt_id):
    return dict(status='ready', attempt_id=attempt_id, **binding.model_dump())


def admit(plan, store, provider, *, attempt_id, authorization_hash, check_current):
    """Call under the admission lock after the exact binding and budget are authorized."""
    binding = plan.binding
    release = plan.prepared.release
    check_current()
    try:
        store.begin_attempt(attempt_id, release.release_id, authorization_hash)
        check_current()
        store.revoke_sources(binding.withdrawals, check_current=check_current)
        vectors, usage = ({}, None) if plan.workload.reuse_ready else embed_preparation(plan.prepared, provider, plan.workload)
        check_current()
        with store.atomic_admission(release, create=not plan.workload.reuse_ready):
            if not plan.workload.reuse_ready:
                store.admit_sources(d.source for d in release.manifest.documents)
                persist_preparation(plan.prepared, store, vectors)
            store.verify_ready(release)
            store.finish_attempt(attempt_id, 'ready')
            check_current()
        store.verify_ready(release)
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
        store.verify_ready(release)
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
                authority_sha256=content_hash(store.source_authority()))
