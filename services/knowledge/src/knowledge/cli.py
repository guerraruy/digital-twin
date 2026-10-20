"""Read-only offline CLI. Serialize only after the complete registry validates."""
import argparse
import sys
from pathlib import Path

from .manifest import normalize_sources
from .normalize import canonical_json
from .validation import SourceError


class SafeParser(argparse.ArgumentParser):
    def error(self, message):
        # argparse's default includes arbitrary argument values.
        self.exit(2, "knowledge: invalid arguments; use --help for usage\n")


def main(argv=None):
    parser = SafeParser(description="Normalize manifest-approved CV/course sources offline.")
    parser.add_argument("command", choices=["normalize"])
    parser.add_argument("--root", type=Path, default=Path.cwd(), help="Repository or synthetic fixture root (default: current directory)")
    args = parser.parse_args(argv)
    try:
        output = canonical_json(normalize_sources(args.root)) + "\n"
    except SourceError as error:
        print(f"knowledge: {error}", file=sys.stderr)
        return 1
    except (OSError, UnicodeError):
        print("knowledge: unreadable publication input; check registered files and UTF-8 encoding", file=sys.stderr)
        return 1
    except Exception:
        # Never expose Python/YAML/Pydantic exception values or traceback frames.
        print("knowledge: normalization failed; check source contracts", file=sys.stderr)
        return 1
    sys.stdout.write(output)
    return 0


if __name__ == "__main__":
    sys.exit(main())
