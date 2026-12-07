"""Deterministic corpus membership, independent of SQL UUIDs and provider output."""
from typing import Annotated, Literal

from pydantic import Field, model_validator

from .chunk_models import Citation, ContextGroup, DocumentRevision, EvidenceProvenance, Index, Key
from .chunking import digest
from .models import Digest, SourceEntry, Version
from .validation import StrictModel


class IndexingError(ValueError):
    """Fixed diagnostics only: never include source, provider or persistence values."""

    def __init__(self):
        super().__init__('indexing: offline validation or rehearsal failed')


class ChunkExpectation(StrictModel):
    chunk_key: Key
    group_key: Key
    group_position: Index
    content_hash: Digest
    context_group_hash: Digest
    embedding_input_hash: Digest
    descriptor_hash: Digest
    token_count: Annotated[int, Field(ge=1, le=800)]
    citation: Citation
    provenance: EvidenceProvenance


class ApprovedSource(SourceEntry):
    visibility: Literal['public']
    status: Literal['approved']


class ReleaseDocument(StrictModel):
    source: ApprovedSource
    revision: DocumentRevision
    chunks: Annotated[list[ChunkExpectation], Field(min_length=1)]
    groups: Annotated[list[ContextGroup], Field(min_length=1)]

    @model_validator(mode='after')
    def relationships(self):
        s, r = self.source, self.revision
        if (s.visibility != 'public' or s.status != 'approved'
                or (s.id, s.path, s.source_type) != (r.source_id, r.source_path, r.source_type)
                or s.path == 'content/courses/_template.md'
                or (s.source_type == 'cv' and s.path != 'content/cv.md')
                or (s.source_type == 'course' and not s.path.startswith('content/courses/'))
                or (s.source_type == 'project' and not s.path.startswith('content/projects/'))):
            raise ValueError('Invalid release source')
        if digest('document-revision-v1', r.model_dump(exclude={'document_revision'})) != r.document_revision:
            raise ValueError('Invalid document revision')
        keys = [c.chunk_key for c in self.chunks]
        groups = [g.group_key for g in self.groups]
        if keys != sorted(set(keys)) or groups != sorted(set(groups)):
            raise ValueError('Noncanonical release order')
        by_key = {c.chunk_key: c for c in self.chunks}
        covered = []
        for g in self.groups:
            if g.source_id != s.id or g.unit_key != g.group_key:
                raise ValueError('Invalid release group')
            for position, key in enumerate(g.ordered_chunk_keys):
                c = by_key.get(key)
                if (c is None or c.group_key != g.group_key or c.group_position != position
                        or c.context_group_hash != g.context_group_hash):
                    raise ValueError('Incomplete release group')
                covered.append(key)
        if sorted(covered) != keys:
            raise ValueError('Invalid release coverage')
        for c in self.chunks:
            if (not c.chunk_key.startswith(s.id + '/') or c.citation.kind != s.source_type
                    or c.citation.anchor is None):
                raise ValueError('Invalid release citation')
            if s.source_type == 'course' and s.path != f'content/courses/{c.citation.course_slug}.md':
                raise ValueError('Invalid course citation')
            if s.source_type == 'project' and s.path != f'content/projects/{c.citation.project_slug}.md':
                raise ValueError('Invalid project citation')
            if ((s.source_type != 'course' and 'course_slug' in c.citation.model_fields_set)
                    or (s.source_type != 'project' and 'project_slug' in c.citation.model_fields_set)):
                raise ValueError('Invalid citation slug')
        return self


class ReleaseCounts(StrictModel):
    sources: Index
    documents: Index
    chunks: Index
    groups: Index


class CorpusManifest(StrictModel):
    schema_version: Version
    canonical_json_version: Version
    publication_policy: Literal['manifest-public-approved-snapshot-v1']
    embedding_fingerprint: Digest
    tokenizer_fingerprint: Digest
    preprocessing_fingerprint: Digest
    documents: Annotated[list[ReleaseDocument], Field(min_length=1)]
    counts: ReleaseCounts

    @model_validator(mode='after')
    def coverage(self):
        ids = [d.source.id for d in self.documents]
        paths = [d.source.path for d in self.documents]
        if ids != sorted(set(ids)) or len(paths) != len(set(paths)):
            raise ValueError('Invalid release identities')
        expected = dict(sources=len(ids), documents=len(ids),
                        chunks=sum(len(d.chunks) for d in self.documents),
                        groups=sum(len(d.groups) for d in self.documents))
        if self.counts.model_dump() != expected:
            raise ValueError('Invalid release counts')
        for d in self.documents:
            if any(g.tokenizer_fingerprint != self.tokenizer_fingerprint
                   or g.preprocessing_fingerprint != self.preprocessing_fingerprint for g in d.groups):
                raise ValueError('Incompatible release groups')
        return self


class ReleaseManifest(StrictModel):
    release_id: Digest
    manifest: CorpusManifest

    @model_validator(mode='after')
    def identity(self):
        if self.release_id != digest('corpus-manifest-v1', self.manifest.model_dump(exclude_unset=True)):
            raise ValueError('Invalid release identity')
        return self


def manifest_from_artifact(artifact, sources, fingerprint):
    """Keep semantic group order, canonicalize set-like source/chunk/group lists."""
    documents = []
    for revision in sorted(artifact['documents'], key=lambda d: d['source_id']):
        sid = revision['source_id']
        chunks = []
        for c in sorted((c for c in artifact['chunks'] if c['source_id'] == sid), key=lambda c: c['chunk_key']):
            fields = ('chunk_key', 'group_key', 'group_position', 'content_hash',
                      'context_group_hash', 'embedding_input_hash', 'token_count', 'citation', 'provenance')
            chunks.append({**{k: c[k] for k in fields}, 'descriptor_hash': digest('release-chunk-v1', c)})
        documents.append(dict(source=sources[sid], revision=revision, chunks=chunks,
                              groups=sorted((g for g in artifact['groups'] if g['source_id'] == sid),
                                            key=lambda g: g['group_key'])))
    payload = CorpusManifest(schema_version=1, canonical_json_version=1,
                             publication_policy='manifest-public-approved-snapshot-v1', embedding_fingerprint=fingerprint,
                             tokenizer_fingerprint=artifact['tokenizer_fingerprint'],
                             preprocessing_fingerprint=artifact['preprocessing_fingerprint'],
                             documents=documents, counts=dict(sources=len(documents), documents=len(documents),
                             chunks=len(artifact['chunks']), groups=len(artifact['groups']))).model_dump(exclude_unset=True)
    return ReleaseManifest(release_id=digest('corpus-manifest-v1', payload), manifest=payload)


def release_schema():
    return {'$schema': 'https://json-schema.org/draft/2020-12/schema', **ReleaseManifest.model_json_schema()}
