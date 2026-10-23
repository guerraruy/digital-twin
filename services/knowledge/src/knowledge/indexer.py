"""Shared indexing orchestration and the default-deny Stage A rehearsal."""
from pathlib import Path
from typing import Annotated

from pydantic import Field

from .corpus_preparation import prepare_corpus, registrations
from .corpus_store import CorpusStore, MemoryCorpusStore
from .embedding_models import DocumentEmbeddings, DocumentGroup, EmbeddingProvider
from .embeddings import space_fingerprint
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


def index_corpus(root: Path, store: CorpusStore, provider: EmbeddingProvider, budget=None):
    """Shared orchestration. Connection/provider construction requires its own gate.

    C0 exposes no live connection factory or CLI mode. This callable alone grants
    no operational authorization; future approved runners supply the capabilities.
    """
    from .postgres_store import CommitOutcomeUnknown
    release_id = None
    created = False
    simulated = isinstance(store, MemoryCorpusStore)
    def outcome(reused, requests):
        return dict(mode='offline-rehearsal' if simulated else 'database-indexing', published=not simulated,
                    **({'simulated_status': 'ready'} if simulated else {'release_status': 'ready'}),
                    reused_ready=reused, release_id=release_id, requests=requests)
    try:
        budget = RunBudget.model_validate({} if budget is None else budget)
        sync_current_sources(root, store)
        prepared = prepare_corpus(root)
        release = prepared.release
        release_id = release.release_id
        if (space_fingerprint(provider.space) != release.manifest.embedding_fingerprint
                or provider.fingerprint != release.manifest.embedding_fingerprint):
            raise IndexingError()
        existing = store.find_release(release_id)
        if existing:
            if existing['status'] != 'ready':
                raise IndexingError()
            prepared.check_current()
            store.validate_complete(release)
            return outcome(True, 0)
        artifact = prepared.artifact
        by_key = {c['chunk_key']: c for c in artifact['chunks']}
        groups = [DocumentGroup(group_key=g['group_key'], context_group_hash=g['context_group_hash'],
                                chunks=[by_key[k] for k in g['ordered_chunk_keys']]) for g in artifact['groups']]
        planned = provider._plan([(g.group_key, [c.content for c in g.chunks]) for g in groups])
        tokens = sum(c['token_count'] for c in artifact['chunks'])
        if tokens > budget.max_input_tokens or len(planned) > budget.max_requests:
            raise IndexingError()
        prepared.check_current()  # Immediately before even the fake transmission boundary.
        result = provider.embed_document_groups(groups)
        result = DocumentEmbeddings.model_validate(result.model_dump(exclude_unset=True))
        mapped = {c.chunk.chunk_key: c for c in result.chunks}
        if (result.embedding_fingerprint != release.manifest.embedding_fingerprint
                or len(mapped) != len(result.chunks) or set(mapped) != set(by_key)
                or result.usage.request_count != len(planned) or result.usage.local_input_tokens != tokens
                or any(canonical_json(mapped[k].chunk.model_dump(exclude_unset=True)) != canonical_json(c)
                       for k, c in by_key.items())):
            raise IndexingError()
        prepared.check_current()
        store.begin_release(release)
        created = True
        # Independent source commit precedes the evidence transaction, never a
        # savepoint masquerading as revocation durability.
        prepared.check_current()
        sync_current_sources(root, store)
        with store.preparation():
            group_map = {g['group_key']: g for g in artifact['groups']}
            for revision in artifact['documents']:
                document_id = store.persist_document(revision)
                for c in artifact['chunks']:
                    if c['source_id'] == revision['source_id']:
                        store.persist_chunk(document_id, result.embedding_fingerprint, c,
                                            group_map[c['group_key']], mapped[c['chunk_key']].vector)
                store.add_member(release_id, document_id, revision['source_id'])
            store.validate_complete(release)
            prepared.check_current()
            store.mark_ready(release)
        return outcome(False, result.usage.request_count)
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
