"""Offline grant/revoke and durable recovery failures using fake SQL/Docker."""
import json

import pytest

from knowledge import database_harness as db
from knowledge import publication_harness as pub
from knowledge import publisher_membership as member
from knowledge.database_target import IsolationError
from test_database_harness import approval, LifecycleProcess
from test_database_ownership import cleanup_permission


@pytest.fixture(autouse=True)
def no_docker(monkeypatch):
    monkeypatch.setattr(db.Process, '__init__', lambda *a, **k: pytest.fail('Docker forbidden'))


@pytest.fixture
def harness(approval):
    path, value, _ = approval
    value.update(scope=pub.SCOPE, migration_sha256={n: pub.hashlib.sha256(b).hexdigest()
        for n, b in pub.PublicationHarness.migration_bytes(object.__new__(pub.PublicationHarness)).items()},
        test_sha256=pub.test_hashes())
    path.write_text(json.dumps(value))
    process = LifecycleProcess()
    h = pub.PublicationHarness(path, _process=process)
    h.preflight(); h.create()
    h.receipts = list(db.MIGRATIONS)
    state = {'member': False, 'failure': None, 'calls': [], 'inspect': 0}
    def sql(identity, statement, **kwargs):
        state['calls'].append(statement)
        if statement == member.GRANT:
            journal = member.read_journal(h.ownership.path.parent / 'publisher.json')
            assert journal['state'] == 'intent'
            if state['failure'] == 'before-grant':
                raise RuntimeError('PRIVATE-SENTINEL')
            state['member'] = True
            if state['failure'] == 'after-grant':
                raise RuntimeError('PRIVATE-SENTINEL')
        elif statement == member.REVOKE:
            if state['failure'] == 'revoke':
                raise RuntimeError('PRIVATE-SENTINEL')
            state['member'] = False
        elif statement == member.INSPECT:
            state['inspect'] += 1
            if state['failure'] == 'verify-grant' and state['inspect'] == 2:
                return 'unexpected'
            if state['failure'] == 'verify-revoke' and state['inspect'] == 3:
                return 'set-only'
            return 'set-only' if state['member'] else 'absent'
        return ''
    h.sql = sql
    try:
        yield h, state, process
    finally:
        h.ownership.close()


def test_success_and_expected_sql_failure_revoke(harness):
    h, state, _ = harness
    with h.publisher_membership():
        assert h._publisher_prepared and state['member']
    assert not state['member'] and not h._publisher_prepared
    assert member.read_journal(h.ownership.path.parent / 'publisher.json')['state'] == 'absent'
    with pytest.raises(RuntimeError):
        with h.publisher_membership():
            raise RuntimeError('Expected SQL test failure')
    assert not state['member']
    member.reject_unresolved(h.ownership.path.parent.parent)


@pytest.mark.parametrize('failure', ['before-grant', 'after-grant', 'verify-grant', 'body', 'migration', 'publication', 'timeout', 'interrupt'])
def test_failures_always_attempt_and_verify_revocation(harness, failure):
    h, state, _ = harness
    state['failure'] = failure
    with pytest.raises((RuntimeError, IsolationError, TimeoutError, KeyboardInterrupt)):
        with h.publisher_membership():
            if failure == 'interrupt':
                raise KeyboardInterrupt()
            if failure == 'timeout':
                raise TimeoutError('PRIVATE-SENTINEL')
            raise RuntimeError('PRIVATE-SENTINEL')
    assert member.REVOKE in state['calls'] and not state['member']
    assert member.read_journal(h.ownership.path.parent / 'publisher.json')['state'] == 'absent'


@pytest.mark.parametrize('failure', ['revoke', 'verify-revoke'])
def test_cleanup_failures_remain_visible_and_block_later_phases(harness, failure):
    h, state, _ = harness
    state['failure'] = failure
    with pytest.raises(member.MembershipCleanupError) as error:
        with h.publisher_membership():
            raise RuntimeError('PRIVATE-SENTINEL')
    assert error.value.primary_category == 'operation_failed'
    assert 'PRIVATE' not in str(error.value)
    assert member.read_journal(h.ownership.path.parent / 'publisher.json')['state'] == 'unresolved'
    with pytest.raises(IsolationError):
        member.reject_unresolved(h.ownership.path.parent.parent)
    with pytest.raises(IsolationError):
        h._authorize()
    with pytest.raises(IsolationError):
        with h.publisher_membership():
            pass


def test_abrupt_termination_intent_blocks_new_execution(harness):
    h, _, process = harness
    journal = member.MembershipJournal(h.ownership)
    journal.write('intent')  # Model termination: no context/finally runs.
    with pytest.raises(IsolationError):
        pub.PublicationHarness(h._authorization_file, _process=process)
    with pytest.raises(IsolationError):
        member.record_disposal(h.ownership)


def test_exact_resource_recovery_records_disposal_not_role_revocation(harness, approval):
    h, _, process = harness
    journal = member.MembershipJournal(h.ownership)
    journal.write('unresolved')
    value = cleanup_permission(approval, h)
    value['scope'] = 'M1-07-cleanup'
    approval[0].write_text(json.dumps(value))
    pub.PublicationRecovery(approval[0], _process=process).run()
    assert not process.container_exists and not process.volume_exists
    assert member.read_journal(journal.path)['state'] == 'disposed'
    assert not approval[0].exists()
    member.reject_unresolved(journal.path.parent.parent)


def test_unexpected_existing_membership_is_never_silently_adopted(harness):
    h, state, _ = harness
    state['member'] = True
    with pytest.raises(member.MembershipCleanupError):
        with h.publisher_membership():
            pass
    assert member.GRANT not in state['calls'] and member.REVOKE not in state['calls']
    assert member.read_journal(h.ownership.path.parent / 'publisher.json')['state'] == 'unresolved'


def test_journal_failure_cannot_suppress_revoke_attempt(harness, monkeypatch):
    h, state, _ = harness
    original = member.MembershipJournal.write
    def write(journal, target, **kwargs):
        if target == 'revoking':
            raise OSError('Synthetic disk failure')
        return original(journal, target, **kwargs)
    monkeypatch.setattr(member.MembershipJournal, 'write', write)
    with pytest.raises(member.MembershipCleanupError):
        with h.publisher_membership():
            pass
    assert member.REVOKE in state['calls'] and not state['member']
    assert member.read_journal(h.ownership.path.parent / 'publisher.json')['state'] == 'unresolved'
