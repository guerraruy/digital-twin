"""Offline storage-fixture validation; no database client, writes or publication."""
from typing import Annotated, Literal
from uuid import UUID

from pydantic import AfterValidator, model_validator

from .chunk_models import Chunk, ContextGroup, DocumentRevision
from .chunking import PROFILE, digest, materialize
from .embedding_models import EmbeddingSpace, Vector
from .embeddings import space_fingerprint
from .models import Digest, SourceEntry, StableId
from .validation import StrictModel


def uuid_text(value):
    if str(UUID(value)) != value:
        raise ValueError('Expected canonical UUID')
    return value


UuidText = Annotated[str, AfterValidator(uuid_text)]


class StoredDocument(StrictModel):
    id: UuidText
    revision: DocumentRevision


class StoredChunk(StrictModel):
    id: UuidText
    document_id: UuidText
    embedding_fingerprint: Digest
    chunk: Chunk
    context_group: ContextGroup
    vector: Vector


class StoredRelease(StrictModel):
    id: Digest
    embedding_fingerprint: Digest
    status: Literal['indexing', 'ready', 'failed']
    manifest: dict


class StoredMembership(StrictModel):
    corpus_release_id: Digest
    document_id: UuidText
    source_id: StableId


class StorageFixture(StrictModel):
    """Synthetic relational expectations, not an indexer or a release manifest."""
    space: EmbeddingSpace
    sources: list[SourceEntry]
    documents: list[StoredDocument]
    document_chunks: list[StoredChunk]
    corpus_releases: list[StoredRelease]
    corpus_release_documents: list[StoredMembership]

    @model_validator(mode='after')
    def relationships(self):
        def unique(values):
            values = list(values)
            if len(values) != len(set(values)):
                raise ValueError('Duplicate storage identity')

        unique(s.id for s in self.sources)
        unique(s.path for s in self.sources)
        unique(d.id for d in self.documents)
        unique((d.revision.source_id, d.revision.document_revision) for d in self.documents)
        unique(c.id for c in self.document_chunks)
        unique((c.document_id, c.chunk.chunk_key, c.embedding_fingerprint) for c in self.document_chunks)
        unique(r.id for r in self.corpus_releases)
        unique((m.corpus_release_id, m.document_id) for m in self.corpus_release_documents)
        unique((m.corpus_release_id, m.source_id) for m in self.corpus_release_documents)
        sources = {s.id: s for s in self.sources}
        documents = {d.id: d.revision for d in self.documents}
        releases = {r.id: r for r in self.corpus_releases}
        fingerprint = space_fingerprint(self.space)
        for source in self.sources:
            if (source.path == 'content/courses/_template.md'
                    or (source.source_type == 'cv' and source.path != 'content/cv.md')):
                raise ValueError('Invalid source mapping')
        for document in self.documents:
            revision = document.revision
            source = sources.get(revision.source_id)
            if (source is None or source.visibility != 'public' or source.status != 'approved'
                    or source.path != revision.source_path or source.source_type != revision.source_type):
                raise ValueError('Unapproved document source')
            descriptor = revision.model_dump(exclude={'document_revision'})
            if digest('document-revision-v1', descriptor) != revision.document_revision:
                raise ValueError('Invalid document revision')
        groups = {}
        for stored in self.document_chunks:
            chunk, group = stored.chunk, stored.context_group
            revision = documents.get(stored.document_id)
            if revision is None or any(getattr(chunk, field) != getattr(revision, field) for field in (
                    'source_id', 'source_type', 'source_path', 'source_locale', 'document_revision',
                    'document_content_hash', 'raw_source_hash')):
                raise ValueError('Invalid document relationship')
            if stored.embedding_fingerprint != fingerprint:
                raise ValueError('Incompatible embedding space')
            if (group.source_id != chunk.source_id or group.group_key != chunk.group_key
                    or group.unit_key != group.group_key
                    or chunk.chunk_key != f'{chunk.unit_key}/part/{chunk.section_position}'
                    or group.context_group_hash != chunk.context_group_hash
                    or group.tokenizer_fingerprint != chunk.tokenizer_fingerprint
                    or group.tokenizer_fingerprint != self.space.tokenizer_fingerprint
                    or group.preprocessing_fingerprint != self.space.preprocessing_fingerprint
                    or chunk.group_position >= len(group.ordered_chunk_keys)
                    or group.ordered_chunk_keys[chunk.group_position] != chunk.chunk_key):
                raise ValueError('Invalid context relationship')
            if (chunk.attribution.source_id != chunk.source_id
                    or chunk.attribution.source_type != chunk.source_type
                    or chunk.attribution.source_locale != chunk.source_locale
                    or chunk.attribution.section_title != chunk.section_title
                    or chunk.attribution.evidence_kind != chunk.evidence_kind
                    or chunk.citation.kind != chunk.source_type):
                raise ValueError('Invalid evidence relationship')
            if chunk.source_type == 'course':
                if (chunk.citation.course_slug != chunk.attribution.course_slug
                        or chunk.attribution.course_id != chunk.source_id
                        or chunk.source_path != f'content/courses/{chunk.attribution.course_slug}.md'):
                    raise ValueError('Invalid course citation')
            if chunk.source_type == 'project' and (
                    chunk.source_path != f'content/projects/{chunk.attribution.project_slug}.md'
                    or chunk.citation.project_slug != chunk.attribution.project_slug
                    or chunk.citation.anchor != chunk.section_id
                    or not chunk.section_id.startswith('technical-')):
                raise ValueError('Invalid project citation')
            if ((chunk.source_type != 'course' and 'course_slug' in chunk.citation.model_fields_set)
                    or (chunk.source_type != 'project' and 'project_slug' in chunk.citation.model_fields_set)):
                raise ValueError('Invalid citation slug')
            content_fields = ('content', 'attribution', 'evidence_kind', 'section_id', 'section_title', 'citation')
            payload = chunk.model_dump(exclude_unset=True)
            if materialize(payload['attribution'], chunk.body) != chunk.content:
                raise ValueError('Invalid materialized content')
            if digest('chunk-content-v1', {k: payload[k] for k in content_fields}) != chunk.content_hash:
                raise ValueError('Invalid chunk content hash')
            expected_input = digest('embedding-input-v1', {
                'requested_embedding_profile_fingerprint': digest('requested-embedding-profile-v1', PROFILE),
                'tokenizer_fingerprint': chunk.tokenizer_fingerprint,
                **{k: payload[k] for k in ('context_group_hash', 'chunk_key', 'group_position', 'content_hash')}})
            if expected_input != chunk.embedding_input_hash:
                raise ValueError('Invalid embedding input hash')
            groups.setdefault((stored.document_id, group.group_key, fingerprint), []).append(stored)
        for members in groups.values():
            members.sort(key=lambda c: c.chunk.group_position)
            group = members[0].context_group
            if (any(m.context_group != group for m in members)
                    or [m.chunk.group_position for m in members] != list(range(len(members)))
                    or [m.chunk.chunk_key for m in members] != group.ordered_chunk_keys):
                raise ValueError('Incomplete or inconsistent context group')
            if digest('context-group-v1', {
                    'group_key': group.group_key, 'preprocessing_fingerprint': group.preprocessing_fingerprint,
                    'tokenizer_fingerprint': group.tokenizer_fingerprint,
                    'members': [{k: m.chunk.model_dump()[k] for k in ('chunk_key', 'content_hash', 'content')}
                                for m in members]}) != group.context_group_hash:
                raise ValueError('Invalid context group hash')
        for release in self.corpus_releases:
            if release.embedding_fingerprint != fingerprint:
                raise ValueError('Incompatible release space')
        for member in self.corpus_release_documents:
            document = documents.get(member.document_id)
            release = releases.get(member.corpus_release_id)
            if document is None or release is None or member.source_id != document.source_id:
                raise ValueError('Invalid release relationship')
            if not any(c.document_id == member.document_id
                       and c.embedding_fingerprint == release.embedding_fingerprint for c in self.document_chunks):
                raise ValueError('Missing compatible member vectors')
        return self


class StorageContractError(ValueError):
    def __init__(self):
        super().__init__('storage: invalid synthetic contract')


def validate_storage_fixture(value):
    """Redact validation payloads; never print Pydantic input values or SQL rows."""
    try:
        return StorageFixture.model_validate(value)
    except (ValueError, TypeError, KeyError, AttributeError, IndexError):
        raise StorageContractError() from None
