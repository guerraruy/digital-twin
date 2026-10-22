"""Real PostgreSQL definitions. Executed only by the B2-authorized harness.

No pytest auto-discovery, database driver, provider requests or import side effects.
Assertions below require real SQL results; offline generation proves no DB behavior.
"""
import copy
from functools import cache
import importlib.util
import json
from pathlib import Path
from uuid import UUID

from knowledge.database_harness import GROUPS, IDENTITIES, MIGRATIONS
from knowledge.database_target import IsolationError

TABLES = ('sources', 'documents', 'document_chunks', 'corpus_releases', 'corpus_release_documents')
JSON_COLUMNS = frozenset(('config', 'metadata', 'manifest'))


@cache
def seed_module():
    spec = importlib.util.spec_from_file_location('synthetic_seed', Path(__file__).with_name('synthetic_seed.py'))
    module = importlib.util.module_from_spec(spec); spec.loader.exec_module(module)
    return module


def literal(value):
    if value is None:
        return 'null'
    if type(value) is int:
        return str(value)
    if isinstance(value, (dict, list)):
        value = json.dumps(value, ensure_ascii=True, allow_nan=False, separators=(',', ':'))
    return "'" + str(value).replace("'", "''") + "'"


def column_literal(key, value):
    """Encode JSONB by column, including scalar negatives; None tests SQL NULL."""
    if key in JSON_COLUMNS and value is not None:
        encoded = json.dumps(value, ensure_ascii=True, allow_nan=False, separators=(',', ':'))
        return literal(encoded) + '::jsonb'
    return literal(value) + ('::extensions.vector' if key == 'embedding' else '')


def insert(table, row):
    if table not in TABLES:
        raise IsolationError()
    # All identifiers originate in the fixed synthetic mapping, never CLI input.
    if not row.keys() <= allowed_columns()[table] | {'source_url'}:
        raise IsolationError()
    values = [column_literal(key, value) for key, value in row.items()]
    return f"insert into public.{table} ({', '.join(row)}) values ({', '.join(values)});"


@cache
def allowed_columns():
    seed = seed_module()
    return {table: frozenset(records[0]) for table, records in seed.rows(seed.synthetic_fixture()).items()}


def missing_document_member(rows):
    """Only the document/source FK is invalid; existing release/source keys are free."""
    document_id = str(UUID(int=99999, version=4))
    if (any(row['id'] == document_id for row in rows['documents']) or
            any(row['document_id'] == document_id for row in rows['corpus_release_documents'])):
        raise IsolationError()
    occupied = {(row['corpus_release_id'], row['source_id'])
                for row in rows['corpus_release_documents']}
    for release in sorted(rows['corpus_releases'], key=lambda row: row['id']):
        for source in sorted(rows['sources'], key=lambda row: row['id']):
            if (release['id'], source['id']) not in occupied:
                return {'corpus_release_id': release['id'], 'document_id': document_id,
                        'source_id': source['id']}
    raise IsolationError()  # Never fall back to a conflicting or invented parent.


def actor(identity, sql):
    return f'set role {GROUPS[identity]};\n' + sql


def require(value, expected):
    if value != expected:
        raise IsolationError()


def failure_injection(raw):
    if not raw.rstrip().endswith('commit;'):
        raise IsolationError()
    return raw.rstrip()[:-len('commit;')] + "do $fault$ begin raise exception 'Synthetic migration fault'; end $fault$;\ncommit;"


def verify(harness):
    """No superuser result is used as proof of restricted-role authorization."""
    seed = seed_module()
    fixture = seed.synthetic_fixture()
    rows = seed.rows(fixture)
    # Failure in 001 must roll back ALL five tables and grants, not commit a prefix.
    harness.sql('migration', failure_injection(harness._migrations[MIGRATIONS[0]].decode()), expected_state='P0001')
    for table in TABLES:
        require(harness.sql('admin', f"select to_regclass('public.{table}') is null;"), 't')
    require(harness.receipts, [])
    harness.apply_migration(MIGRATIONS[0])
    # Failure in 002 must leave no partial policies or indexer SELECT grant.
    harness.sql('migration', failure_injection(harness._migrations[MIGRATIONS[1]].decode()), expected_state='P0001')
    require(harness.sql('admin', "select count(*) from pg_policies where schemaname='public';"), '0')
    require(harness.sql('admin', "select has_table_privilege('digital_twin_indexer','public.sources','SELECT');"), 'f')
    require(harness.receipts, [MIGRATIONS[0]])
    harness.apply_migration(MIGRATIONS[1])
    require(harness.receipts, list(MIGRATIONS))
    require(harness.sql('admin', "select string_agg(tablename,',' order by tablename) from pg_tables where schemaname='public';"), ','.join(sorted(TABLES)))
    require(harness.sql('admin', "select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and c.relrowsecurity and c.relforcerowsecurity;"), '5')
    require(harness.sql('admin', "select count(*) from pg_tables where schemaname='public' and tableowner='digital_twin_owner';"), '5')
    # Replaying raw CREATE exposes drift; never idempotently hide existing objects.
    harness.sql('migration', harness._migrations[MIGRATIONS[0]].decode(), expected_state='42P07')
    require(harness.receipts, list(MIGRATIONS))

    for identity in GROUPS:
        group = GROUPS[identity]
        require(harness.sql(identity, "select rolsuper, rolbypassrls, rolcreatedb, rolcreaterole, rolreplication from pg_roles where rolname=session_user;"), 'f|f|f|f|f')
        require(harness.sql(identity, "select string_agg(r.rolname,',' order by r.rolname) from pg_auth_members m join pg_roles r on r.oid=m.roleid join pg_roles u on u.oid=m.member where u.rolname=session_user;"), group)
        expected = f"{IDENTITIES[identity]}|{group}|f|f"
        require(harness.sql(identity, actor(identity, "select session_user, current_user, rolsuper, rolbypassrls from pg_roles where rolname=current_user;")), expected)
        for elevation in ('postgres', 'digital_twin_owner'):
            if identity != 'migration':
                harness.sql(identity, 'set role ' + elevation + ';', expected_state='42501')
        if identity != 'migration':
            harness.sql(identity, 'create role forbidden_role;', expected_state='42501')
            harness.sql(identity, actor(identity, 'create table public.forbidden_table (id int);'), expected_state='42501')
            harness.sql(identity, 'grant digital_twin_owner to ' + IDENTITIES[identity] + ';', expected_state='42501')
        harness.sql(identity, 'update harness.identity set nonce=nonce;', expected_state='42501')

    # Actual restricted sessions must fail for EVERY application table.
    for identity in ('anonymous', 'authenticated', 'runtime'):
        for table in TABLES:
            column = next(iter(rows[table][0]))
            for statement in (f'select * from public.{table};', f'delete from public.{table};',
                              f'update public.{table} set {column}={column};',
                              insert(table, rows[table][0])):
                harness.sql(identity, actor(identity, statement), expected_state='42501')
        harness.sql(identity, actor(identity, "update public.corpus_releases set status='ready';"), expected_state='42501')

    # The accepted generator defaults to rollback; real rehearsal must leave zero.
    harness.sql('indexer', seed.sql_seed(fixture))
    require(harness.sql('admin', 'select count(*) from public.sources;'), '0')
    # Persist only these synthetic rows in this owned disposable database.
    statements = ['begin;', 'set local role digital_twin_indexer;']
    statements += [insert(table, row) for table, records in rows.items() for row in records]
    harness.sql('indexer', '\n'.join(statements + ['commit;']))
    for table, records in rows.items():
        require(harness.sql('indexer', actor('indexer', f'select count(*) from public.{table};')), str(len(records)))
        harness.sql('indexer', actor('indexer', insert(table, records[0])), expected_state='23505')
    require(harness.sql('indexer', actor('indexer', 'select count(*) from public.document_chunks where extensions.vector_dims(embedding)=1024;')), str(len(rows['document_chunks'])))
    require(harness.sql('indexer', actor('indexer', "select count(*) from (select chunk_key from public.document_chunks c join public.documents d on d.id=c.document_id where d.source_id='canonical-cv' group by chunk_key having count(distinct c.id)=2 and count(distinct d.revision_key)=2) x;")), str(sum(1 for c in rows['document_chunks'] if c['document_id'] == rows['documents'][0]['id'])))

    base = rows['document_chunks'][0]
    mutations = [('embedding', [0.0] * 1023, '22000'), ('embedding', [0.0] * 1025, '22000'),
                 ('embedding', '[NaN,' + ','.join(['0'] * 1023) + ']', '22000'),
                 ('embedding', '[Infinity,' + ','.join(['0'] * 1023) + ']', '22000'),
                 ('embedding', '[-Infinity,' + ','.join(['0'] * 1023) + ']', '22000'),
                 ('id', 'not-a-uuid', '22P02'), ('embedding_fingerprint', None, '23502'), ('embedding_fingerprint', 'invalid', '23514'),
                 ('source_locale', 'fr-FR', '23514'), ('token_count', 0, '23514'), ('token_count', 801, '23514')]
    for field, value, state in mutations:
        row = {**base, 'id': str(UUID(int=9000, version=4)), field: value}
        harness.sql('indexer', actor('indexer', insert('document_chunks', row)), expected_state=state)
    # Malformed JSON is a parser rejection, distinct from valid JSON of a bad shape.
    harness.sql('admin', "select 'scalar'::jsonb;", expected_state='22P02')
    # Structured JSON, ordered membership, bigint and missing descriptor cases.
    for value in (None, [], 'scalar', 1, {'chunk': []}):
        harness.sql('admin', insert('document_chunks', {**base, 'metadata': value}), expected_state='23502' if value is None else '23514')
    for refs in (None, {}, 'scalar', [], [None], [7], [[]], [{}], [''], [' \t\u00a0\ufeff']):
        row = copy.deepcopy(base); row['metadata']['chunk']['provenance']['normalized_refs'] = refs
        harness.sql('indexer', actor('indexer', insert('document_chunks', row)), expected_state='23514')
    for field, value in [('preprocessing_fingerprint', None), ('preprocessing_fingerprint', 'invalid'),
                         ('preprocessing_fingerprint', 7), ('tokenizer_fingerprint', None),
                         ('unit_key', {}), ('grouping_policy_version', 'other'),
                         ('ordered_chunk_keys', None), ('ordered_chunk_keys', {}),
                         ('ordered_chunk_keys', []), ('ordered_chunk_keys', [base['chunk_key'] + '/wrong']), ('ordered_chunk_keys', [[base['chunk_key']]])]:
        row = copy.deepcopy(base); row['metadata']['context_group'][field] = value
        harness.sql('indexer', actor('indexer', insert('document_chunks', row)), expected_state='23514')
    for position in (-1, 2147483647, 2147483648, 9007199254740991):
        row = copy.deepcopy(base); row['group_position'] = position
        row['metadata']['chunk']['group_position'] = position
        harness.sql('indexer', actor('indexer', insert('document_chunks', row)), expected_state='23514')
    for field in ('raw_source_hash', 'parser_fingerprint'):
        row = {**rows['documents'][0], field: None}
        harness.sql('indexer', actor('indexer', insert('documents', row)), expected_state='23502')
    # FORCE RLS applies to the ordinary migration login after SET ROLE owner.
    require(harness.sql('migration', actor('migration', 'select count(*) from public.sources;')), '0')
    harness.sql('migration', actor('migration', insert('sources', rows['sources'][0])), expected_state='42501')
    for field in ('id', 'kind', 'source_path'):
        harness.sql('indexer', actor('indexer', f'update public.sources set {field}={field};'), expected_state='42501')
    for field, value in [('embedding_fingerprint', None), ('embedding_fingerprint', 'invalid')]:
        harness.sql('indexer', actor('indexer', insert('corpus_releases', {**rows['corpus_releases'][0], field: value})), expected_state='23502' if value is None else '23514')
    # Constraint evidence under admin is distinct from authorization evidence.
    harness.sql('admin', insert('corpus_releases', {**rows['corpus_releases'][0], 'status': 'published'}), expected_state='23514')
    for state in ('ready', 'failed'):
        harness.sql('indexer', actor('indexer', insert('corpus_releases', {**rows['corpus_releases'][0], 'status': state})), expected_state='42501')
    member = missing_document_member(rows)
    harness.sql('admin', insert('corpus_release_documents', member), expected_state='23503')
    # Same source's second revision cannot ambiguously join the first release.
    member = {**rows['corpus_release_documents'][-1], 'corpus_release_id': rows['corpus_releases'][0]['id']}
    harness.sql('indexer', actor('indexer', insert('corpus_release_documents', member)), expected_state='23505')
    wrong_release = {'id': 'c' * 64, 'embedding_fingerprint': 'd' * 64, 'status': 'indexing', 'manifest': {'synthetic': True}}
    harness.sql('indexer', actor('indexer', insert('corpus_releases', wrong_release)))
    member = {**rows['corpus_release_documents'][0], 'corpus_release_id': wrong_release['id']}
    harness.sql('indexer', actor('indexer', insert('corpus_release_documents', member)), expected_state='42501')
    for table in TABLES:
        harness.sql('indexer', actor('indexer', f'delete from public.{table};'), expected_state='42501')
        harness.sql('indexer', actor('indexer', f'truncate public.{table};'), expected_state='42501')
    harness.sql('indexer', actor('indexer', 'update public.documents set metadata=metadata;'), expected_state='42501')
    harness.sql('indexer', actor('indexer', 'update public.document_chunks set content=content;'), expected_state='42501')
    harness.sql('indexer', actor('indexer', "update public.corpus_releases set status='ready';"), expected_state='42501')
    source_id = rows['sources'][0]['id']
    harness.sql('indexer', actor('indexer', f"update public.sources set status='revoked' where id='{source_id}';"))
    harness.sql('indexer', actor('indexer', insert('documents', rows['documents'][0])), expected_state='42501')
    # Explicit rollback of an otherwise valid source INSERT.
    rollback = {'id': 'rollback-source', 'kind': 'course', 'visibility': 'public', 'status': 'approved',
                'source_path': 'content/courses/rollback-source.md', 'config': {'synthetic': True}}
    harness.sql('indexer', 'begin; set local role digital_twin_indexer; ' + insert('sources', rollback) + ' rollback;')
    require(harness.sql('admin', "select count(*) from public.sources where id='rollback-source';"), '0')
