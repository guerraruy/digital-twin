"""Canonical JSON v1 and the minimal normalized-document v1 envelope."""
from __future__ import annotations

import hashlib
import json
import unicodedata

from .validation import validate


def canonical_json(value) -> str:
    if isinstance(value, str):
        # ECMAScript JSON.stringify escapes lone surrogates, but emits other
        # Unicode directly. Object keys sort by UTF-16 code units in JS.
        text = json.dumps(unicodedata.normalize("NFC", value.replace("\r\n", "\n").replace("\r", "\n")), ensure_ascii=False)
        return "".join(f"\\u{ord(c):04x}" if 0xD800 <= ord(c) <= 0xDFFF else c for c in text)
    if isinstance(value, list):
        return "[" + ",".join(canonical_json(item) for item in value) + "]"
    if isinstance(value, dict):
        return "{" + ",".join(json.dumps(key, ensure_ascii=False) + ":" + canonical_json(value[key])
                              for key in sorted(value, key=lambda key: key.encode("utf-16-be", "surrogatepass"))) + "}"
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"), allow_nan=False)


def content_hash(value) -> str:
    return hashlib.sha256(canonical_json(value).encode("utf-8")).hexdigest()


def normalize_cv(content):
    # Like normalizeCv, canonicalization also normalizes returned string values.
    result = json.loads(canonical_json(content))
    return {**result, "contentHash": content_hash(result)}


def envelope(entry, document, raw: bytes):
    digest = document["contentHash"] if entry["source_type"] == "cv" else content_hash(document)
    from .models import NormalizedDocument
    return validate(NormalizedDocument, {
        "schemaVersion": 1,
        "canonicalJsonVersion": 1,
        "source": entry,
        "sourceLocale": document["meta"]["sourceLocale"],
        "provenance": {"rawSourceHash": hashlib.sha256(raw).hexdigest()},
        "contentHash": digest,
        "document": document,
    }, "normalizedDocument")
