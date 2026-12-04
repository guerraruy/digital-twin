"""Voyage contextual REST adapter and manifest-authorized offline pipeline entry."""
import json
import math
from pathlib import Path

from pydantic import ValidationError

from .chunker import chunk_sources
from .chunking import digest, preprocessing_fingerprint
from .embedding_http import HttpResponse, StandardHttpsTransport
from .embedding_models import (DocumentEmbeddings, DocumentGroup, EmbeddedChunk,
                               EmbeddingConfig, EmbeddingError, EmbeddingSpace,
                               QueryEmbedding, Usage)
from .normalize import canonical_json
from .tokenizer import LocalTokenizer


def embedding_space(tokenizer):
    return EmbeddingSpace(tokenizer_fingerprint=tokenizer.fingerprint,
                          preprocessing_fingerprint=preprocessing_fingerprint())


def space_fingerprint(space):
    return digest('embedding-space-v1', space.model_dump())


def _invalid_json_constant(value):
    raise ValueError('Invalid JSON number')


def _unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError('Duplicate JSON property')
        result[key] = value
    return result


class VoyageEmbeddingProvider:
    """One vector space for both modes; injected transport is mandatory offline."""
    def __init__(self, config=None, *, transport=None, tokenizer=None):
        try:
            self.config = EmbeddingConfig.model_validate(
                {} if config is None else config.model_dump() if isinstance(config, EmbeddingConfig) else config)
        except (ValidationError, TypeError, ValueError):
            raise EmbeddingError('invalid_configuration') from None
        self.tokenizer = tokenizer if tokenizer is not None else LocalTokenizer()
        self.space = embedding_space(self.tokenizer)
        self.fingerprint = space_fingerprint(self.space)
        self.transport = transport if transport is not None else StandardHttpsTransport()

    def _plan(self, groups):
        """Preflight the ENTIRE operation before the first request, preserving groups."""
        batches, current, tokens, chunks = [], [], 0, 0
        for identity, texts in groups:
            if not texts or any(type(text) is not str or not text.strip() for text in texts):
                raise EmbeddingError('invalid_input')
            size = sum(self.tokenizer.count(text) for text in texts)
            if size > self.config.max_request_tokens or len(texts) > self.config.max_request_chunks:
                raise EmbeddingError('invalid_input')
            if current and (tokens + size > self.config.max_request_tokens
                            or chunks + len(texts) > self.config.max_request_chunks
                            or len(current) >= self.config.max_request_groups):
                batches.append(current)
                current, tokens, chunks = [], 0, 0
            current.append((identity, texts))
            tokens += size
            chunks += len(texts)
        if current:
            batches.append(current)
        return batches

    def _request_body(self, batch, mode):
        payload = {'inputs': [texts for _, texts in batch], 'model': self.config.model,
                   'input_type': mode, 'output_dimension': self.config.dimensions,
                   'output_dtype': 'float', 'enable_auto_chunking': False}
        body = canonical_json(payload).encode('utf-8')
        # Worker stdin has a strict 1 MiB ceiling; reject before spawning/transmission.
        if len(body) > 524288:
            raise EmbeddingError('invalid_input')
        return body

    def _document_batches(self, groups):
        batches = self._plan([(g.group_key, [c.content for c in g.chunks]) for g in groups])
        # Preserve the conservative preflight across all requests before sending any.
        for batch in batches:
            if len(canonical_json({'inputs': [texts for _, texts in batch]}).encode()) > 520000:
                raise EmbeddingError('invalid_input')
        return batches

    def _request(self, batch, mode):
        body = self._request_body(batch, mode)
        try:
            response = self.transport.post(body, timeout=self.config.timeout_seconds,
                                           max_bytes=self.config.max_response_bytes)
        except EmbeddingError:
            raise
        except TimeoutError:
            raise EmbeddingError('timeout') from None
        except Exception:
            raise EmbeddingError('transport') from None
        if not isinstance(response, HttpResponse) or type(response.status) is not int or type(response.body) is not bytes:
            raise EmbeddingError('malformed_response')
        if len(response.body) > self.config.max_response_bytes:
            raise EmbeddingError('response_too_large')
        if response.status != 200:
            category = {401: 'authentication', 403: 'authorization', 402: 'quota',
                        429: 'rate_limit', 408: 'timeout', 504: 'timeout'}.get(response.status, 'transport')
            # Only an exact allowlisted machine code can refine a quota failure.
            # No arbitrary messages or values cross the diagnostic boundary.
            if response.status == 429:
                try:
                    error = json.loads(response.body)['detail']
                    if isinstance(error, dict) and error.get('code') in ('insufficient_quota', 'quota_exceeded'):
                        category = 'quota'
                except (ValueError, KeyError, TypeError):
                    pass
            raise EmbeddingError(category)
        try:
            raw = json.loads(response.body, parse_constant=_invalid_json_constant, object_pairs_hook=_unique_object)
            if type(raw) is not dict or raw.get('model') != self.config.model:
                raise ValueError()
            usage = raw['usage']
            if (type(usage) is not dict or set(usage) != {'total_tokens'}
                    or type(usage['total_tokens']) is not int or not 0 < usage['total_tokens'] <= 9007199254740991):
                raise ValueError()
            data = raw['data']
            if type(data) is not list or len(data) != len(batch):
                raise ValueError()
            vectors = [None] * len(batch)
            for group in data:
                if type(group) is not dict or type(group.get('index')) is not int:
                    raise ValueError()
                gi = group['index']
                if not 0 <= gi < len(batch) or vectors[gi] is not None:
                    raise ValueError()
                members = group['data']
                if type(members) is not list or len(members) != len(batch[gi][1]):
                    raise ValueError()
                mapped = [None] * len(members)
                for member in members:
                    if type(member) is not dict or type(member.get('index')) is not int:
                        raise ValueError()
                    ci = member['index']
                    if not 0 <= ci < len(mapped) or mapped[ci] is not None:
                        raise ValueError()
                    vector = member['embedding']
                    if type(vector) is not list or len(vector) != 1024:
                        raise ValueError()
                    if any(type(v) not in (int, float) or not math.isfinite(v) for v in vector):
                        raise ValueError()
                    if 'text' in member and member['text'] != batch[gi][1][ci]:
                        raise ValueError()
                    mapped[ci] = [float(v) for v in vector]
                vectors[gi] = mapped
            return vectors, usage['total_tokens']
        except (ValueError, KeyError, TypeError, OverflowError, RecursionError):
            raise EmbeddingError('malformed_response') from None

    def embed_document_groups(self, groups):
        try:
            # Validate again at the boundary: callers can mutate Pydantic models.
            groups = [DocumentGroup.model_validate(g.model_dump(exclude_unset=True)) for g in groups]
            keys, group_keys = set(), set()
            for group in groups:
                if group.group_key in group_keys:
                    raise ValueError()
                group_keys.add(group.group_key)
                for position, chunk in enumerate(group.chunks):
                    if (chunk.chunk_key in keys or chunk.group_key != group.group_key
                            or chunk.group_position != position or chunk.context_group_hash != group.context_group_hash
                            or chunk.tokenizer_fingerprint != self.tokenizer.fingerprint
                            or json.loads(canonical_json(chunk.content)) != chunk.content
                            or chunk.token_count != self.tokenizer.count(chunk.content)):
                        raise ValueError()
                    keys.add(chunk.chunk_key)
        except (ValidationError, ValueError, TypeError, AttributeError):
            raise EmbeddingError('invalid_input') from None
        planned = self._document_batches(groups)
        by_group = {g.group_key: g for g in groups}
        output, used = [], 0
        for batch in planned:
            vectors, tokens = self._request(batch, 'document')
            used += tokens
            for (key, _), group_vectors in zip(batch, vectors, strict=True):
                output.extend(EmbeddedChunk(chunk=c, vector=v) for c, v in
                              zip(by_group[key].chunks, group_vectors, strict=True))
        return DocumentEmbeddings(embedding_fingerprint=self.fingerprint, chunks=output,
                                  usage=Usage(request_count=len(planned), total_tokens=used,
                                              local_input_tokens=sum(c.chunk.token_count for c in output)))

    def embed_query(self, text, *, query_id):
        try:
            # Validate identity before any network activity, without retaining text.
            QueryEmbedding(query_id=query_id, embedding_fingerprint=self.fingerprint,
                           vector=[0.0] * 1024, usage=Usage(request_count=0, total_tokens=0, local_input_tokens=0))
            if type(text) is not str or not text.strip() or len(text) > 800:
                raise ValueError()
            text = json.loads(canonical_json(text))
            if self.tokenizer.count(text) > 512:
                raise ValueError()
        except (ValidationError, ValueError, TypeError):
            raise EmbeddingError('invalid_input') from None
        batch = self._plan([(query_id, [text])])[0]
        vectors, tokens = self._request(batch, 'query')
        return QueryEmbedding(query_id=query_id, embedding_fingerprint=self.fingerprint, vector=vectors[0][0],
                              usage=Usage(request_count=1, total_tokens=tokens, local_input_tokens=self.tokenizer.count(text)))


def embed_approved_sources(root: Path, provider):
    """Only publication entry: regenerate current manifest-authorized evidence.

    Low-level provider contracts are not publication authority. Never use a saved
    artifact's approval flags as a substitute for this current manifest check.
    """
    artifact = chunk_sources(root)
    if (provider.space.tokenizer_fingerprint != artifact['tokenizer_fingerprint']
            or provider.space.preprocessing_fingerprint != artifact['preprocessing_fingerprint']):
        raise EmbeddingError('invalid_configuration')
    chunks = {c['chunk_key']: c for c in artifact['chunks']}
    groups = [DocumentGroup(group_key=g['group_key'], context_group_hash=g['context_group_hash'],
                            chunks=[chunks[key] for key in g['ordered_chunk_keys']]) for g in artifact['groups']]
    result = provider.embed_document_groups(groups)
    # Artifact remains unchanged and carries all original citation/provenance data.
    return artifact, result
