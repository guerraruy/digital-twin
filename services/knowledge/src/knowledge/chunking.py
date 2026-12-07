"""Versioned identities and lossless semantic splitting, without provider calls."""
import hashlib
from functools import lru_cache
import importlib.metadata
import platform
import re
import unicodedata
from pathlib import Path

from .markdown import parse, walk
from .normalize import canonical_json, content_hash
from .validation import fail

POLICY = {"version": 1, "projection": "markdown-and-typed-evidence-v1", "grouping": "semantic-unit-v1",
          "target_min": 350, "target_max": 600, "max_tokens": 800, "overlap": 0,
          "max_group_text_tokens": 32000, "splitting": "ast-list-paragraph-sentence-space-unicode-v1"}
PROFILE = {"provider": "voyage", "model": "voyage-context-4", "dimensions": 1024,
           "input_type": "document", "output_dtype": "float", "enable_auto_chunking": False,
           "verification": "configuration-only"}


def digest(domain, payload):
    return content_hash({"domain": domain, "payload": payload})


def parser_fingerprint():
    base = Path(__file__).parent
    names = ["models.py", "normalize.py", "validation.py", "markdown.py", "manifest.py", "sources/cv.py", "sources/courses.py", "sources/projects.py"]
    contracts = base.parents[3] / "contracts"
    return digest("parser-v1", {
        "files": {name: hashlib.sha256((base / name).read_bytes()).hexdigest() for name in names},
        "contracts": {name: hashlib.sha256((contracts / name).read_bytes()).hexdigest()
                      for name in ("normalized-document.schema.json", "cv.schema.json", "course.schema.json", "project.schema.json", "sources.schema.json")},
        "versions": {name: importlib.metadata.version(name) for name in ("pydantic", "pydantic-core", "markdown-it-py", "ruamel.yaml", "mdurl", "annotated-types", "typing-inspection", "typing-extensions")},
        "canonical_json_version": 1, "python_version": platform.python_version(),
        "unicode_version": unicodedata.unidata_version,
    })


def preprocessing_fingerprint():
    base = Path(__file__).parent
    return digest("preprocessing-v1", {"policy": POLICY, "python_version": platform.python_version(),
                                         "unicode_version": unicodedata.unidata_version, "files": {
        name: hashlib.sha256((base / name).read_bytes()).hexdigest()
        for name in ("chunking.py", "chunker.py", "chunk_models.py", "tokenizer.py")}})


def materialize(attribution, body):
    return canonical_json(attribution) + "\n\n" + body


def safe_boundaries(text):
    """Conservative Unicode cluster boundaries: marks, emoji joins/modifiers, flags."""
    regional_run = 0
    for i, char in enumerate(text):
        regional = 0x1F1E6 <= ord(char) <= 0x1F1FF
        previous = text[i - 1] if i else ""
        safe = (i > 0 and not unicodedata.category(char).startswith("M")
                and unicodedata.category(char) != "Cf"
                and (not previous or unicodedata.category(previous)[0] != "M")
                and (not previous or unicodedata.category(previous) != "Cf")
                and not 0x1F3FB <= ord(char) <= 0x1F3FF
                and not (regional and regional_run % 2 == 1))
        # Keep Hangul jamo sequences together, as well as emoji tag sequences.
        if 0x1100 <= ord(char) <= 0x11FF or 0xE0020 <= ord(char) <= 0xE007F:
            safe = False
        if safe:
            yield i
        regional_run = regional_run + 1 if regional else 0
    yield len(text)


def split_body(body, attribution, tokenizer):
    """Every emitted substring is independently counted; concatenation is exact."""
    @lru_cache(maxsize=1024)
    def count(value):
        return tokenizer.count(materialize(attribution, value))
    result = []
    remaining = body
    while remaining:
        if count(remaining) <= POLICY["target_max"]:
            result.append(remaining)
            break
        safe = set(safe_boundaries(remaining))
        tree = parse(remaining)
        levels = [
            sorted({n.end for n in tree.children if n.end in safe and n.end < len(remaining)}),
            sorted({n.end for n in walk(tree) if n.type == "listItem" and n.end in safe and n.end < len(remaining)}),
            [m.end() for m in re.finditer(r"\n\s*\n", remaining) if m.end() in safe],
            [m.end() for m in re.finditer(r"[.!?](?:\s+|$)", remaining) if m.end() in safe],
            [m.end() for m in re.finditer(r"\s+", remaining) if m.end() in safe],
        ]
        cut = None
        offsets = tokenizer.encoder.encode(remaining, add_special_tokens=True).offsets
        budget = max(1, POLICY["target_max"] - count(""))
        window = offsets[min(budget, len(offsets) - 1)][1]
        for boundaries in levels:
            # Offsets bound search work only. Exact recount certifies every cut.
            for i in reversed([i for i in boundaries if i <= window]):
                if count(remaining[:i]) <= POLICY["target_max"]:
                    cut = i
                    break
            if cut is not None:
                break
            # Preserve a whole indivisible useful block within the hard maximum.
            if boundaries and count(remaining[:boundaries[0]]) <= POLICY["max_tokens"]:
                cut = boundaries[0]
                break
        if cut is None and count(remaining) <= POLICY["max_tokens"]:
            cut = len(remaining)
        if cut is None:
            # Token offsets select an initial candidate only, never certify a count.
            offsets = tokenizer.encoder.encode(remaining, add_special_tokens=True).offsets
            candidate = offsets[min(400, len(offsets) - 1)][1]
            # Search preferred-sized fragments first, then permitted hard-limit
            # fragments. Counts are not monotonic: neither offsets nor a rejected
            # shorter prefix prove that an untested longer prefix cannot fit.
            candidates = (sorted((i for i in safe if i <= candidate), reverse=True)
                          + sorted((i for i in safe if i > candidate), reverse=True))
            hard_cut = None
            for i in candidates:
                tokens = count(remaining[:i])
                if tokens <= POLICY["target_max"]:
                    cut = i
                    break
                if hard_cut is None and tokens <= POLICY["max_tokens"]:
                    hard_cut = i
            if cut is None:
                cut = hard_cut
        if cut is None or not remaining[:cut] or count(remaining[:cut]) > POLICY["max_tokens"]:
            fail("chunk", "No nonempty Unicode-safe fragment fits the token limit")
        result.append(remaining[:cut])
        remaining = remaining[cut:]
    if "".join(result) != body:
        fail("chunk", "Evidence coverage validation failed")
    return result
