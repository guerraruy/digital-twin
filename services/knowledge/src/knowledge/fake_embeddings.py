"""Deterministic in-process test transport. No credentials, sockets or subprocesses."""
import hashlib
import json

from .embedding_http import HttpResponse
from .embeddings import VoyageEmbeddingProvider
from .normalize import canonical_json


class FakeTransport:
    """Reverse indexed results to exercise the existing adapter's mapping checks."""

    def __init__(self):
        self.request_count = 0

    def post(self, body, **limits):
        self.request_count += 1
        payload = json.loads(body)
        data = []
        for gi, texts in enumerate(payload['inputs']):
            context = canonical_json(texts)
            members = []
            for ci, text in enumerate(texts):
                value = int(hashlib.sha256((context + str(ci) + text).encode()).hexdigest()[:8], 16) / 2**32
                members.append({'index': ci, 'text': text, 'embedding': [value] * 1024})
            data.append({'index': gi, 'data': list(reversed(members))})
        return HttpResponse(200, json.dumps({'model': payload['model'], 'data': list(reversed(data)),
                            'usage': {'total_tokens': 1}}).encode())


class FakeEmbeddingProvider(VoyageEmbeddingProvider):
    """Implements the established provider interface using only FakeTransport."""

    def __init__(self, config=None):
        super().__init__(config, transport=FakeTransport())
