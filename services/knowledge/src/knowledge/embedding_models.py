"""Strict, framework-independent embedding contracts; no live verification claims."""
from typing import Annotated, Literal, Protocol

from pydantic import BeforeValidator, ConfigDict, Field, field_serializer, model_validator

from .chunk_models import Chunk, Digest, Key
from .validation import StrictModel

PACED_VOYAGE_BATCH_TOKENS = 5_200
PACED_VOYAGE_TIMEOUT_SECONDS = 30
PACED_VOYAGE_BILLABLE_RESERVATION = 10_000
PACED_VOYAGE_INTERVAL_SECONDS = 65


Count = Annotated[int, Field(ge=0, le=9007199254740991)]


def finite_number(value):
    import math
    try:
        if type(value) not in (int, float) or not math.isfinite(value):
            raise ValueError()
        return float(value)
    except (ValueError, OverflowError):
        raise ValueError('Expected a finite numeric value') from None


Vector = Annotated[list[Annotated[float, BeforeValidator(finite_number)]], Field(min_length=1024, max_length=1024)]


class EmbeddingConfig(StrictModel):
    model_config = ConfigDict(frozen=True)

    @model_validator(mode='before')
    @classmethod
    def strict_literals(cls, value):
        if isinstance(value, dict):
            for name, expected in [('dimensions', int), ('enable_auto_chunking', bool)]:
                if name in value and type(value[name]) is not expected:
                    raise ValueError('Invalid configuration type')
        return value

    provider: Literal['voyage'] = 'voyage'
    model: Literal['voyage-context-4'] = 'voyage-context-4'
    dimensions: Literal[1024] = 1024
    document_mode: Literal['document'] = 'document'
    query_mode: Literal['query'] = 'query'
    output_dtype: Literal['float'] = 'float'
    enable_auto_chunking: Literal[False] = False
    max_request_tokens: Annotated[int, Field(ge=1, le=30000)] = 30000
    max_request_groups: Annotated[int, Field(ge=1, le=100)] = 100
    max_request_chunks: Annotated[int, Field(ge=1, le=64)] = 64
    timeout_seconds: Annotated[int, Field(ge=1, le=30)] = 20
    max_response_bytes: Annotated[int, Field(ge=1024, le=8388608)] = 8388608


class EmbeddingSpace(StrictModel):
    model_config = ConfigDict(frozen=True)
    schema_version: Literal[1] = 1
    canonical_json_version: Literal[1] = 1
    provider: Literal['voyage'] = 'voyage'
    model: Literal['voyage-context-4'] = 'voyage-context-4'
    dimensions: Literal[1024] = 1024
    document_mode: Literal['document'] = 'document'
    query_mode: Literal['query'] = 'query'
    output_dtype: Literal['float'] = 'float'
    enable_auto_chunking: Literal[False] = False
    adapter_version: Literal['voyage-contextual-rest-v1'] = 'voyage-contextual-rest-v1'
    tokenizer_fingerprint: Digest
    preprocessing_fingerprint: Digest


class DocumentGroup(StrictModel):
    group_key: Key
    context_group_hash: Digest
    chunks: Annotated[list[Chunk], Field(min_length=1)]


class EmbeddedChunk(StrictModel):
    chunk: Chunk
    vector: Vector

    @field_serializer('chunk')
    def serialize_chunk(self, chunk):
        # Existing v1 contracts intentionally omit unset optional metadata.
        return chunk.model_dump(exclude_unset=True)


class Usage(StrictModel):
    request_count: Count
    total_tokens: Count
    local_input_tokens: Count


class DocumentEmbeddings(StrictModel):
    embedding_fingerprint: Digest
    chunks: list[EmbeddedChunk]
    usage: Usage
    provider_verification: Literal['not-verified'] = 'not-verified'


class QueryEmbedding(StrictModel):
    query_id: Annotated[str, Field(pattern=r'^[a-z][a-z0-9-]{0,63}$')]
    embedding_fingerprint: Digest
    vector: Vector
    usage: Usage
    provider_verification: Literal['not-verified'] = 'not-verified'


ErrorCategory = Literal['invalid_configuration', 'invalid_input', 'authentication',
                        'authorization', 'quota', 'rate_limit', 'timeout',
                        'transport', 'malformed_response', 'response_too_large']


class EmbeddingError(ValueError):
    """Only a fixed category is exposed; never retain provider exception bodies."""
    def __init__(self, category: ErrorCategory):
        self.category = category
        super().__init__(f'embedding: {category}')


class EmbeddingProvider(Protocol):
    fingerprint: str

    def embed_document_groups(self, groups: list[DocumentGroup]) -> DocumentEmbeddings: ...

    def embed_query(self, text: str, *, query_id: str) -> QueryEmbedding: ...
