"""Offline contract/isolation regressions; no SQL execution or RLS proof."""
import copy
import importlib.util
from pathlib import Path

import pytest

from knowledge.database_target import (IsolationError, connection_environment,
                                       require_disposable_identity, validate_target)
from knowledge.storage_contract import StorageContractError, validate_storage_fixture
from knowledge.manifest import normalize_sources
from knowledge.validation import SourceError

ROOT = Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location('synthetic_seed', ROOT / 'supabase/tests/synthetic_seed.py')
seed = importlib.util.module_from_spec(spec)
spec.loader.exec_module(seed)


@pytest.fixture(scope='module')
def fixture():
    return seed.synthetic_fixture()


def test_two_revisions_share_semantic_keys_but_not_version_ids(fixture):
    value = validate_storage_fixture(fixture)
    assert len(value.documents) == 3 and len(value.corpus_releases) == 2
    cv = [d for d in value.documents if d.revision.source_type == 'cv']
    assert cv[0].revision.document_revision != cv[1].revision.document_revision
    first = {c.chunk.chunk_key: c for c in value.document_chunks if c.document_id == cv[0].id}
    second = {c.chunk.chunk_key: c for c in value.document_chunks if c.document_id == cv[1].id}
    assert first.keys() == second.keys()
    assert all(first[key].id != second[key].id for key in first)
    assert first['canonical-cv/cv-section/summary/part/0'].chunk.content_hash != second['canonical-cv/cv-section/summary/part/0'].chunk.content_hash


def test_seed_mapping_preserves_existing_contracts(fixture):
    tables = seed.rows(fixture)
    assert len(tables) == 5
    assert fixture['corpus_releases'][0]['embedding_fingerprint'] == '107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c'
    for stored, row in zip(fixture['document_chunks'], tables['document_chunks']):
        assert row['metadata'] == {'chunk': stored['chunk'], 'context_group': stored['context_group']}
        assert row['embedding'] == stored['vector']
        assert len(row['embedding']) == 1024
        assert row['embedding_fingerprint'] == fixture['corpus_releases'][0]['embedding_fingerprint']
    sql = seed.sql_seed(fixture)
    assert sql.startswith('-- Synthetic only.') and sql.endswith('rollback; -- Default rehearsal leaves no seeded state. Review before any change.\n')
    assert 'set local role digital_twin_indexer;' in sql
    assert 'on conflict' not in sql and 'delete from' not in sql
    assert 'Synthetic Candidate' not in sql  # Metadata title/name is not a source dump.


@pytest.mark.parametrize('dimension', [0, 1023, 1025])
def test_bad_vector_dimensions(fixture, dimension):
    changed = copy.deepcopy(fixture)
    changed['document_chunks'][0]['vector'] = [0.0] * dimension
    with pytest.raises(StorageContractError):
        validate_storage_fixture(changed)


@pytest.mark.parametrize('number', [True, '1', float('nan'), float('inf')])
def test_non_numeric_or_non_finite_vectors(fixture, number):
    changed = copy.deepcopy(fixture)
    changed['document_chunks'][0]['vector'][0] = number
    with pytest.raises(StorageContractError):
        validate_storage_fixture(changed)


@pytest.mark.parametrize('table,field,value', [
    ('document_chunks', 'embedding_fingerprint', None),
    ('document_chunks', 'embedding_fingerprint', 'c' * 64),
    ('document_chunks', 'embedding_fingerprint', 'invalid'),
    ('corpus_releases', 'embedding_fingerprint', 'c' * 64),
    ('corpus_releases', 'status', 'published'),
    ('document_chunks', 'id', 'not-a-uuid'),
    ('corpus_release_documents', 'source_id', 'unregistered'),
    ('corpus_release_documents', 'document_id', '00000000-0000-4000-8000-000000000099'),
])
def test_invalid_relational_values(fixture, table, field, value):
    changed = copy.deepcopy(fixture)
    if value is None:
        del changed[table][0][field]
    else:
        changed[table][0][field] = value
    with pytest.raises(StorageContractError):
        validate_storage_fixture(changed)


@pytest.mark.parametrize('table', ['sources', 'documents', 'document_chunks', 'corpus_releases', 'corpus_release_documents'])
def test_duplicate_identities(fixture, table):
    changed = copy.deepcopy(fixture)
    changed[table].append(copy.deepcopy(changed[table][0]))
    with pytest.raises(StorageContractError):
        validate_storage_fixture(changed)


def test_ambiguous_release_source_revision(fixture):
    changed = copy.deepcopy(fixture)
    member = copy.deepcopy(changed['corpus_release_documents'][-1])
    member['corpus_release_id'] = changed['corpus_releases'][0]['id']
    changed['corpus_release_documents'].append(member)
    with pytest.raises(StorageContractError):
        validate_storage_fixture(changed)


@pytest.mark.parametrize('table', ['documents', 'document_chunks'])
def test_semantic_uniqueness_even_with_a_different_uuid(fixture, table):
    changed = copy.deepcopy(fixture)
    duplicate = copy.deepcopy(changed[table][0])
    duplicate['id'] = '00000000-0000-4000-8000-000000009999'
    changed[table].append(duplicate)
    with pytest.raises(StorageContractError):
        validate_storage_fixture(changed)


@pytest.mark.parametrize('state', ['indexing', 'ready', 'failed'])
def test_release_state_vocabulary_only(fixture, state):
    changed = copy.deepcopy(fixture)
    changed['corpus_releases'][0]['status'] = state
    assert validate_storage_fixture(changed).corpus_releases[0].status == state
    # This checks the allowed states, not actual ready-release publication.


@pytest.mark.parametrize('field', ['raw_source_hash', 'parser_fingerprint'])
def test_missing_document_provenance(fixture, field):
    changed = copy.deepcopy(fixture)
    del changed['documents'][0]['revision'][field]
    with pytest.raises(StorageContractError):
        validate_storage_fixture(changed)


@pytest.mark.parametrize('field,value', [('source_locale', 'fr-FR'), ('token_count', 0),
    ('token_count', 801), ('section_position', -1), ('group_position', -1),
    ('provenance', {}), ('evidence_kind', 'mastery'), ('citation', {'kind': 'cv'}),
    ('body', 'SYNTHETIC-TAMPERED-BODY')])
def test_chunk_contract_rejections(fixture, field, value):
    changed = copy.deepcopy(fixture)
    changed['document_chunks'][0]['chunk'][field] = value
    with pytest.raises(StorageContractError):
        validate_storage_fixture(changed)


@pytest.mark.parametrize('mode', ['reorder', 'missing', 'hash', 'position', 'input', 'descriptor'])
def test_group_and_hash_integrity(fixture, mode):
    changed = copy.deepcopy(fixture)
    member = next(c for c in changed['document_chunks'] if len(c['context_group']['ordered_chunk_keys']) > 1)
    if mode == 'reorder':
        member['context_group']['ordered_chunk_keys'].reverse()
    elif mode == 'missing':
        changed['document_chunks'].remove(member)
    elif mode == 'hash':
        member['chunk']['content_hash'] = 'e' * 64
    elif mode == 'position':
        member['chunk']['group_position'] = 5
    elif mode == 'input':
        member['chunk']['embedding_input_hash'] = 'e' * 64
    else:
        member['context_group']['unit_key'] = 'wrong/unit'
    with pytest.raises(StorageContractError):
        validate_storage_fixture(changed)


@pytest.mark.parametrize('field,value', [('visibility', 'private'), ('status', 'draft'), ('status', 'revoked')])
def test_source_publication_authority(fixture, field, value):
    changed = copy.deepcopy(fixture)
    changed['sources'][0][field] = value
    with pytest.raises(StorageContractError):
        validate_storage_fixture(changed)


def test_unregistered_and_structured_private_content(fixture, fixture_root):
    changed = copy.deepcopy(fixture)
    changed['sources'].pop(0)
    with pytest.raises(StorageContractError):
        validate_storage_fixture(changed)
    path = fixture_root / 'content/cv.md'
    path.write_text(path.read_text().replace('headline:', 'phone: "SYNTHETIC-PRIVATE-SENTINEL"\nheadline:', 1))
    with pytest.raises(SourceError) as error:
        normalize_sources(fixture_root)
    assert 'SYNTHETIC-PRIVATE-SENTINEL' not in str(error.value)


def test_redacted_storage_failure(fixture):
    changed = copy.deepcopy(fixture)
    changed['document_chunks'][0]['vector'][0] = 'PRIVATE-CREDENTIAL-SENTINEL'
    with pytest.raises(StorageContractError) as error:
        validate_storage_fixture(changed)
    assert str(error.value) == 'storage: invalid synthetic contract'
    assert error.value.__suppress_context__


@pytest.fixture
def target():
    return {'host': '127.0.0.1', 'port': 55432, 'database': 'digital_twin_test_01234567',
            'project_id': 'digital-twin-test-01234567', 'ownership_token': 'a' * 64}


@pytest.mark.parametrize('field,value', [('host', 'localhost'), ('host', 'db.example.test'),
    ('host', '127.0.0.1.example.test'), ('host', '127.1'), ('host', '/tmp'),
    ('port', True), ('port', 543), ('database', 'postgres'), ('project_id', 'production'),
    ('ownership_token', ''), ('password', 'PRIVATE-CREDENTIAL-SENTINEL')])
def test_fail_closed_target(target, field, value):
    target[field] = value
    with pytest.raises(IsolationError) as error:
        validate_target(target)
    assert str(error.value) == 'database: isolated target verification required'


def test_no_environment_inheritance_or_secret_loading(target, monkeypatch):
    for key in ('PGHOST', 'PGSERVICE', 'PGPASSWORD', 'DATABASE_URL', 'SUPABASE_URL'):
        monkeypatch.setenv(key, 'PRIVATE-CREDENTIAL-SENTINEL')
    env = connection_environment(target, credential_file='/private/tmp/digital-twin-test-01234567/pgpass', identity='migration')
    assert env['PGHOST'] == '127.0.0.1' and env['PGDATABASE'] == target['database']
    assert all('PRIVATE-CREDENTIAL-SENTINEL' not in v for v in env.values())
    assert not {'PGSERVICE', 'PGPASSWORD', 'DATABASE_URL', 'SUPABASE_URL'} & env.keys()
    assert 'ownership_token' not in repr(validate_target(target)) and 'aaaa' not in repr(validate_target(target))


@pytest.mark.parametrize('path', ['~/.pgpass', '/private/tmp/other/pgpass', '/private/tmp/digital-twin-test-99999999/pgpass', 'password=secret'])
def test_unowned_credentials_file_rejected(target, path):
    with pytest.raises(IsolationError):
        connection_environment(target, credential_file=path, identity='migration')


@pytest.mark.parametrize('identity', ['indexer', 'runtime', 'anonymous', 'authenticated'])
def test_separate_restricted_connection_identities(target, identity):
    env = connection_environment(target, credential_file='/private/tmp/digital-twin-test-01234567/pgpass', identity=identity)
    assert env['PGUSER'] != 'digital_twin_test_migrator'
    with pytest.raises(IsolationError):
        connection_environment(target, credential_file='/private/tmp/digital-twin-test-01234567/pgpass', identity='postgres')


def test_destructive_identity_requires_all_attestations(target):
    observed = {k: v for k, v in target.items() if k != 'host' and k != 'port'}
    observed.update(server_address=target['host'], server_port=target['port'], disposable=True)
    assert require_disposable_identity(target, observed) == validate_target(target)
    for field in observed:
        invalid = {**observed, field: 'WRONG-PRIVATE-SENTINEL'}
        with pytest.raises(IsolationError):
            require_disposable_identity(target, invalid)
    with pytest.raises(IsolationError):
        require_disposable_identity(target, {**observed, 'disposable': 1})


def test_migration_safety_inventory():
    # Textual guardrails only. PostgreSQL parsing, roles and RLS remain unverified.
    # Keep all original M1-06 assertions scoped to its two accepted migrations.
    # M1-07's additive function has separate publication/security tests.
    from knowledge.database_harness import MIGRATIONS
    paths = [ROOT / 'supabase/migrations' / name for name in MIGRATIONS]
    assert len(paths) == 2 and all(path.is_file() for path in paths)
    sql = '\n'.join(path.read_text().lower() for path in paths)
    for table in ('sources', 'documents', 'document_chunks', 'corpus_releases', 'corpus_release_documents'):
        assert f'create table public.{table} (' in sql
        assert f'alter table public.{table} enable row level security;' in sql
        assert f'alter table public.{table} force row level security;' in sql
    assert sql.count('create table ') == 5 and 'extensions.vector(1024) not null' in sql
    assert 'create table if not exists' not in sql and 'on delete cascade' not in sql
    assert 'create role' not in sql and 'create extension' not in sql
    assert 'security definer' not in sql and 'create function' not in sql
    assert 'to digital_twin_runtime;' not in sql
    assert 'unique (document_id, chunk_key, embedding_fingerprint)' in sql
    for path in paths:
        text = path.read_text().lower()
        assert '\nbegin;' in text and text.rstrip().endswith('commit;')


@pytest.mark.parametrize('value', [None, {}, '', [], [None], [1], [{}], [[]], [''], [' \t\u00a0\ufeff']])
def test_structured_provenance_rejections(fixture, value):
    changed = copy.deepcopy(fixture)
    changed['document_chunks'][0]['chunk']['provenance'] = {'normalized_refs': value}
    with pytest.raises(StorageContractError):
        validate_storage_fixture(changed)


@pytest.mark.parametrize('field,value', [
    ('preprocessing_fingerprint', None), ('preprocessing_fingerprint', 'invalid'),
    ('preprocessing_fingerprint', 123), ('grouping_policy_version', None),
    ('grouping_policy_version', 'other'), ('unit_key', None), ('unit_key', {}),
    ('ordered_chunk_keys', {}), ('ordered_chunk_keys', []),
    ('ordered_chunk_keys', [['nested']]), ('ordered_chunk_keys', [None]),
    ('tokenizer_fingerprint', None),
])
def test_required_context_group_metadata(fixture, field, value):
    changed = copy.deepcopy(fixture)
    group = changed['document_chunks'][0]['context_group']
    if value is None:
        del group[field]
    else:
        group[field] = value
    with pytest.raises(StorageContractError):
        validate_storage_fixture(changed)


@pytest.mark.parametrize('position', [2147483647, 2147483648, 9007199254740991])
def test_large_group_positions_are_not_valid_membership(fixture, position):
    changed = copy.deepcopy(fixture)
    changed['document_chunks'][0]['chunk']['group_position'] = position
    with pytest.raises(StorageContractError):
        validate_storage_fixture(changed)
    # No claim about PostgreSQL exception behavior: Stage B must execute these.


def test_optional_citation_anchor_preserved(fixture):
    from knowledge.chunk_models import Citation, EvidenceProvenance
    assert Citation.model_validate({'kind': 'cv', 'anchor': None}).anchor is None
    # JS trim whitespace only, not arbitrary Unicode controls; do not overreject.
    assert EvidenceProvenance.model_validate({'normalized_refs': ['\u200b']}).normalized_refs == ['\u200b']
    assert validate_storage_fixture(fixture)


def test_sql_partial_operations_have_case_guards():
    # Static regression only; neither a SQL parser nor CHECK execution.
    sql = (ROOT / 'supabase/migrations/20261021000100_vector_store.sql').read_text()
    assert "case when jsonb_typeof(metadata->'chunk'->'provenance'->'normalized_refs') = 'array' then" in sql
    assert "case when jsonb_typeof(metadata->'context_group'->'ordered_chunk_keys') = 'array' then" in sql
    assert "case when group_position >= 0 and" in sql
    assert sql.count('group_position::integer') == 1
    assert "->>'preprocessing_fingerprint' ~ '^[a-f0-9]{64}$'" in sql
    assert 'strict $[*] ? (@.type() != "string")' in sql


def host_observation(target):
    labels = {'digital-twin.project': target['project_id'], 'digital-twin.owner': target['ownership_token']}
    return {'container_id': 'b' * 64, 'network_id': 'c' * 64,
            'volume_name': target['project_id'] + '-data', 'image_digest': 'sha256:' + 'd' * 64,
            'container_labels': labels, 'network_labels': labels, 'volume_labels': labels,
            'network_internal': True, 'network_members': ['b' * 64],
            'container_networks': ['c' * 64],
            'port_bindings': [{'container_port': '5432/tcp', 'host_ip': target['host'], 'host_port': target['port']}],
            'mounts': [{'type': 'volume', 'name': target['project_id'] + '-data', 'destination': '/var/lib/postgresql/data'}]}


@pytest.mark.parametrize('key', ['PGHOST', 'PGSERVICEFILE', 'PGPASSWORD', 'PGOPTIONS',
    'DATABASE_URL', 'SUPABASE_ENV', 'DOCKER_HOST', 'DOCKER_CONTEXT', 'COMPOSE_FILE',
    'DOTENV_CONFIG_PATH', 'pghost'])
def test_execution_preflight_rejects_inherited_configuration(key):
    from knowledge.database_target import reject_inherited_configuration
    with pytest.raises(IsolationError) as error:
        reject_inherited_configuration({key: 'PRIVATE-SENTINEL'})
    assert 'PRIVATE-SENTINEL' not in str(error.value)
    reject_inherited_configuration({'PATH': '/usr/bin', 'LANG': 'C'})


@pytest.mark.parametrize('field,value', [
    ('container_labels', {}), ('network_labels', {}), ('volume_labels', {}),
    ('network_internal', False), ('network_internal', 1), ('network_members', ['unrelated']),
    ('container_networks', ['c' * 64, 'other']), ('mounts', []),
    ('volume_name', 'unrelated'), ('image_digest', 'latest'),
    ('port_bindings', [{'container_port': '5432/tcp', 'host_ip': '0.0.0.0', 'host_port': 55432}]),
    ('port_bindings', [{'container_port': '5432/tcp', 'host_ip': '::', 'host_port': 55432}]),
])
def test_effective_host_observations_fail_closed(target, field, value):
    from knowledge.database_target import validate_host_observation
    observed = host_observation(target)
    validate_host_observation(target, observed, image_digest='sha256:' + 'd' * 64)
    observed[field] = value
    with pytest.raises(IsolationError):
        validate_host_observation(target, observed, image_digest='sha256:' + 'd' * 64)


@pytest.mark.parametrize('operation', ['connect', 'bootstrap', 'migrate', 'read', 'write', 'reset', 'cleanup', None])
def test_execution_always_denied_even_with_forged_perfect_evidence(target, operation):
    from knowledge.database_target import require_database_execution
    with pytest.raises(IsolationError) as error:
        require_database_execution(target, environment={}, operation=operation,
                                   observations=host_observation(target))
    assert str(error.value) == 'database: isolated target verification required'
