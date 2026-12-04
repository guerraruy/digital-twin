"""Offline by default; real publication requires a separate private capability."""
import argparse
from pathlib import Path
import sys

from .corpus_preparation import plan_embeddings, prepare_corpus
from .corpus_store import MemoryCorpusStore
from .embeddings import VoyageEmbeddingProvider
from .fake_embeddings import FakeEmbeddingProvider
from .indexer import rehearse_index
from .normalize import canonical_json


class SafeParser(argparse.ArgumentParser):
    def error(self, message):
        self.exit(2, 'indexing: invalid arguments or missing publication authorization\n')


def main(argv=None):
    parser = SafeParser(description='Offline preparation/dry-run by default; separately authorized local publication.')
    parser.add_argument('--mode', choices=('prepare', 'rehearse', 'dry-run', 'publish'), default='prepare')
    parser.add_argument('--root', type=Path, default=Path.cwd())
    parser.add_argument('--authorization-file', type=Path)
    args = parser.parse_args(argv)
    if (args.mode == 'publish') != (args.authorization_file is not None):
        parser.error('authorization')
    try:
        if args.mode == 'prepare':
            prepared = prepare_corpus(args.root)
            result = dict(mode='offline-preparation', published=False,
                          release=prepared.release.model_dump(exclude_unset=True),
                          workload=plan_embeddings(prepared, VoyageEmbeddingProvider()).summary)
        elif args.mode == 'rehearse':
            result = rehearse_index(args.root, MemoryCorpusStore(), FakeEmbeddingProvider())
        elif args.mode == 'dry-run':
            from .real_publication import review
            _, result = review(args.root)
        else:
            from .real_publication import publish
            result = publish(args.root, args.authorization_file)
        output = canonical_json(result) + '\n'
    except Exception:
        print('indexing: operation blocked or failed; inspect private attempt evidence before retrying', file=sys.stderr)
        return 1
    sys.stdout.write(output)
    return 0


if __name__ == '__main__':
    sys.exit(main())
