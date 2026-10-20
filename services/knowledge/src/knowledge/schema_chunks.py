"""Explicit developer operation to regenerate offline JSON Schema contracts."""
import json
from pathlib import Path

from .chunk_models import Chunk, ContextGroup, ChunkArtifact


def schemas():
    for name, model in (("chunk", Chunk), ("context-group", ContextGroup), ("chunk-artifact", ChunkArtifact)):
        schema = model.model_json_schema()
        schema.update({"$schema": "https://json-schema.org/draft/2020-12/schema", "$id": f"urn:digital-twin:{name}:1",
                       "description": "Offline evidence v1. Structural validation is necessary; current manifest eligibility, source-bound semantic validation, tokenizer integrity, references and recomputed hashes are also required. Not a published corpus release."})
        yield name, schema


if __name__ == "__main__":
    contracts = Path(__file__).resolve().parents[4] / "contracts"
    for name, schema in schemas():
        (contracts / f"{name}.schema.json").write_text(json.dumps(schema, ensure_ascii=False, indent=2) + "\n")
