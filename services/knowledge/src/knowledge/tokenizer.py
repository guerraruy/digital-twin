"""Pinned, explicitly provisioned local Voyage tokenizer; never contacts the Hub."""
import hashlib
import importlib.metadata
from pathlib import Path

from .normalize import content_hash
from .validation import fail

REVISION = "8ca946072a18e398cd61f2ad0243b56d0350b1db"
SHA256 = "c0382117ea329cdf097041132f6d735924b697924d6f6fc3945713e96ce87539"
BLOB = "443909a61d429dff23010e5bddd28ff530edda00"
SIZE = 7031645
PROJECT = Path(__file__).resolve().parents[2]
ARTIFACT = PROJECT / ".cache/tokenizers/voyage-context-4" / REVISION / "tokenizer.json"
IDENTITY = {"model": "voyage-context-4", "repository": "MongoDB/voyage-context-4",
            "revision": REVISION, "artifact_sha256": SHA256, "package": "tokenizers",
            "package_version": "0.23.3", "add_special_tokens": True,
            "truncation": False, "padding": False}


def verify_bytes(raw):
    if (len(raw) != SIZE or hashlib.sha256(raw).hexdigest() != SHA256
            or hashlib.sha1(b"blob " + str(len(raw)).encode() + b"\0" + raw).hexdigest() != BLOB):
        fail("tokenizer", "Tokenizer integrity check failed; provision the approved artifact")


class LocalTokenizer:
    def __init__(self, path=ARTIFACT):
        try:
            from tokenizers import Tokenizer
            if importlib.metadata.version("tokenizers") != "0.23.3":
                fail("tokenizer", "Expected the approved tokenizer package version")
            path = Path(path)
            if any(p.is_symlink() for p in (path, *path.parents)):
                fail("tokenizer", "Symlinked tokenizer artifacts are not allowed")
            verify_bytes(path.read_bytes())
            self.encoder = Tokenizer.from_file(str(path))
            verify_bytes(path.read_bytes())
            self.encoder.no_truncation()
            self.encoder.no_padding()
            if self.encoder.num_special_tokens_to_add(False) != 0:
                fail("tokenizer", "Unexpected tokenizer special-token behavior")
        except Exception:
            fail("tokenizer", "Approved local tokenizer unavailable or invalid; run explicit provisioning")
        self.identity = dict(IDENTITY)
        self.fingerprint = content_hash({"domain": "tokenizer-v1", "payload": self.identity})

    def count(self, text):
        return len(self.encoder.encode(text, add_special_tokens=True).ids)
