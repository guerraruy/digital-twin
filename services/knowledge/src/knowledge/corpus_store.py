"""Five-table persistence boundary and an explicitly simulated transactional store."""
from contextlib import contextmanager
from copy import deepcopy
from typing import ContextManager, Protocol
from uuid import uuid4

from .chunking import digest
from .releases import IndexingError, ReleaseManifest
from .storage_contract import StoredChunk, StoredDocument, validate_storage_fixture


class CorpusStore(Protocol):
    """Future SQL implementation requires separate H5 and publication authority.

    sync_sources commits independently. preparation must roll back all new evidence
    and memberships on error. Ready evidence is immutable. No DELETE operation.
    """

    def sync_sources(self, entries: list[dict]) -> None: ...
    def find_document(self, source_id: str, revision: str) -> dict | None: ...
    def find_chunks(self, document_id: str, fingerprint: str) -> list[dict]: ...
    def find_release(self, release_id: str) -> dict | None: ...
    def find_latest_ready_release(self) -> dict | None: ...
    def find_members(self, release_id: str) -> list[dict]: ...
    def begin_release(self, release: ReleaseManifest) -> None: ...
    def preparation(self) -> ContextManager[None]: ...
    def persist_document(self, revision: dict) -> str: ...
    def persist_chunk(self, document_id: str, fingerprint: str, chunk: dict, group: dict, vector: list) -> str: ...
    def add_member(self, release_id: str, document_id: str, source_id: str) -> None: ...
    def validate_complete(self, release: ReleaseManifest) -> None: ...
    def mark_ready(self, release: ReleaseManifest) -> None: ...
    def mark_failed(self, release_id: str) -> None: ...


class MemoryCorpusStore:
    """Test double only. Dictionary rollback is not proof of PostgreSQL semantics."""

    def __init__(self):
        self.sources = {}
        self.documents = {}
        self.document_chunks = {}
        self.corpus_releases = {}
        self.corpus_release_documents = []

    def sync_sources(self, entries):
        updated = deepcopy(self.sources)
        active = {e['id'] for e in entries}
        for sid in set(updated) - active:
            updated[sid]['status'] = 'revoked'
        for entry in entries:
            old = updated.get(entry['id'])
            if old and (old['path'], old['source_type']) != (entry['path'], entry['source_type']):
                raise IndexingError()
            updated[entry['id']] = deepcopy(entry)
        self.sources = updated

    def find_document(self, source_id, revision):
        return next((deepcopy(d) for d in self.documents.values()
                     if (d['revision']['source_id'], d['revision']['document_revision']) == (source_id, revision)), None)

    def find_chunks(self, document_id, fingerprint):
        return deepcopy([c for c in self.document_chunks.values()
                         if (c['document_id'], c['embedding_fingerprint']) == (document_id, fingerprint)])

    def find_release(self, release_id):
        return deepcopy(self.corpus_releases.get(release_id))

    def find_latest_ready_release(self):
        return next((deepcopy(r) for r in reversed(self.corpus_releases.values()) if r['status'] == 'ready'), None)

    def find_members(self, release_id):
        return deepcopy([m for m in self.corpus_release_documents if m['corpus_release_id'] == release_id])

    def begin_release(self, release):
        if release.release_id in self.corpus_releases:
            raise IndexingError()  # No automatic retry/recovery of failed preparations.
        self.corpus_releases[release.release_id] = dict(id=release.release_id, status='indexing',
            embedding_fingerprint=release.manifest.embedding_fingerprint,
            manifest=release.manifest.model_dump(exclude_unset=True))

    @contextmanager
    def preparation(self):
        names = ('documents', 'document_chunks', 'corpus_releases', 'corpus_release_documents')
        before = {name: deepcopy(getattr(self, name)) for name in names}
        try:
            yield
        except BaseException:
            for name, value in before.items():
                setattr(self, name, value)
            raise

    def persist_document(self, revision):
        source = self.sources.get(revision['source_id'])
        if (not source or source['visibility'] != 'public' or source['status'] != 'approved'
                or source['path'] != revision['source_path'] or source['source_type'] != revision['source_type']):
            raise IndexingError()
        existing = self.find_document(revision['source_id'], revision['document_revision'])
        if existing:
            if existing['revision'] != revision:
                raise IndexingError()
            return existing['id']
        row = StoredDocument(id=str(uuid4()), revision=revision).model_dump(exclude_unset=True)
        self.documents[row['id']] = row
        return row['id']

    def persist_chunk(self, document_id, fingerprint, chunk, group, vector):
        document = self.documents[document_id]['revision']
        source = self.sources[document['source_id']]
        if (source['visibility'] != 'public' or source['status'] != 'approved'
                or any(chunk[k] != document[k] for k in ('source_id', 'source_type', 'source_path',
                       'source_locale', 'document_revision', 'document_content_hash', 'raw_source_hash'))):
            raise IndexingError()
        row = StoredChunk(id=str(uuid4()), document_id=document_id, embedding_fingerprint=fingerprint,
                          chunk=chunk, context_group=group, vector=vector).model_dump(exclude_unset=True)
        existing = next((c for c in self.find_chunks(document_id, fingerprint)
                         if c['chunk']['chunk_key'] == chunk['chunk_key']), None)
        if existing:
            # Compare immutable evidence; fresh model-alias vectors need not match.
            if any(existing[k] != row[k] for k in ('document_id', 'embedding_fingerprint', 'chunk', 'context_group')):
                raise IndexingError()
            return existing['id']
        if any(m['document_id'] == document_id and self.corpus_releases[m['corpus_release_id']]['status'] == 'ready'
               and self.corpus_releases[m['corpus_release_id']]['embedding_fingerprint'] == fingerprint
               for m in self.corpus_release_documents):
            raise IndexingError()
        self.document_chunks[row['id']] = row
        return row['id']

    def add_member(self, release_id, document_id, source_id):
        release = self.corpus_releases[release_id]
        source = self.sources[source_id]
        if (release['status'] != 'indexing'
                or self.documents[document_id]['revision']['source_id'] != source_id
                or source['visibility'] != 'public' or source['status'] != 'approved'
                or not self.find_chunks(document_id, release['embedding_fingerprint'])):
            raise IndexingError()
        row = dict(corpus_release_id=release_id, document_id=document_id, source_id=source_id)
        if any(m['corpus_release_id'] == release_id and (m['source_id'] == source_id or m['document_id'] == document_id)
               for m in self.corpus_release_documents):
            raise IndexingError()
        self.corpus_release_documents.append(row)

    def validate_complete(self, release):
        release = ReleaseManifest.model_validate(release.model_dump(exclude_unset=True))
        stored = self.find_release(release.release_id)
        fingerprint = release.manifest.embedding_fingerprint
        if (not stored or stored['manifest'] != release.manifest.model_dump(exclude_unset=True)
                or stored['embedding_fingerprint'] != fingerprint or stored['status'] not in ('indexing', 'ready')):
            raise IndexingError()
        members = self.find_members(release.release_id)
        if sorted(m['source_id'] for m in members) != [d.source.id for d in release.manifest.documents]:
            raise IndexingError()
        documents, chunks, sources = [], [], []
        for expected in release.manifest.documents:
            member = next(m for m in members if m['source_id'] == expected.source.id)
            document = self.documents[member['document_id']]
            if document['revision'] != expected.revision.model_dump(exclude_unset=True):
                raise IndexingError()
            source = self.sources[expected.source.id]
            if source != expected.source.model_dump(exclude_unset=True):
                raise IndexingError()
            actual = self.find_chunks(document['id'], fingerprint)
            by_key = {c['chunk']['chunk_key']: c for c in actual}
            if len(by_key) != len(actual) or sorted(by_key) != [c.chunk_key for c in expected.chunks]:
                raise IndexingError()
            groups = {g.group_key: g.model_dump(exclude_unset=True) for g in expected.groups}
            for c in expected.chunks:
                row = by_key[c.chunk_key]
                expectation = c.model_dump(exclude_unset=True, exclude={'descriptor_hash'})
                if (any(row['chunk'][k] != v for k, v in expectation.items())
                        or digest('release-chunk-v1', row['chunk']) != c.descriptor_hash
                        or row['context_group'] != groups[c.group_key]):
                    raise IndexingError()
            sources.append(source)
            documents.append(document)
            chunks.extend(actual)
        # Reuse existing full hash/provenance/group/vector relational validation.
        from .embedding_models import EmbeddingSpace
        # A retained corpus is validated in its recorded space, including during
        # rollback after a preprocessing transition. The fixed adapter profile
        # must still reproduce its exact fingerprint.
        space = EmbeddingSpace(tokenizer_fingerprint=release.manifest.tokenizer_fingerprint,
                               preprocessing_fingerprint=release.manifest.preprocessing_fingerprint)
        validate_storage_fixture(dict(space=space.model_dump(), sources=sources,
            documents=documents, document_chunks=chunks, corpus_releases=[stored], corpus_release_documents=members))

    def mark_ready(self, release):
        if self.corpus_releases[release.release_id]['status'] != 'indexing':
            raise IndexingError()
        self.validate_complete(release)
        self.corpus_releases[release.release_id]['status'] = 'ready'

    def mark_failed(self, release_id):
        if self.corpus_releases[release_id]['status'] != 'indexing':
            raise IndexingError()
        self.corpus_releases[release_id]['status'] = 'failed'
