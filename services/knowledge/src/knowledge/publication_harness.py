"""Fixed synthetic M1-07 Stage C runner. Stage B prepares it; never auto-executes."""
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
from contextlib import contextmanager

from . import database_harness as db
from .database_ownership import Recovery
from .database_target import IsolationError
from .publisher_membership import GRANT, MembershipCleanupError, publisher_membership, reject_unresolved, record_disposal

MIGRATION = '20261022000100_corpus_publication.sql'
MIGRATIONS = (*db.MIGRATIONS, MIGRATION)
SCOPE = 'M1-07-stage-c'
PUBLISHER_GRANT = GRANT
TEST_FILES = (
    'supabase/tests/publication_cases.py',
    'services/knowledge/src/knowledge/publication_contract.py',
    'services/knowledge/src/knowledge/publication_harness.py',
    'services/knowledge/src/knowledge/database_harness.py',
    'services/knowledge/src/knowledge/database_ownership.py',
    'services/knowledge/src/knowledge/network_attestation.py',
    'contracts/corpus-release.schema.json',
    'tests/fixtures/releases/manifest-v1.json',
    'services/knowledge/src/knowledge/postgres_store.py',
    'services/knowledge/src/knowledge/indexer.py',
    'services/knowledge/src/knowledge/corpus_store.py',
    'services/knowledge/src/knowledge/corpus_preparation.py',
    'services/knowledge/src/knowledge/fake_embeddings.py',
    'services/knowledge/src/knowledge/publisher_membership.py',
    'supabase/tests/database_cases.py',
    'supabase/tests/synthetic_seed.py',
    'tests/fixtures/cv/valid.md',
    'tests/fixtures/courses/valid.md',
    'services/knowledge/src/knowledge/database_connection.py',
    'services/knowledge/src/knowledge/publication_integration.py',
    'services/knowledge/docker/stage-c.Dockerfile',
    'services/knowledge/docker/stage-c-runtime.json',
    'services/knowledge/pyproject.toml',
    'services/knowledge/uv.lock',
    'services/knowledge/src/knowledge/releases.py',
    'services/knowledge/src/knowledge/normalize.py',
    'services/knowledge/src/knowledge/manifest.py',
    'services/knowledge/src/knowledge/models.py',
    'services/knowledge/src/knowledge/validation.py',
    'services/knowledge/src/knowledge/chunker.py',
    'services/knowledge/src/knowledge/chunking.py',
    'services/knowledge/src/knowledge/chunk_models.py',
    'services/knowledge/src/knowledge/embeddings.py',
    'services/knowledge/src/knowledge/embedding_models.py',
    'services/knowledge/src/knowledge/tokenizer.py',
    'services/knowledge/src/knowledge/storage_contract.py',
    'services/knowledge/src/knowledge/stage_c_readiness.py',
    'services/knowledge/docker/stage-c-entry.py',
    'services/knowledge/docker/stage-c-artifacts.json',
    'services/knowledge/docker/.dockerignore',
    'LICENSE',
    'contracts/course.schema.json',
    'contracts/cv.schema.json',
    'contracts/normalized-document.schema.json',
    'contracts/sources.schema.json',
    'services/knowledge/src/knowledge/__init__.py',
    'services/knowledge/src/knowledge/cli.py',
    'services/knowledge/src/knowledge/database_target.py',
    'services/knowledge/src/knowledge/embedding_http.py',
    'services/knowledge/src/knowledge/index_cli.py',
    'services/knowledge/src/knowledge/markdown.py',
    'services/knowledge/src/knowledge/provision_tokenizer.py',
    'services/knowledge/src/knowledge/schema_chunks.py',
    'services/knowledge/src/knowledge/schema_embeddings.py',
    'services/knowledge/src/knowledge/sources/__init__.py',
    'services/knowledge/src/knowledge/sources/courses.py',
    'services/knowledge/src/knowledge/sources/cv.py',
)


def test_hashes():
    return {name: hashlib.sha256((db.ROOT / name).read_bytes()).hexdigest() for name in TEST_FILES}


def validate_authorization(value, *, now, migrations, tests):
    if (type(value) is not dict or value.get('scope') != SCOPE
            or value.get('test_sha256') != tests or tuple(migrations) != MIGRATIONS):
        raise IsolationError()
    # Reuse every existing expiry/context/image/operations/acknowledgment check.
    # This conversion is internal only after exact new-scope/hash authorization.
    base = {k: v for k, v in value.items() if k != 'test_sha256'}
    base['scope'] = 'M1-06-stage-b2'
    db.validate_authorization(base, now=now, migrations=migrations)


def publisher_bootstrap():
    return '''begin;
create role digital_twin_publisher nologin noinherit nosuperuser nobypassrls
  nocreatedb nocreaterole noreplication;
commit;'''


class PublicationHarness(db.Harness):
    """Inherits all resource/transport/attestation checks; changes only fixed suite."""

    def migration_bytes(self):
        return {name: (db.ROOT / 'supabase/migrations' / name).read_bytes() for name in MIGRATIONS}

    def _authorize(self):
        try:
            value = json.loads(db.private_file(self._authorization_file), object_pairs_hook=db.unique_object)
            validate_authorization(value, now=datetime.now(timezone.utc),
                                   migrations=self._migrations, tests=test_hashes())
            reject_unresolved(Path(self._authorization_file).parent,
                              getattr(self, '_membership_journal', None))
            return value
        except (OSError, ValueError, TypeError):
            raise IsolationError() from None

    def bootstrap(self):
        super().bootstrap()
        self.sql('admin', publisher_bootstrap())

    @contextmanager
    def publisher_membership(self):
        # Original 208-case suite requires the migrator's original exact membership.
        # Grant only AFTER it completes, immediately before the third migration.
        if self.receipts != list(db.MIGRATIONS) or getattr(self, '_publisher_prepared', False):
            raise IsolationError()
        with publisher_membership(self):
            yield

    def apply_migration(self, name):
        if len(self.receipts) >= len(MIGRATIONS) or name != MIGRATIONS[len(self.receipts)]:
            raise IsolationError()
        if name == MIGRATION and not getattr(self, '_publisher_prepared', False):
            with self.publisher_membership():
                self.apply_migration(name)
            return
        self.sql('migration', self._migrations[name].decode())
        self.receipts.append(name)


class PublicationRecovery(Recovery):
    AUTHORIZATION_SCOPE = 'M1-07-cleanup'
    EXECUTION_SCOPE = SCOPE

    def run(self):
        path = self.receipt.path
        super().run()
        from .database_ownership import Receipt
        receipt = Receipt(path)
        try:
            record_disposal(receipt)
        finally:
            receipt.close()


def main(argv=None):
    try:
        parser = db.SafeParser(description='Fixed synthetic M1-07 Stage C suite; fresh authorization required')
        parser.add_argument('--authorization-file', required=True)
        parser.add_argument('--cleanup-only', action='store_true')
        args = parser.parse_args(argv)
        if args.cleanup_only:
            PublicationRecovery(args.authorization_file).run()
            print('publication database: exact-resource cleanup passed')
            return 0
        # The old base image cannot execute the Psycopg integration. A separately
        # approved derived digest and matching lifecycle/receipt support are still
        # required. Never silently substitute SQL fixtures for end-to-end indexing.
        from .database_connection import runtime_plan
        runtime_plan()
        raise IsolationError()  # Image/credential handoff remains closed pending image review.
    except BaseException as error:
        if isinstance(error, MembershipCleanupError):
            print('publication database: publisher membership unresolved; exact-resource recovery required;',
                  error.primary_category or 'no primary operation failure')
        if isinstance(error, db.NetworkAttestationError):
            print(error.diagnostic())
        print('publication database: rehearsal blocked or failed; owned resources may require review')
        return 2


if __name__ == '__main__':
    raise SystemExit(main())
