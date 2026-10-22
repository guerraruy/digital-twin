"""Offline SQL-fixture serialization checks, never PostgreSQL constraint evidence."""
import copy
import importlib.util
import json
from pathlib import Path
import re

import pytest

from knowledge import database_harness as db
from knowledge.database_target import IsolationError

spec = importlib.util.spec_from_file_location('database_cases', db.ROOT / 'supabase/tests/database_cases.py')
cases = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cases)


@pytest.fixture(autouse=True)
def no_docker_transport(monkeypatch):
    def denied(*args, **kwargs):
        raise AssertionError('Docker subprocesses are forbidden in fixture construction tests')
    monkeypatch.setattr(db, 'Process', denied)


def json_value(expression):
    """Decode a standard-conforming SQL string literal without executing SQL."""
    match = re.fullmatch(r"'((?:[^']|'')*)'::jsonb", expression)
    assert match is not None, 'Expected an explicitly typed JSONB literal'
    return json.loads(match[1].replace("''", "'"))


@pytest.mark.parametrize('column', ['metadata', 'config', 'manifest'])
@pytest.mark.parametrize('value', [
    'scalar', '', 'null', 'bad { json', 1, 0, -1, 1.25, True, False,
    [], {}, {'chunk': []}, [None, 'scalar', 1],
    {'anchor': None, 'text': "Synthetic O'Brien \\ path\nline\t\"quoted\" é"},
])
def test_jsonb_scalars_and_structures_round_trip_without_changing_type(column, value):
    encoded = cases.column_literal(column, value)
    decoded = json_value(encoded)
    assert decoded == value and type(decoded) is type(value)


@pytest.mark.parametrize('column', ['metadata', 'config', 'manifest'])
def test_top_level_none_is_sql_null_but_nested_none_is_json_null(column):
    assert cases.column_literal(column, None) == 'null'
    assert json_value(cases.column_literal(column, {'anchor': None})) == {'anchor': None}
    assert json_value(cases.column_literal(column, 'null')) == 'null'  # A JSON string, not JSON null.


@pytest.mark.parametrize('value', [float('nan'), float('inf'), float('-inf'), {'invalid': float('nan')}])
def test_nonfinite_json_fixtures_are_rejected_before_sql_generation(value):
    with pytest.raises(ValueError):
        cases.column_literal('metadata', value)


@pytest.mark.parametrize('column,value,expected', [
    ('source_url', None, 'null'), ('token_count', 7, '7'),
    ('content', 'scalar', "'scalar'"), ('source_path', "Synthetic O'Brien", "'Synthetic O''Brien'"),
    ('embedding', [1.0, 0.0], "'[1.0,0.0]'::extensions.vector"),
])
def test_non_json_columns_keep_existing_encoding(column, value, expected):
    assert cases.column_literal(column, value) == expected


@pytest.mark.parametrize('table,column', [
    ('sources', 'config'), ('documents', 'metadata'),
    ('document_chunks', 'metadata'), ('corpus_releases', 'manifest'),
])
def test_insert_uses_json_column_semantics_for_negative_scalar_cases(table, column):
    # Partial rows are intentional construction examples; no database is involved.
    assert cases.insert(table, {column: 'scalar'}).endswith("values ('\"scalar\"'::jsonb);")
    assert cases.insert(table, {column: 1}).endswith("values ('1'::jsonb);")
    assert cases.insert(table, {column: None}).endswith('values (null);')


def test_all_valid_seed_json_columns_preserve_provenance_groups_and_optional_fields():
    seed = cases.seed_module()
    fixture = seed.synthetic_fixture()
    tables = seed.rows(fixture)
    original = copy.deepcopy(tables)
    for table, records in tables.items():
        for row in records:
            sql = cases.insert(table, row)
            for key in cases.JSON_COLUMNS & row.keys():
                encoded = cases.column_literal(key, row[key])
                assert encoded in sql and json_value(encoded) == row[key]
    assert tables == original  # No fabricated anchors, optional fields or mutation.
    for row, stored in zip(tables['document_chunks'], fixture['document_chunks']):
        metadata = json_value(cases.column_literal('metadata', row['metadata']))
        assert metadata == {'chunk': stored['chunk'], 'context_group': stored['context_group']}
        assert metadata['chunk']['provenance'] == stored['chunk']['provenance']
        assert metadata['context_group']['ordered_chunk_keys'] == stored['context_group']['ordered_chunk_keys']


def test_nested_invalid_provenance_and_group_values_remain_valid_json():
    # Invalid structure is deliberate; serialization must not change its semantics.
    for invalid in (None, {}, 'scalar', [], [None], [7], [[]], [{}], ['']):
        value = {'chunk': {'provenance': {'normalized_refs': invalid}},
                 'context_group': {'ordered_chunk_keys': invalid}}
        assert json_value(cases.column_literal('metadata', value)) == value


def test_all_prepared_cases_construct_offline_and_keep_check_vs_parse_expectations(monkeypatch):
    class ConstructionOnly:
        """Record authored statements. No simulated SQL execution or DB results."""
        def __init__(self):
            self.receipts = []
            self._migrations = db.migration_bytes()
            self.statements = []

        def sql(self, identity, statement, **kwargs):
            self.statements.append((identity, statement, kwargs.get('expected_state')))
            return ''

        def apply_migration(self, name):
            self.receipts.append(name)

    # SQL/result assertions are explicitly outside this offline construction test.
    monkeypatch.setattr(cases, 'require', lambda *_: None)
    recorder = ConstructionOnly()
    cases.verify(recorder)
    base = cases.seed_module().rows(cases.seed_module().synthetic_fixture())['document_chunks'][0]
    for value in (None, [], 'scalar', 1, {'chunk': []}):
        statement = cases.insert('document_chunks', {**base, 'metadata': value})
        expected = '23502' if value is None else '23514'
        assert ('admin', statement, expected) in recorder.statements
    # Genuine malformed input is a separate parser case, never a relaxed CHECK expectation.
    assert ('admin', "select 'scalar'::jsonb;", '22P02') in recorder.statements


def test_unknown_tables_and_columns_remain_rejected():
    with pytest.raises(IsolationError):
        cases.insert('untrusted; drop table sources', {'metadata': {}})
    with pytest.raises(IsolationError):
        cases.insert('document_chunks', {'untrusted; drop table sources': {}})


def membership_preconditions(rows, member):
    """Fixture key/reference checks only, never a SQL engine or RLS simulation."""
    defects = set()
    if member['corpus_release_id'] not in {r['id'] for r in rows['corpus_releases']}:
        defects.add('release_fk')
    if (member['document_id'], member['source_id']) not in {(d['id'], d['source_id']) for d in rows['documents']}:
        defects.add('document_source_fk')
    if (member['corpus_release_id'], member['document_id']) in {
            (m['corpus_release_id'], m['document_id']) for m in rows['corpus_release_documents']}:
        defects.add('primary_key')
    if (member['corpus_release_id'], member['source_id']) in {
            (m['corpus_release_id'], m['source_id']) for m in rows['corpus_release_documents']}:
        defects.add('release_source_unique')
    return defects


@pytest.fixture
def synthetic_rows():
    seed = cases.seed_module()
    return seed.rows(seed.synthetic_fixture())


def test_missing_document_probe_has_only_the_intended_reference_defect(synthetic_rows):
    before = copy.deepcopy(synthetic_rows)
    member = cases.missing_document_member(synthetic_rows)
    assert member['document_id'] == str(cases.UUID(int=99999, version=4))
    assert all(type(value) is str and value for value in member.values())
    assert membership_preconditions(synthetic_rows, member) == {'document_source_fk'}
    # Fixed existing seed has one free release/source pair: second release and course.
    assert member['corpus_release_id'] == 'b' * 64
    assert member['source_id'] == 'course-synthetic'
    assert synthetic_rows == before


def test_previous_fk_probe_would_also_violate_the_unique_key(synthetic_rows):
    old = {**synthetic_rows['corpus_release_documents'][0],
           'document_id': str(cases.UUID(int=99999, version=4))}
    assert membership_preconditions(synthetic_rows, old) == {'document_source_fk', 'release_source_unique'}


def test_missing_document_selection_is_independent_of_seed_record_order(synthetic_rows):
    expected = cases.missing_document_member(synthetic_rows)
    reordered = {table: list(reversed(records)) for table, records in synthetic_rows.items()}
    assert cases.missing_document_member(reordered) == expected


@pytest.mark.parametrize('collision', ['document', 'membership'])
def test_missing_document_probe_rejects_reserved_identity_collisions(synthetic_rows, collision):
    member = cases.missing_document_member(synthetic_rows)
    if collision == 'document':
        synthetic_rows['documents'].append({**synthetic_rows['documents'][0], 'id': member['document_id']})
    else:
        synthetic_rows['corpus_release_documents'].append(member)
    with pytest.raises(IsolationError):
        cases.missing_document_member(synthetic_rows)


def test_missing_document_probe_rejects_exhausted_parent_pairs(synthetic_rows):
    for release in synthetic_rows['corpus_releases']:
        for source in synthetic_rows['sources']:
            document = next(d for d in synthetic_rows['documents'] if d['source_id'] == source['id'])
            member = {'corpus_release_id': release['id'], 'source_id': source['id'], 'document_id': document['id']}
            if not membership_preconditions(synthetic_rows, member):
                synthetic_rows['corpus_release_documents'].append(member)
    with pytest.raises(IsolationError):
        cases.missing_document_member(synthetic_rows)


def test_ambiguous_revision_membership_is_only_a_unique_key_negative(synthetic_rows):
    member = {**synthetic_rows['corpus_release_documents'][-1],
              'corpus_release_id': synthetic_rows['corpus_releases'][0]['id']}
    assert membership_preconditions(synthetic_rows, member) == {'release_source_unique'}
    release = synthetic_rows['corpus_releases'][0]
    assert release['status'] == 'indexing'
    assert any(c['document_id'] == member['document_id'] and
               c['embedding_fingerprint'] == release['embedding_fingerprint']
               for c in synthetic_rows['document_chunks'])


def test_incompatible_fingerprint_probe_has_valid_keys_and_references(synthetic_rows):
    release = {'id': 'c' * 64, 'embedding_fingerprint': 'd' * 64,
               'status': 'indexing', 'manifest': {'synthetic': True}}
    assert all(r['id'] != release['id'] for r in synthetic_rows['corpus_releases'])
    synthetic_rows['corpus_releases'].append(release)
    member = {**synthetic_rows['corpus_release_documents'][0], 'corpus_release_id': release['id']}
    assert membership_preconditions(synthetic_rows, member) == set()
    source = next(s for s in synthetic_rows['sources'] if s['id'] == member['source_id'])
    assert source['visibility'] == 'public' and source['status'] == 'approved'
    assert any(c['document_id'] == member['document_id'] for c in synthetic_rows['document_chunks'])
    assert not any(c['document_id'] == member['document_id'] and
                   c['embedding_fingerprint'] == release['embedding_fingerprint']
                   for c in synthetic_rows['document_chunks'])


def constructed_cases(monkeypatch):
    class ConstructionOnly:
        def __init__(self):
            self.receipts = []
            self._migrations = db.migration_bytes()
            self.statements = []

        def sql(self, identity, statement, **kwargs):
            self.statements.append((identity, statement, kwargs.get('expected_state')))
            return ''

        def apply_migration(self, name):
            self.sql('migration', self._migrations[name].decode())
            self.receipts.append(name)

    monkeypatch.setattr(cases, 'require', lambda *_: None)
    recorder = ConstructionOnly()
    cases.verify(recorder)
    return recorder.statements


def test_complete_two_build_construction_is_deterministic_and_keeps_all_expected_states(monkeypatch):
    from collections import Counter
    first = constructed_cases(monkeypatch)
    second = constructed_cases(monkeypatch)
    assert first == second and len(first) == 208
    assert Counter(state for _, _, state in first if state) == {
        'P0001': 2, '42P07': 1, '42501': 109, '23505': 6,
        '22000': 5, '22P02': 2, '23502': 5, '23514': 35, '23503': 1}
    rows = cases.seed_module().rows(cases.seed_module().synthetic_fixture())
    member = cases.missing_document_member(rows)
    assert first[187] == ('admin', cases.insert('corpus_release_documents', member), '23503')


def test_unreached_membership_revocation_and_rollback_case_preconditions(monkeypatch, synthetic_rows):
    statements = constructed_cases(monkeypatch)
    tail = statements[188:]
    assert len(tail) == 20
    release_setup = next(i for i, (_, sql, state) in enumerate(tail)
                         if state is None and 'insert into public.corpus_releases' in sql)
    incompatible_member = next(i for i, (_, sql, state) in enumerate(tail)
                               if state == '42501' and 'insert into public.corpus_release_documents' in sql)
    assert release_setup < incompatible_member
    revoke = next(i for i, (_, sql, state) in enumerate(tail) if state is None and "status='revoked'" in sql)
    revoked_document = next(i for i, (_, sql, state) in enumerate(tail)
                            if state == '42501' and 'insert into public.documents' in sql)
    assert revoke < revoked_document
    assert tail[-2][1].startswith('begin; set local role digital_twin_indexer;')
    assert tail[-2][1].endswith(' rollback;') and tail[-1][0] == 'admin'
    assert not any(s['id'] == 'rollback-source' or s['source_path'] == 'content/courses/rollback-source.md'
                   for s in synthetic_rows['sources'])
