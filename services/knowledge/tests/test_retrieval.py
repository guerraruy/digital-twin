"""Offline M1-08 fixture/contract checks; these do not execute or parse SQL."""
import hashlib
import importlib.util
from pathlib import Path

import pytest

from knowledge import database_harness as db
from knowledge.database_target import IsolationError

ROOT = Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location('retrieval_cases', ROOT / 'supabase/tests/retrieval_cases.py')
cases = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cases)
SQL = (ROOT / 'supabase/migrations' / cases.MIGRATION).read_text()


@pytest.fixture(autouse=True)
def deny_integration(monkeypatch):
    def denied(*args, **kwargs):
        pytest.fail('Offline tests must not contact Docker or PostgreSQL')
    monkeypatch.setattr(db.Process, '__init__', denied)
    import psycopg
    monkeypatch.setattr(psycopg, 'connect', denied)


def test_accepted_migrations_and_dependencies_are_unchanged():
    import subprocess
    accepted_migrations = (
        *cases.MIGRATIONS,
        '20261204000100_release_admission.sql',
        '20261204000200_revision_withdrawals.sql',
    )
    baseline_revision = 'af1acee5222864591892443631f230b7ef4ee2f5'
    for path in [*(f'supabase/migrations/{name}' for name in accepted_migrations),
                 'services/knowledge/pyproject.toml', 'services/knowledge/uv.lock']:
        baseline = subprocess.run(['git', 'show', f'{baseline_revision}:{path}'],
            cwd=ROOT, check=True, capture_output=True).stdout
        assert hashlib.sha256((ROOT / path).read_bytes()).digest() == hashlib.sha256(baseline).digest()
    expected_migrations = (*accepted_migrations, '20261207000100_curated_projects.sql')
    assert tuple(p.name for p in sorted((ROOT / 'supabase/migrations').glob('*.sql'))) == expected_migrations


def test_migration_has_only_existing_definer_and_rpc_privileges():
    assert 'create role ' not in SQL.lower()
    assert 'create policy ' not in SQL.lower()
    assert 'grant select ' not in SQL.lower()
    assert 'security definer stable parallel unsafe' in SQL
    assert 'set search_path = pg_catalog, pg_temp' in SQL
    assert 'set row_security = on' in SQL
    assert 'owner to digital_twin_publisher' in SQL
    assert SQL.rstrip().endswith('commit;')


def test_fixture_has_distinct_release_members_and_real_metadata():
    rows, releases = cases.fixture()
    first, second = cases.expected_rows(), cases.expected_rows(1)
    assert first and second
    # Unchanged course revisions may legitimately belong to both releases;
    # the two CV revisions must retain distinct version-specific citation IDs.
    first_cv = {c['id'] for c in first if c['metadata']['chunk']['source_id'] == 'canonical-cv'}
    second_cv = {c['id'] for c in second if c['metadata']['chunk']['source_id'] == 'canonical-cv'}
    assert first_cv and second_cv and first_cv.isdisjoint(second_cv)
    assert releases[0][0].release_id != releases[1][0].release_id
    assert len({c['evidence_kind'] for c in first}) > 1
    assert all(len(c['embedding']) == 1024 for c in rows['document_chunks'])
    for c in first + second:
        chunk = c['metadata']['chunk']
        assert chunk['citation']['anchor']
        assert chunk['provenance']['normalized_refs']
        assert chunk['attribution']['source_id'] == chunk['source_id']
        assert c['chunk_key'] in c['metadata']['context_group']['ordered_chunk_keys']


def test_cases_construct_deterministically_and_cover_security_boundaries():
    prepared = cases.acceptance_cases()
    assert prepared == cases.acceptance_cases()
    names = {c.name for c in prepared}
    assert len(names) == len(prepared)
    assert {'reject-indexing', 'reject-failed', 'approved-ready-exact-order',
            'second-ready-release-isolated', 'exact-citation-provenance-and-distance',
            'runtime-cannot-set-digital_twin_publisher', 'current-path-mismatch'} <= names
    for identity in ('anonymous', 'authenticated', 'indexer', 'migration'):
        case = next(c for c in prepared if c.name == 'denied-rpc-' + identity)
        assert case.identity == identity and case.expected_state == '42501'
    assert len([c for c in prepared if c.name.startswith('current-approval-')]) == 6
    assert all(c.after_admin for c in prepared if c.before_admin)
    assert all(c.expected_output is not None or c.expected_state for c in prepared)


def test_ordinality_and_literal_metadata_expectations_do_not_compute_sql_results():
    prepared = {c.name: c for c in cases.acceptance_cases()}
    order = prepared['approved-ready-exact-order']
    assert 'with ordinality' in order.sql and 'order by ordinality' in order.sql
    assert order.expected_output == ','.join(c['id'] for c in cases.expected_rows()[:20])
    metadata = prepared['exact-citation-provenance-and-distance'].sql
    for c in cases.expected_rows()[:20]:
        assert cases.publication().previous_cases().literal(c['metadata']) + '::jsonb' in metadata
        assert c['id'] in metadata


def test_verify_refuses_unmigrated_or_nonempty_target_before_seed():
    class Unmigrated:
        receipts = []
        def sql(self, *args, **kwargs):
            pytest.fail('No SQL before migration receipt check')
    with pytest.raises(IsolationError):
        cases.verify(Unmigrated())
    class Nonempty:
        receipts = list(cases.MIGRATIONS)
        def sql(self, identity, sql):
            assert identity == 'admin' and sql.startswith('select count(*) from public.')
            return '1'
    with pytest.raises(IsolationError):
        cases.verify(Nonempty())


def test_fixture_sql_uses_only_typed_parameters_and_closed_argument_names():
    sql = cases.rpc(filters="'{\"source_id\":\"course-synthetic\"}'::jsonb")
    assert all(name + ' =>' in sql for name in (
        'query_embedding', 'corpus_release_id', 'embedding_fingerprint', 'match_count', 'filters'))
    assert '::extensions.vector' in sql
    with pytest.raises(ValueError):
        cases.rpc(arbitrary_sql='bad')


def test_complete_suite_constructs_seed_and_cleanup_without_transport(monkeypatch):
    # Record statements only; disabling result comparisons here is intentional.
    # This checks construction/order, and provides no simulated SQL/RLS evidence.
    class ConstructionOnly:
        receipts = list(cases.MIGRATIONS)
        def __init__(self):
            self.statements = []
        def sql(self, identity, sql, **kwargs):
            self.statements.append((identity, sql, kwargs))
            return ''
    previous = cases.publication().previous_cases()
    monkeypatch.setattr(previous, 'require', lambda *args: None)
    recorder = ConstructionOnly()
    cases.verify(recorder)
    statements = recorder.statements
    assert all(identity == 'admin' and sql.startswith('select count(*)')
               for identity, sql, _ in statements[:5])
    assert 'set local role digital_twin_indexer' in statements[5][1]
    assert 'create schema retrieval_shadow' in statements[8][1]
    prepared = cases.acceptance_cases()
    assert len(statements) == 9 + len(prepared) + 2 * sum(bool(c.before_admin) for c in prepared)
    index = 9
    for c in prepared:
        if c.before_admin:
            assert statements[index][1] == c.before_admin
            index += 1
        assert statements[index] == (c.identity, c.sql, {'expected_state': c.expected_state})
        if c.after_admin:
            assert statements[index + 1][1] == c.after_admin
            index += 1
        index += 1
    assert index == len(statements)
