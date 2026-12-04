"""Shared indexing orchestration and the default-deny Stage A rehearsal."""
from pathlib import Path
from typing import Annotated

from pydantic import Field

from .corpus_preparation import plan_embeddings, prepare_corpus, registrations
from .corpus_store import CorpusStore, MemoryCorpusStore
from .embedding_models import DocumentEmbeddings, EmbeddingProvider
from .fake_embeddings import FakeEmbeddingProvider, FakeTransport
from .normalize import canonical_json
from .releases import IndexingError
from .validation import StrictModel


class RunBudget(StrictModel):
    max_input_tokens: Annotated[int, Field(ge=0, le=30000)] = 10000
    max_requests: Annotated[int, Field(ge=0, le=100)] = 4


def sync_current_sources(root, store):
    try:
        entries = registrations(root)[1]
    except Exception:
        # No readable valid authority means no source can retain public approval.
        store.sync_sources([])
        raise IndexingError() from None
    store.sync_sources(entries)


def rehearse_index(root: Path, store: CorpusStore, provider: EmbeddingProvider, budget=None):
    """Exercise lifecycle contracts using only the explicit in-memory test doubles.

    Concrete offline capability restriction is deliberate. Future live wiring is
    separate work/authorization, not an environment toggle on this implementation.
    """
    if (not isinstance(store, MemoryCorpusStore) or type(provider) is not FakeEmbeddingProvider
            or type(provider.transport) is not FakeTransport):
        raise IndexingError()
    return index_corpus(root, store, provider, budget)


def embed_preparation(prepared, provider, plan):
    artifact = prepared.artifact
    vectors = dict(plan.reused_vectors)
    usage = None
    if plan.groups_to_embed:
        new_keys = {c.chunk_key for g in plan.groups_to_embed for c in g.chunks}
        expected = {c['chunk_key']: c for c in artifact['chunks'] if c['chunk_key'] in new_keys}
        result = provider.embed_document_groups(plan.groups_to_embed)
        result = DocumentEmbeddings.model_validate(result.model_dump(exclude_unset=True))
        mapped = {c.chunk.chunk_key: c for c in result.chunks}
        usage = result.usage
        if (result.embedding_fingerprint != prepared.release.manifest.embedding_fingerprint
                or len(mapped) != len(result.chunks) or mapped.keys() != expected.keys()
                or usage.request_count != plan.summary['requests']
                or usage.local_input_tokens != plan.summary['input_tokens']
                or any(canonical_json(mapped[k].chunk.model_dump(exclude_unset=True)) != canonical_json(c)
                       for k, c in expected.items())):
            raise IndexingError()
        vectors.update({k: c.vector for k, c in mapped.items()})
    if vectors.keys() != {c['chunk_key'] for c in artifact['chunks']}:
        raise IndexingError()
    return vectors, usage


def persist_preparation(prepared, store, vectors):
    release = prepared.release
    artifact = prepared.artifact
    group_map = {g['group_key']: g for g in artifact['groups']}
    for revision in artifact['documents']:
        document_id = store.persist_document(revision)
        for chunk in artifact['chunks']:
            if chunk['source_id'] == revision['source_id']:
                store.persist_chunk(document_id, release.manifest.embedding_fingerprint, chunk,
                                    group_map[chunk['group_key']], vectors[chunk['chunk_key']])
        store.add_member(release.release_id, document_id, revision['source_id'])
    store.validate_complete(release)
    prepared.check_current()
    store.mark_ready(release)


def index_corpus(root: Path, store: CorpusStore, provider: EmbeddingProvider, budget=None, *,
                 baseline_release_id=None, check_workload=None):
    """Shared orchestration. Connection/provider construction requires its own gate.

    C0 exposes no live connection factory or CLI mode. This callable alone grants
    no operational authorization; future approved runners supply the capabilities.
    """
    from .postgres_store import CommitOutcomeUnknown
    release_id = None
    created = False
    simulated = isinstance(store, MemoryCorpusStore)
    def outcome(plan, usage=None):
        return dict(mode='offline-rehearsal' if simulated else 'database-indexing', published=not simulated,
                    **({'simulated_status': 'ready'} if simulated else {'release_status': 'ready'}),
                    reused_ready=plan.reuse_ready, release_id=release_id,
                    requests=usage.request_count if usage else 0, workload=plan.summary,
                    provider_usage=usage.model_dump() if usage else None)
    try:
        budget = RunBudget.model_validate({} if budget is None else budget)
        sync_current_sources(root, store)
        prepared = prepare_corpus(root)
        release = prepared.release
        release_id = release.release_id
        plan = plan_embeddings(prepared, provider, store, baseline_release_id=baseline_release_id)
        requests, tokens = plan.summary['requests'], plan.summary['input_tokens']
        if tokens > budget.max_input_tokens or requests > budget.max_requests:
            raise IndexingError()
        if check_workload is not None:
            check_workload(plan.summary)
        prepared.check_current()
        if plan.reuse_ready:
            return outcome(plan)
        vectors, usage = embed_preparation(prepared, provider, plan)
        prepared.check_current()
        store.begin_release(release)
        created = True
        # Independent source commit precedes the evidence transaction, never a
        # savepoint masquerading as revocation durability.
        prepared.check_current()
        sync_current_sources(root, store)
        with store.preparation():
            persist_preparation(prepared, store, vectors)
        return outcome(plan, usage)
    except CommitOutcomeUnknown:
        # Never retry, resynchronize, mark failed, or mask an uncertain COMMIT.
        raise
    except Exception:
        # Revocations are synchronized outside the rolled-back preparation.
        try:
            sync_current_sources(root, store)
        except Exception:
            pass
        if created:
            try:
                store.mark_failed(release_id)
            except Exception:
                pass  # Failure reporting cannot overwrite a previous ready release.
        raise IndexingError() from None
