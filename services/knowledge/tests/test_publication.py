"""Offline migration/security/case checks. No PostgreSQL parsing or execution claims."""
import copy
from datetime import datetime, timedelta, timezone
import hashlib
import importlib.util
import json
from pathlib import Path
import re
import subprocess
import sys

import pytest

from knowledge import database_harness as db
from knowledge import publication_harness as pub
from knowledge.database_ownership import Recovery
from knowledge.database_target import IsolationError
from knowledge.normalize import canonical_json
from knowledge.publication_contract import transition_arguments
from knowledge.releases import IndexingError
from test_database_harness import approval as old_approval, LifecycleProcess

ROOT = Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location('publication_cases', ROOT / 'supabase/tests/publication_cases.py')
cases = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cases)
SQL = (ROOT / 'supabase/migrations' / pub.MIGRATION).read_text()
BODY = SQL.split('as $transition$', 1)[1].split('$transition$;', 1)[0]


@pytest.fixture(autouse=True)
def prohibit_docker(monkeypatch):
    def denied(*args, **kwargs):
        pytest.fail('Stage B tests may not discover Docker or execute SQL')
    monkeypatch.setattr(db.Process, '__init__', denied)


def permission():
    migrations = {n: (ROOT / 'supabase/migrations' / n).read_bytes() for n in pub.MIGRATIONS}
    now = datetime.now(timezone.utc)
    value = dict(scope=pub.SCOPE, context=db.CONTEXT, image_digest=db.DIGEST,
        expires_at=(now + timedelta(minutes=45)).isoformat(), operations=db.OPERATIONS,
        image_security_review_accepted=True, supabase_parity_limit_accepted=True,
        docker_desktop_license_confirmed=True,
        migration_sha256={n: hashlib.sha256(raw).hexdigest() for n, raw in migrations.items()},
        test_sha256=pub.test_hashes())
    return value, migrations, now


def test_existing_migrations_and_stage_a_schemas_are_preserved():
    expected = {
        db.MIGRATIONS[0]: '3b69c58de38c19f39f15dfeca3a0957503d58d0b6712b8286a2aa41e32837d1e',
        db.MIGRATIONS[1]: 'a29a337148109339e782e89c807623021ef37b34601490aedc50c6336ce16077',
    }
    for name, value in expected.items():
        assert hashlib.sha256((ROOT / 'supabase/migrations' / name).read_bytes()).hexdigest() == value
    assert tuple(pub.PublicationHarness.migration_bytes(object.__new__(pub.PublicationHarness))) == pub.MIGRATIONS
    # The accepted M1-07 harness intentionally remains pinned to its three
    # migrations; subsequent tasks append migrations without expanding its scope.
    assert tuple(p.name for p in sorted((ROOT / 'supabase/migrations').glob('*.sql')))[:3] == pub.MIGRATIONS


def test_transition_handoff_uses_existing_hash_domains_and_canonical_order():
    _, releases = cases.fixture()
    for release, chunks, _ in releases:
        arguments = transition_arguments(release, chunks)
        assert arguments == transition_arguments(release, list(reversed(chunks)))
        assert hashlib.sha256(arguments.manifest_identity.encode()).hexdigest() == release.release_id
        assert json.loads(arguments.manifest_identity) == dict(domain='corpus-manifest-v1',
            payload=release.manifest.model_dump(exclude_unset=True))
        expected = [c.descriptor_hash for d in release.manifest.documents for c in d.chunks]
        assert [hashlib.sha256(t.encode()).hexdigest() for t in arguments.chunk_identities] == expected
        assert all(json.loads(t)['domain'] == 'release-chunk-v1' for t in arguments.chunk_identities)
        assert 'Synthetic' not in repr(arguments)
        failed = transition_arguments(release, target='failed')
        assert not failed.chunk_identities and failed.release_id == arguments.release_id


@pytest.mark.parametrize('defect', ['missing', 'duplicate', 'content', 'fingerprint', 'target', 'failed-chunks'])
def test_transition_handoff_rejects_unbound_inputs(defect):
    _, releases = cases.fixture()
    release, chunks, _ = copy.deepcopy(releases[0])
    target = 'ready'
    if defect == 'missing':
        chunks.pop()
    elif defect == 'duplicate':
        chunks.append(chunks[0])
    elif defect == 'content':
        chunks[0]['content'] += 'PRIVATE-SENTINEL'
    elif defect == 'fingerprint':
        release.manifest.embedding_fingerprint = '0' * 64
    elif defect == 'target':
        target = 'indexing'
    else:
        target = 'failed'
    with pytest.raises(IndexingError, match='^indexing: offline validation or rehearsal failed$'):
        transition_arguments(release, chunks, target=target)


@pytest.mark.parametrize('required', [
    'language plpgsql security definer volatile parallel unsafe',
    'set search_path = pg_catalog, pg_temp', 'set row_security = on',
    'grant update (status) on public.corpus_releases to digital_twin_publisher;',
    "using (status = 'indexing') with check (status in ('ready', 'failed'))",
    'from public, anon, authenticated, digital_twin_runtime;',
    'to digital_twin_indexer;', 'owner to digital_twin_publisher;',
    'revoke create on schema public from digital_twin_publisher;',
    "where r.id = p_release_id for update", 'pg_catalog.sha256',
    'v_release.manifest is distinct from v_manifest',
    'pg_catalog.jsonb_array_length(p_chunk_identities) <> v_chunks',
    'v_group_keys is distinct from v_keys', 'extensions.vector_dims(v_chunk.embedding)',
    "s.visibility <> 'public' or s.status <> 'approved'",
])
def test_static_security_boundary_is_explicit(required):
    assert required in SQL


def test_function_has_only_one_narrow_write_and_fixed_failures():
    executable = re.sub(r'--[^\n]*', '', BODY)
    assert len(re.findall(r'\bupdate\s+public\.corpus_releases\b', executable, re.I)) == 1
    assert not re.search(r'\b(insert|delete|truncate|execute|set\s+role|set_config)\b', executable, re.I)
    assert "r.id = p_release_id" in executable and "r.status = 'indexing'" in executable
    assert not re.search(r'grant\s+.*\bupdate\b.*to digital_twin_indexer', SQL, re.I)
    assert not re.search(r'\b(disable row level security|no force row level security|bypassrls;)\b', SQL, re.I)
    messages = re.findall(r"message = '([^']+)'", executable)
    assert set(messages) == {'corpus transition rejected: ' + s for s in ('input', 'state', 'readiness', 'timeout', 'lock', 'operation')}
    assert SQL.lstrip().startswith('-- M1-07') and SQL.rstrip().endswith('commit;')
    assert SQL.index('revoke all on function') < SQL.index('commit;', SQL.index('revoke all on function'))


def test_publisher_uses_policies_without_owning_tables_or_disabling_rls():
    assert SQL.count('for select to digital_twin_publisher using (true)') == 5
    assert 'for update to digital_twin_publisher' in SQL
    assert not re.search(r'alter table .*owner to digital_twin_publisher', SQL, re.I)
    assert 'not rolcanlogin and not rolsuper and not rolbypassrls' in SQL
    assert 'grant digital_twin_publisher to digital_twin_test_migrator with inherit false, set true' in pub.PUBLISHER_GRANT
    assert 'grant digital_twin_publisher' not in pub.publisher_bootstrap()
    assert not re.search(r'\b(password|login true|bypassrls true)\b', pub.publisher_bootstrap(), re.I)


def test_synthetic_cases_are_unique_bounded_and_cover_required_boundaries():
    definitions = cases.acceptance_cases()
    names = [c.name for c in definitions]
    assert len(names) == len(set(names))
    assert {'ready-complete', 'failed-empty-preparation', 'failed-complete-preparation',
        'ready-missing-membership', 'missing-unpublished-chunk', 'wrong-document-revision',
        'fingerprint', 'wrong-vector-space', 'extra-membership', 'group-order',
        'repeat-ready', 'ready-to-failed', 'failed-to-ready', 'duplicate-failed',
        'direct-indexer-status', 'published-vector-update-denied', 'published-document-update-denied',
        'anonymous-execute-denied', 'authenticated-execute-denied', 'runtime-execute-denied',
        'owner-security-definer', 'force-rls-preserved', 'publisher-escalation-denied',
        'caller-search-path-ignored', 'revoke-before-ready', 'private-before-ready',
        'draft-before-ready', 'migration-membership-revoked'} <= set(names)
    for case in definitions:
        assert case.identity in db.IDENTITIES
        assert (case.expected_state is None) != (case.expected_output is None)
        if case.expected_state:
            assert case.expected_state in ('22023', '22P02', '23514', '42501', '55000', 'P0001')
        if case.name in ('ready-complete', 'failed-empty-preparation', 'failed-complete-preparation', 'caller-search-path-ignored'):
            assert case.sql.startswith('begin;') and case.sql.endswith('rollback;')
    # A missing document cannot bypass the existing composite FK/RLS boundary.
    assert next(c for c in definitions if c.name == 'missing-document-policy').expected_state == '42501'


def test_case_damage_targets_only_unpublished_revision_and_restores_it():
    rows, releases = cases.fixture()
    old_ids = {d['id'] for d in releases[0][2]}
    for case in cases.acceptance_cases():
        if case.before_admin:
            cid = re.search(r"where id='([^']+)'", case.before_admin)[1]
            document_id = next(c for c in rows['document_chunks'] if c['id'] == cid)['document_id']
            assert document_id not in old_ids
            # Membership's at-least-one-vector RLS check must still pass so the
            # transition itself sees and rejects incomplete vector coverage.
            assert sum(c['document_id'] == document_id for c in rows['document_chunks']) > 1
            assert case.after_admin and cid in case.after_admin


@pytest.mark.parametrize('case', cases.acceptance_cases(), ids=lambda c: c.name)
def test_publication_cases_select_the_intended_role_before_the_operation(case):
    assert len(cases.acceptance_cases()) == 60
    if case.identity == 'admin':
        # Administrative sessions only inspect catalogs/grants in the definitions.
        assert case.sql.lower().startswith('select ')
        executable = re.sub(r"'(?:''|[^'])*'", "''", case.sql)
        assert not re.search(r'\b(insert|update|delete|grant|alter|set\s+role)\b', executable, re.I)
        return
    role = db.GROUPS[case.identity]
    assert re.match(r'(?:begin;\s*set local role|set role) ' + role + ';', case.sql)
    roles = re.findall(r'\bset (?:local )?role ([a-z_]+);', case.sql)
    assert roles == ([role, 'digital_twin_publisher'] if case.name == 'publisher-escalation-denied' else [role])
    assert not re.search(r'\b(reset role|session authorization|grant)\b', case.sql, re.I)
    if case.name == 'unknown-release':
        assert case.expected_state == '55000'
        assert 'insert into' not in case.sql.lower()
    if case.name in ('function-replacement-denied', 'publisher-escalation-denied'):
        assert case.expected_state == '42501'


@pytest.mark.parametrize('identity', ['indexer', 'migration', 'anonymous', 'authenticated', 'runtime'])
@pytest.mark.parametrize('output', ['t', 'f'])
def test_role_context_probe_checks_real_caller_and_function_privileges(identity, output):
    calls = []
    class Probe:
        def sql(self, login, statement):
            calls.append((login, statement))
            return output
    if output == 't':
        cases.verify_role_context(Probe(), identity)
    else:
        with pytest.raises(IsolationError):
            cases.verify_role_context(Probe(), identity)
    login, statement = calls[0]
    assert login == identity and statement.startswith('set role ' + db.GROUPS[identity] + ';')
    assert "session_user = '" + db.IDENTITIES[identity] + "'" in statement
    assert "current_user = '" + db.GROUPS[identity] + "'" in statement
    assert 'not r.rolsuper and not r.rolbypassrls' in statement
    assert 'has_function_privilege(current_user' in statement
    assert ('= true' if identity == 'indexer' else '= false') in statement


@pytest.mark.parametrize('defect', ['old-scope', 'missing-migration', 'changed-migration', 'changed-test', 'expired', 'operations', 'extra'])
def test_new_authorization_rejects_wrong_scope_or_changed_inputs(defect):
    value, migrations, now = permission()
    if defect == 'old-scope':
        value['scope'] = 'M1-06-stage-b2'
    elif defect == 'missing-migration':
        value['migration_sha256'].pop(pub.MIGRATION)
    elif defect == 'changed-migration':
        value['migration_sha256'][pub.MIGRATION] = '0' * 64
    elif defect == 'changed-test':
        value['test_sha256'][pub.TEST_FILES[0]] = '0' * 64
    elif defect == 'expired':
        value['expires_at'] = (now - timedelta(seconds=1)).isoformat()
    elif defect == 'operations':
        value['operations'] = ['sql']
    else:
        value['sql'] = 'PRIVATE-SENTINEL'
    with pytest.raises(IsolationError):
        pub.validate_authorization(value, now=now, migrations=migrations, tests=pub.test_hashes())


def test_scopes_do_not_cross_authorize():
    value, migrations, now = permission()
    pub.validate_authorization(value, now=now, migrations=migrations, tests=pub.test_hashes())
    with pytest.raises(IsolationError):
        db.validate_authorization(value, now=now, migrations=migrations)
    assert Recovery.EXECUTION_SCOPE == 'M1-06-stage-b2'
    assert pub.PublicationRecovery.EXECUTION_SCOPE == 'M1-07-stage-c'
    assert Recovery.AUTHORIZATION_SCOPE != pub.PublicationRecovery.AUTHORIZATION_SCOPE


def test_missing_authorization_precedes_process_discovery(tmp_path):
    with pytest.raises(IsolationError):
        pub.PublicationHarness(tmp_path / 'authorization.json')


def new_approval(old_approval):
    path, _, _ = old_approval
    value, _, _ = permission()
    path.write_text(json.dumps(value))
    return path


def test_new_scope_receipt_preserves_isolation_and_revocation(old_approval):
    path = new_approval(old_approval)
    process = LifecycleProcess()
    harness = pub.PublicationHarness(path, _process=process)
    harness.preflight()
    harness.create()
    try:
        assert harness.ownership.value['intent']['authorization_scope'] == pub.SCOPE
        creation = next(args for args, _ in process.calls if args[0] == 'create')
        assert creation[creation.index('--network') + 1] == 'none'
        assert '--privileged' not in creation and '-p' not in creation and '--publish' not in creation
        assert not any('docker.sock' in arg for arg in creation)
        count = len(process.calls)
        path.unlink()
        with pytest.raises(IsolationError):
            harness.preflight()
        assert len(process.calls) == count
    finally:
        harness.ownership.close()


@pytest.mark.parametrize('origin', ['M1-06-stage-b2', pub.SCOPE])
def test_cleanup_authority_is_receipt_scope_bound(old_approval, origin):
    path = old_approval[0]
    cls = db.Harness
    if origin == pub.SCOPE:
        path = new_approval(old_approval)
        cls = pub.PublicationHarness
    process = LifecycleProcess()
    harness = cls(path, _process=process)
    harness.preflight()
    harness.create()
    from test_database_ownership import cleanup_permission
    value = cleanup_permission(old_approval, harness)
    # A syntactically valid other-scope recovery cannot adopt this receipt.
    value['scope'] = 'M1-07-cleanup' if origin == 'M1-06-stage-b2' else 'M1-06-cleanup'
    path.write_text(json.dumps(value))
    wrong = pub.PublicationRecovery if origin == 'M1-06-stage-b2' else Recovery
    with pytest.raises(IsolationError):
        wrong(path, _process=process)
    # Matching scope retains the same exact-resource, non-force cleanup behavior.
    value['scope'] = 'M1-06-cleanup' if origin == 'M1-06-stage-b2' else 'M1-07-cleanup'
    path.write_text(json.dumps(value))
    right = Recovery if origin == 'M1-06-stage-b2' else pub.PublicationRecovery
    right(path, _process=process).run()
    assert not process.container_exists and not process.volume_exists


def test_migration_sequence_and_membership_revocation_are_fixed(monkeypatch):
    from contextlib import contextmanager
    harness = object.__new__(pub.PublicationHarness)
    harness.receipts = list(db.MIGRATIONS)
    harness._migrations = {n: (ROOT / 'supabase/migrations' / n).read_bytes() for n in pub.MIGRATIONS}
    calls = []
    harness.sql = lambda *args: calls.append(args)
    @contextmanager
    def lease(target):
        calls.append(('membership', 'enter'))
        target._publisher_prepared = True
        try:
            yield
        finally:
            target._publisher_prepared = False
            calls.append(('membership', 'verified-absent'))
    monkeypatch.setattr(pub, 'publisher_membership', lease)
    harness.apply_migration(pub.MIGRATION)
    assert calls == [('membership', 'enter'), ('migration', SQL), ('membership', 'verified-absent')]
    assert harness._publisher_prepared is False
    with pytest.raises(IsolationError):
        harness.apply_migration(pub.MIGRATION)
    assert harness.receipts == list(pub.MIGRATIONS)


@pytest.mark.parametrize('receipts', [[], [db.MIGRATIONS[0]], list(pub.MIGRATIONS)])
def test_publisher_membership_cannot_precede_legacy_migrations_or_reopen_setup(receipts):
    harness = object.__new__(pub.PublicationHarness)
    harness.receipts = receipts
    calls = []
    harness.sql = lambda *args: calls.append(args)
    with pytest.raises(IsolationError):
        with harness.publisher_membership():
            pass
    assert not calls


@pytest.mark.parametrize('args', [[], ['--sql', 'PRIVATE-SENTINEL'], ['--authorization-file', '/missing/authorization.json']])
def test_stage_c_cli_refuses_without_permission_and_never_discovers_process(args):
    code = '''
import sys
def deny(event, args):
    if event.startswith(('socket.', 'subprocess.', 'os.system')):
        raise AssertionError('External execution forbidden')
sys.addaudithook(deny)
from knowledge.publication_harness import main
raise SystemExit(main(sys.argv[1:]))
'''
    result = subprocess.run([sys.executable, '-I', '-B', '-c', code, *args],
                             capture_output=True, timeout=30)
    assert result.returncode == 2
    assert b'PRIVATE-SENTINEL' not in result.stdout + result.stderr
    assert b'Traceback' not in result.stdout + result.stderr
