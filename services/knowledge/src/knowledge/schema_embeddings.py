"""Generate only the new versioned embedding contracts, preserving chunk schemas."""
import json
from pathlib import Path

from .embedding_models import EmbeddingConfig, EmbeddingSpace, DocumentEmbeddings, QueryEmbedding


def schemas():
    for name, model in [('embedding-config', EmbeddingConfig), ('embedding-space', EmbeddingSpace),
                        ('document-embeddings', DocumentEmbeddings), ('query-embedding', QueryEmbedding)]:
        yield name, {'$schema': 'https://json-schema.org/draft/2020-12/schema', **model.model_json_schema()}


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[4] / 'contracts'
    for name, schema in schemas():
        (root / f'{name}.schema.json').write_text(json.dumps(schema, ensure_ascii=False, indent=2) + '\n')
