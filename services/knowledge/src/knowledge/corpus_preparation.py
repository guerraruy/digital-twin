"""Manifest-only preparation and fresh filesystem snapshot checks; never connects."""
from dataclasses import dataclass
import hashlib
from pathlib import Path

from .chunker import build_artifact, validate_artifact
from .embeddings import embedding_space, space_fingerprint
from .manifest import normalize_sources
from .models import Manifest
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
                   for e in entries)):
        raise IndexingError()
    return raw, entries


def capture(root):
    raw, entries = registrations(root)
    hashes = {'content/sources.yaml': hashlib.sha256(raw).hexdigest()}
    for e in entries:
        hashes[e['path']] = hashlib.sha256(read_input(root, e['path'])).hexdigest()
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
