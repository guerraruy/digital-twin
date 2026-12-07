"""Manifest-only preparation and fresh filesystem snapshot checks; never connects."""
from dataclasses import dataclass
import hashlib
from pathlib import Path

from .chunker import build_artifact, validate_artifact
from .chunking import digest
from .embedding_models import DocumentGroup
from .embeddings import embedding_space, space_fingerprint
from .manifest import normalize_sources
from .models import Manifest
from .sources.projects import parse_project
from .releases import IndexingError, ReleaseManifest, manifest_from_artifact
from .tokenizer import LocalTokenizer
from .validation import normalized_source, read_yaml, validate


def read_input(root, relative):
    base = Path(root).resolve(strict=True)
    path = base
    for part in relative.split('/'):
        if part in ('', '.', '..'):
            raise IndexingError()
        path = path / part
        if path.is_symlink():
            raise IndexingError()
    if not path.is_file() or path.resolve(strict=True) != path:
        raise IndexingError()
    return path.read_bytes()


def registrations(root):
    """Reuse strict registration parsing; reject conflicts before reading documents."""
    raw = read_input(root, 'content/sources.yaml')
    manifest = validate(Manifest, read_yaml(normalized_source(raw.decode('utf-8'))), 'manifest')
    entries = manifest['sources']
    if (len({e['id'] for e in entries}) != len(entries)
            or len({e['path'] for e in entries}) != len(entries)
            or any(e['path'] == 'content/courses/_template.md'
                   or (e['source_type'] == 'cv' and e['path'] != 'content/cv.md')
                   or (e['source_type'] == 'course' and not e['path'].startswith('content/courses/'))
                   or (e['source_type'] == 'project' and not e['path'].startswith('content/projects/'))
                   for e in entries)):
        raise IndexingError()
    return raw, entries


def capture(root):
    raw, entries = registrations(root)
    hashes = {'content/sources.yaml': hashlib.sha256(raw).hexdigest()}
    for e in entries:
        source = read_input(root, e['path'])
        hashes[e['path']] = hashlib.sha256(source).hexdigest()
        if e['source_type'] == 'project' and (e['visibility'], e['status']) == ('public', 'approved'):
            meta = parse_project(source.decode('utf-8'))['meta']
            for image in meta['screenshots']:
                path = f"content/projects/{meta['slug']}/{image['file']}"
                hashes[path] = hashlib.sha256(read_input(root, path)).hexdigest()
    return entries, hashes


@dataclass(frozen=True, repr=False)
class PreparedCorpus:
    root: Path
    snapshot: dict
    artifact: dict
    release: ReleaseManifest

    def __repr__(self):
        return 'PreparedCorpus(content=redacted)'

    def check_current(self):
        if capture(self.root)[1] != self.snapshot:
            raise IndexingError()


def validate_citations(artifact, normalized):
    """Verify original descriptors and JSON pointers against authoritative envelopes."""
    documents = {d['source']['id']: d for d in normalized}
    for c in artifact['chunks']:
        document = documents[c['source_id']]
        parsed = document['document']
        anchors = {s['id'] for s in parsed['sections']}
        if c['citation']['anchor'] not in anchors:
            raise IndexingError()
        if c['source_type'] == 'course' and c['citation']['course_slug'] != parsed['meta']['slug']:
            raise IndexingError()
        if c['source_type'] == 'project' and (c['citation']['project_slug'] != parsed['meta']['slug']
                or c['citation']['anchor'] not in parsed['meta']['claims']):
            raise IndexingError()
        for pointer in c['provenance']['normalized_refs']:
            if not pointer.startswith('/document'):
                raise IndexingError()
            target = document
            for part in pointer.split('/')[1:]:
                part = part.replace('~1', '/').replace('~0', '~')
                target = target[int(part)] if isinstance(target, list) else target[part]


def prepare_corpus(root):
    try:
        root = Path(root).resolve(strict=True)
        _, before = capture(root)
        normalized = normalize_sources(root)
        tokenizer = LocalTokenizer()
        artifact = validate_artifact(build_artifact(normalized, tokenizer), normalized, tokenizer)
        validate_citations(artifact, normalized)
        release = manifest_from_artifact(artifact, {d['source']['id']: d['source'] for d in normalized},
                                         space_fingerprint(embedding_space(tokenizer)))
        result = PreparedCorpus(root, before, artifact, release)
        result.check_current()
        return result
    except Exception:
        raise IndexingError() from None


@dataclass(frozen=True, repr=False)
class EmbeddingWorkload:
    reuse_ready: bool
    groups_to_embed: list[DocumentGroup]
    reused_vectors: dict
    summary: dict


def _read_ready_baseline(store, row):
    baseline = ReleaseManifest.model_validate(dict(release_id=row['id'], manifest=row['manifest']))
    members = store.find_members(baseline.release_id)
    if (row['status'] != 'ready' or row['embedding_fingerprint'] != baseline.manifest.embedding_fingerprint
            or sorted(m['source_id'] for m in members) != [d.source.id for d in baseline.manifest.documents]):
        raise IndexingError()
    return baseline, {m['source_id']: m['document_id'] for m in members}


def _baseline_vectors(store, document, document_id, fingerprint, groups, current_chunks):
    stored = store.find_document(document.source.id, document.revision.document_revision)
    if (not stored or stored['id'] != document_id
            or stored['revision'] != document.revision.model_dump(exclude_unset=True)):
        raise IndexingError()
    chunks = store.find_chunks(document_id, fingerprint)
    rows = {r['chunk']['chunk_key']: r for r in chunks}
    expectations = {c.chunk_key: c for c in document.chunks}
    if len(rows) != len(chunks) or rows.keys() != expectations.keys():
        raise IndexingError()
    vectors = {}
    for group in groups:
        for key in group.ordered_chunk_keys:
            row = rows[key]
            old_chunk = row['chunk']
            if (row['document_id'] != document_id or row['embedding_fingerprint'] != fingerprint
                    or row['context_group'] != group.model_dump(exclude_unset=True)
                    or digest('release-chunk-v1', old_chunk) != expectations[key].descriptor_hash
                    or old_chunk['content'] != current_chunks[key]['content']):
                raise IndexingError()
            vectors[key] = row['vector']
    return vectors


def plan_embeddings(prepared, provider, store=None, *, baseline_release_id=None):
    """Read only from a supplied store. With no store, estimate a full embedding run."""
    release = prepared.release
    manifest = release.manifest
    fingerprint = manifest.embedding_fingerprint
    if provider.fingerprint != fingerprint or space_fingerprint(provider.space) != fingerprint:
        raise IndexingError()
    chunks = {c['chunk_key']: c for c in prepared.artifact['chunks']}
    exact = store.find_release(release.release_id) if store is not None else None
    baseline, members = None, {}
    if exact:
        if exact['status'] != 'ready':
            raise IndexingError()
        store.validate_complete(release)
        baseline = release
    elif baseline_release_id is not None:
        row = store.find_release(baseline_release_id) if store is not None else None
        if not row:
            raise IndexingError()
        baseline, members = _read_ready_baseline(store, row)
    elif store is not None and (row := store.find_latest_ready_release()):
        baseline, members = _read_ready_baseline(store, row)

    previous = {d.source.id: d for d in baseline.manifest.documents} if baseline else {}
    reusable, recompute, vectors = [], {}, {}
    for document in manifest.documents:
        old = previous.get(document.source.id)
        old_groups = {g.group_key: g for g in old.groups} if old else {}
        old_chunks = {c.chunk_key: c.embedding_input_hash for c in old.chunks} if old else {}
        current_inputs = {c.chunk_key: c.embedding_input_hash for c in document.chunks}
        compatible = []
        for group in document.groups:
            key = group.group_key
            if baseline is None:
                reason = 'no-ready-baseline'
            elif baseline.manifest.embedding_fingerprint != fingerprint:
                reason = 'embedding-fingerprint-changed'
            elif old is None:
                reason = 'new-source'
            elif old.source != document.source:
                reason = 'source-registration-changed'
            elif key not in old_groups:
                reason = 'new-group'
            elif old_groups[key] != group:
                reason = 'ordered-context-changed'
            elif any(old_chunks[k] != current_inputs[k] for k in group.ordered_chunk_keys):
                reason = 'chunk-mapping-changed'
            else:
                compatible.append(group)
                continue
            recompute[key] = reason
        reusable.extend(g.group_key for g in compatible)
        if compatible and not exact:
            vectors.update(_baseline_vectors(store, old, members[old.source.id], fingerprint, compatible, chunks))

    # Keep the existing provider input order and preserve the order within each group.
    groups = [DocumentGroup(group_key=g['group_key'], context_group_hash=g['context_group_hash'],
                           chunks=[chunks[k] for k in g['ordered_chunk_keys']])
              for g in prepared.artifact['groups'] if g['group_key'] in recompute]
    batches = provider._document_batches(groups) if groups else []
    summary = dict(
        release_id=release.release_id, embedding_fingerprint=fingerprint,
        baseline_release_id=baseline.release_id if baseline else None,
        reusable_groups=reusable, reusable_vectors=len(chunks) if exact else len(vectors),
        recompute_groups=recompute, recompute_vectors=sum(len(g.chunks) for g in groups),
        removed_groups=sorted({g.group_key for d in previous.values() for g in d.groups}
                              - {g['group_key'] for g in prepared.artifact['groups']}),
        removed_sources=sorted(previous.keys() - {d.source.id for d in manifest.documents}),
        input_tokens=sum(c.token_count for g in groups for c in g.chunks), requests=len(batches),
        request_sha256=[hashlib.sha256(provider._request_body(b, 'document')).hexdigest() for b in batches],
        maximum_billable_tokens=len(batches) * provider.config.max_request_tokens)
    prepared.check_current()
    return EmbeddingWorkload(bool(exact), groups, vectors, summary)
