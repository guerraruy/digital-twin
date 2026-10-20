"""Explicit network preparation only; never imported by normalization/chunking."""
import os
import sys
import urllib.request

from .tokenizer import ARTIFACT, REVISION, SIZE, SHA256, verify_bytes


def main():
    try:
        if any(p.is_symlink() for p in (ARTIFACT, *ARTIFACT.parents)):
            raise ValueError("Symlinked destination")
        if ARTIFACT.exists():
            verify_bytes(ARTIFACT.read_bytes())
        else:
            url = f"https://huggingface.co/MongoDB/voyage-context-4/resolve/{REVISION}/tokenizer.json"
            with urllib.request.urlopen(url, timeout=45) as response:
                raw = response.read(SIZE + 1)
            verify_bytes(raw)
            ARTIFACT.parent.mkdir(parents=True, exist_ok=True)
            temporary = ARTIFACT.with_suffix(".json.tmp")
            with temporary.open("xb") as output:
                output.write(raw)
            os.replace(temporary, ARTIFACT)
    except Exception:
        print("knowledge: tokenizer provisioning failed; check approved artifact and destination", file=sys.stderr)
        return 1
    print(f"Verified voyage-context-4 tokenizer SHA-256 {SHA256}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
