"""Pure transition arguments. No execution, credentials or source-approval authority."""
from dataclasses import dataclass
import hashlib

from .normalize import canonical_json
from .releases import IndexingError, ReleaseManifest


@dataclass(frozen=True, repr=False)
class TransitionArguments:
    release_id: str
    manifest_identity: str
    chunk_identities: list[str]
    target: str

    def __repr__(self):
        return 'TransitionArguments(content=redacted)'


def transition_arguments(release, chunks=None, *, target='ready'):
    """Bind existing canonical bytes to commitments; caller rechecks file authority.

    Readiness sends one original chunk identity per manifest expectation, ordered
    by source/chunk key. Failure sends no chunks and can represent incomplete writes.
    SQL hashes these exact bytes; it does not recreate canonical JSON from JSONB.
    """
    try:
        release = ReleaseManifest.model_validate(release.model_dump(exclude_unset=True))
        if target not in ('ready', 'failed'):
            raise IndexingError()
        texts = []
        if target == 'ready':
            by_key = {(c['source_id'], c['chunk_key']): c for c in chunks}
            if len(by_key) != len(chunks) or len(chunks) != release.manifest.counts.chunks:
                raise IndexingError()
            for document in release.manifest.documents:
                for expectation in document.chunks:
                    chunk = by_key[(document.source.id, expectation.chunk_key)]
                    text = canonical_json({'domain': 'release-chunk-v1', 'payload': chunk})
                    if hashlib.sha256(text.encode()).hexdigest() != expectation.descriptor_hash:
                        raise IndexingError()
                    texts.append(text)
        elif chunks:
            raise IndexingError()
        identity = canonical_json({'domain': 'corpus-manifest-v1',
                                   'payload': release.manifest.model_dump(exclude_unset=True)})
        if len(identity.encode()) > 4194304 or len(canonical_json(texts).encode()) > 8388608:
            raise IndexingError()
        return TransitionArguments(release.release_id, identity, texts, target)
    except Exception:
        raise IndexingError() from None
