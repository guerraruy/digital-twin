"""Mocked ownership/recovery scenarios only; no real Docker or PostgreSQL evidence."""
import copy
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import stat
import subprocess

import pytest

from knowledge import database_harness as db
from knowledge import database_ownership as own
from knowledge.database_target import IsolationError
from test_database_harness import approval, LifecycleProcess


@pytest.fixture(autouse=True)
def no_docker(monkeypatch):
    monkeypatch.setattr(db.Process, '__init__', lambda *a, **k: pytest.fail('Real Docker is forbidden'))


def build(approval, process=None):
    process = process or LifecycleProcess()
    harness = db.Harness(approval[0], _process=process)
    harness.preflight(); harness.create()
    return harness, process


def cleanup_permission(approval, harness):
    receipt = harness.ownership
    value = receipt.value
    intent = value['intent']
    permission = {'scope': 'M1-06-cleanup', 'operations': ['cleanup'],
                  'expires_at': (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat(),
                  'context': db.CONTEXT, 'daemon_id': intent['daemon_id'], 'image_digest': db.DIGEST,
                  'receipt_path': str(receipt.path), 'execution_nonce': intent['execution_nonce'],
                  'intent_sha256': value['intent_sha256'],
                  'resources': {kind: (r['metadata']['id' if kind == 'container' else 'name'] if r['metadata'] else None)
                                for kind, r in value['resources'].items()}}
    receipt.close()
    approval[0].write_text(json.dumps(permission))
    return permission


def no_deletion(process):
    assert not any(args[0] in ('rm', 'stop') or args[:2] == ['volume', 'rm'] for args, _ in process.calls)


def test_intent_is_durable_before_each_creation_and_never_contains_passwords(approval):
    process = LifecycleProcess()
    original = process.run
    harness = db.Harness(approval[0], _process=process)
    def observe(args, data):
        if args[0] == 'create' or args[:2] == ['volume', 'create']:
            r = harness.ownership
            raw = own.read_private(r.path)
            kind = 'container' if args[0] == 'create' else 'volume'
            assert json.loads(raw)['payload']['resources'][kind]['state'] == 'creating'
            assert all(p.encode() not in raw for p in harness._passwords.values())
            assert stat.S_IMODE(r.path.stat().st_mode) == 0o600
            assert stat.S_IMODE(r.path.parent.stat().st_mode) == 0o700
        return original(args, data)
    process.run = observe
    harness.preflight(); harness.create()
    assert harness.ownership.value['resources']['container']['metadata']['id'] == 'a' * 64
    assert repr(harness.ownership) == 'Receipt(<redacted>)'
    harness.ownership.close()


def test_atomic_update_fsync_order_and_exclusive_run_reuse(approval, monkeypatch):
    harness, _ = build(approval)
    receipt = harness.ownership
    before = copy.deepcopy(receipt.value)
    with pytest.raises(FileExistsError):
        own.Receipt.create(receipt.path, before['intent'])
    with pytest.raises((IsolationError, BlockingIOError)):
        own.Receipt(receipt.path)
    calls = []
    fsync, replace = own.os.fsync, own.os.replace
    def sync(fd):
        calls.append('fsync'); return fsync(fd)
    def rename(a, b):
        calls.append('replace'); return replace(a, b)
    monkeypatch.setattr(own.os, 'fsync', sync); monkeypatch.setattr(own.os, 'replace', rename)
    receipt.update(failure='execution_failed')
    assert calls == ['fsync', 'replace', 'fsync']
    assert receipt.value['generation'] == before['generation'] + 1
    receipt.close()


@pytest.mark.parametrize('defect', ['missing', 'json', 'checksum', 'duplicate', 'mode', 'symlink', 'hardlink'])
def test_untrusted_receipt_files_fail_closed_before_docker(approval, defect):
    harness, process = build(approval)
    path = harness.ownership.path
    cleanup_permission(approval, harness)
    if defect == 'missing':
        path.unlink()
    elif defect == 'json':
        path.write_text('CORRUPT PRIVATE SENTINEL')
    elif defect == 'checksum':
        obj = json.loads(path.read_text()); obj['payload']['generation'] += 1
        path.write_text(json.dumps(obj))
    elif defect == 'duplicate':
        raw = path.read_text(); path.write_text(raw[:-1] + ',"sha256":"duplicate"}')
    elif defect == 'mode':
        path.chmod(0o644)
    else:
        backup = path.parent / 'original'; path.rename(backup)
        if defect == 'symlink':
            path.symlink_to(backup)
        else:
            path.hardlink_to(backup)
    process.calls.clear()
    with pytest.raises((IsolationError, OSError, ValueError)):
        own.Recovery(approval[0], _process=process)
    assert process.calls == []


@pytest.mark.parametrize('key,value', [('execution_nonce', '0' * 64), ('intent_sha256', '0' * 64),
    ('daemon_id', 'different-daemon'), ('context', 'default'), ('image_digest', 'latest'),
    ('scope', 'M1-06-stage-b2'), ('operations', ['cleanup', 'start']),
    ('resources', {'container': 'b' * 64, 'volume': 'unowned'}),
    ('expires_at', '2000-01-01T00:00:00+00:00'), ('expires_at', 'invalid')])
def test_cleanup_permission_mismatch_never_contacts_docker(approval, key, value):
    harness, process = build(approval)
    permission = cleanup_permission(approval, harness); permission[key] = value
    approval[0].write_text(json.dumps(permission)); process.calls.clear()
    with pytest.raises((IsolationError, ValueError)):
        own.Recovery(approval[0], _process=process)
    assert process.calls == []


def test_scope_separation_and_exact_cleanup_success_consumes_permission(approval):
    harness, process = build(approval)
    path = harness.ownership.path
    cleanup_permission(approval, harness)
    with pytest.raises(IsolationError):
        db.Harness(approval[0], _process=process)
    process.calls.clear()
    recovery = own.Recovery(approval[0], _process=process)
    assert repr(recovery) == 'Recovery(<redacted>)'
    recovery.run()
    assert not approval[0].exists()
    assert not process.container_exists and not process.volume_exists
    assert all(args[0] not in ('create', 'start', 'stop', 'pull', 'exec', 'cp') for args, _ in process.calls)
    assert [args for args, _ in process.calls if args[0] == 'rm'] == [['rm', 'a' * 64]]
    assert [args for args, _ in process.calls if args[:2] == ['volume', 'rm']] == [['volume', 'rm', process.volume]]
    receipt = own.Receipt(path)
    assert all(r['state'] == 'removed' for r in receipt.value['resources'].values())
    receipt.close()
    with pytest.raises((IsolationError, FileNotFoundError)):
        own.Recovery(approval[0], _process=process)


@pytest.mark.parametrize('defect', ['labels', 'image', 'timestamp', 'network', 'bind', 'running', 'consumer', 'daemon'])
def test_fresh_observation_mismatch_prevents_any_removal(approval, defect):
    harness, process = build(approval)
    cleanup_permission(approval, harness)
    original = process.run
    def changed(args, data):
        result = original(args, data)
        if args[0] == 'inspect':
            v = json.loads(result.stdout)
            if defect == 'labels': v['labels'] = {}
            if defect == 'image': v['image'] = 'sha256:' + 'c' * 64
            if defect == 'timestamp': v['created'] = '2026-10-22T00:00:00Z'
            if defect == 'network': v['host']['NetworkMode'] = 'host'
            if defect == 'bind': v['host']['Binds'] = ['/host:/data']
            if defect == 'running': v['running'] = True
            result.stdout = json.dumps(v).encode()
        elif args[0] == 'info' and defect == 'daemon':
            v = json.loads(result.stdout); v['id'] = 'different-daemon'; result.stdout = json.dumps(v).encode()
        elif '--filter' in args and defect == 'consumer':
            result.stdout = (('a' * 64) + '\n' + ('b' * 64)).encode()
        return result
    process.run = changed; process.calls.clear()
    with pytest.raises(IsolationError): own.Recovery(approval[0], _process=process).run()
    no_deletion(process)
    assert not approval[0].exists()


@pytest.mark.parametrize('stage', ['volume-create', 'container-create', 'capability', 'inspection', 'copy'])
def test_partial_creation_and_failed_guards_preserve_recovery_evidence(approval, stage):
    process = LifecycleProcess(); original = process.run
    def fault(args, data):
        if (stage == 'volume-create' and args[:2] == ['volume', 'create']) or (stage == 'container-create' and args[0] == 'create'):
            return subprocess.CompletedProcess(args, 1, b'', b'PRIVATE ERROR')
        if stage == 'inspection' and args[0] == 'inspect':
            return subprocess.CompletedProcess(args, 1, b'', b'PRIVATE ERROR')
        if stage == 'copy' and args[0] == 'cp':
            return subprocess.CompletedProcess(args, 1, b'', b'PRIVATE ERROR')
        result = original(args, data)
        if stage == 'capability' and args[0] == 'inspect':
            value = json.loads(result.stdout); value['host']['CapAdd'] = ['CAP_SYS_ADMIN']
            result.stdout = json.dumps(value).encode()
        return result
    process.run = fault
    harness = db.Harness(approval[0], _process=process); harness.preflight()
    with pytest.raises(IsolationError): harness.create()
    harness.record_failure()
    assert harness.ownership.value['failure'] == 'execution_failed'
    no_deletion(process)
    # No mutation retry; recovery independently inspects. Missing observed ID blocks adoption.
    process.run = original
    cleanup_permission(approval, harness)
    if stage == 'inspection':
        with pytest.raises(IsolationError): own.Recovery(approval[0], _process=process).run()
        no_deletion(process)
    else:
        own.Recovery(approval[0], _process=process).run()
        assert not process.container_exists and not process.volume_exists


@pytest.mark.parametrize('phase', ['startup', 'migration', 'test', 'interrupt'])
def test_execution_failure_does_not_run_cleanup_or_hide_original_error(approval, phase):
    process = LifecycleProcess()
    harness = db.Harness(approval[0], _process=process)
    failure = KeyboardInterrupt() if phase == 'interrupt' else RuntimeError('synthetic original failure')
    def fail(*args, **kwargs):
        raise failure
    harness.bootstrap = lambda: None  # No SQL is executed by these lifecycle tests.
    if phase == 'startup':
        harness.start = fail
    class Cases:
        def verify(self, h):
            if phase == 'migration':
                h.sql = fail
                h.apply_migration(db.MIGRATIONS[0])
            else:
                raise failure
    with pytest.raises(type(failure)) as caught:
        db.run_rehearsal(harness, Cases())
    assert caught.value is failure
    no_deletion(process)
    receipt = own.Receipt(harness.ownership.path)
    assert receipt.value['failure'] == ('execution_interrupted' if phase == 'interrupt' else 'execution_failed')
    assert receipt.value['resources']['container']['state'] == 'observed'
    assert harness.receipts == []
    receipt.close()


def test_crash_during_remove_recovers_without_deleting_other_ids(approval):
    harness, process = build(approval)
    original = process.run
    def interrupted(args, data):
        result = original(args, data)
        if args[0] == 'rm':
            raise KeyboardInterrupt()
        return result
    process.run = interrupted
    permission = cleanup_permission(approval, harness)
    with pytest.raises(KeyboardInterrupt): own.Recovery(approval[0], _process=process).run()
    assert not approval[0].exists() and not process.container_exists and process.volume_exists
    receipt = own.Receipt(permission['receipt_path'])
    assert receipt.value['resources']['container']['state'] == 'removing'
    receipt.close()
    process.run = original
    approval[0].write_text(json.dumps(permission)); approval[0].chmod(0o600)  # New synthetic owner approval.
    own.Recovery(approval[0], _process=process).run()
    assert not process.volume_exists
    assert len([a for a, _ in process.calls if a[0] == 'rm']) == 1


def test_duplicate_new_cleanup_is_verified_noop(approval):
    harness, process = build(approval)
    permission = cleanup_permission(approval, harness)
    own.Recovery(approval[0], _process=process).run()
    process.calls.clear()
    approval[0].write_text(json.dumps(permission)); approval[0].chmod(0o600)
    own.Recovery(approval[0], _process=process).run()
    no_deletion(process)


def test_revocation_after_construction_stops_before_docker(approval):
    harness, process = build(approval); cleanup_permission(approval, harness)
    recovery = own.Recovery(approval[0], _process=process)
    approval[0].unlink(); process.calls.clear()
    with pytest.raises(FileNotFoundError): recovery.run()
    assert process.calls == []


def test_atomic_update_failure_leaves_original_committed_receipt(approval, monkeypatch):
    harness, _ = build(approval); receipt = harness.ownership
    raw = receipt.path.read_bytes()
    def fail(*args): raise OSError('synthetic fsync failure')
    monkeypatch.setattr(own.os, 'replace', fail)
    with pytest.raises(OSError): receipt.update(failure='execution_failed')
    assert receipt.path.read_bytes() == raw
    receipt.close()


def test_original_failure_survives_journal_failure(approval, monkeypatch):
    harness, process = build(approval)
    def fail(**args): raise OSError('private sentinel')
    monkeypatch.setattr(harness.ownership, 'update', fail)
    harness.record_failure()
    assert harness.ownership.lock is None
    no_deletion(process)


@pytest.mark.parametrize('args', [('create',), ('start', 'a' * 64), ('stop', 'a' * 64),
    ('pull', db.IMAGE), ('exec', 'a' * 64, 'psql'), ('system', 'prune'),
    ('volume', 'rm', 'unowned'), ('rm', 'b' * 64), ('rm', 'a' * 64),
    ('inspect', 'a' * 64, '--format', '{{json .Config.Env}}')])
def test_cleanup_transport_rejects_non_cleanup_commands_and_secret_observation(approval, args):
    harness, process = build(approval); cleanup_permission(approval, harness)
    recovery = own.Recovery(approval[0], _process=process); process.calls.clear()
    with pytest.raises(IsolationError): recovery._call(*args)
    assert process.calls == []
    recovery.receipt.close()


@pytest.mark.parametrize('defect', ['pending', 'lock_mode', 'directory_mode', 'metadata_id', 'image', 'memory_change'])
def test_receipt_integrity_and_private_storage_boundaries(approval, defect):
    harness, process = build(approval); path = harness.ownership.path
    cleanup_permission(approval, harness)
    if defect == 'pending': (path.parent / 'receipt.pending').write_text('incomplete')
    elif defect == 'lock_mode': (path.parent / 'lock').chmod(0o644)
    elif defect == 'directory_mode': path.parent.chmod(0o755)
    else:
        obj = json.loads(path.read_text())
        if defect == 'metadata_id': obj['payload']['resources']['container']['metadata']['id'] = 'b' * 64
        elif defect == 'image': obj['payload']['intent']['image_digest'] = 'latest'
        else: obj['payload']['intent']['isolation']['memory'] = 0
        obj['sha256'] = own.digest(obj['payload']); path.write_text(json.dumps(obj))
    process.calls.clear()
    with pytest.raises((IsolationError, ValueError)):
        own.Recovery(approval[0], _process=process)
    assert process.calls == []


def test_absence_without_durable_removal_intent_is_not_assumed_success(approval):
    harness, process = build(approval); cleanup_permission(approval, harness)
    process.container_exists = False; process.calls.clear()
    with pytest.raises(IsolationError): own.Recovery(approval[0], _process=process).run()
    no_deletion(process)


def test_live_journal_tampering_prevents_all_subprocesses(approval):
    harness, process = build(approval)
    envelope = json.loads(harness.ownership.path.read_text())
    envelope['payload']['generation'] += 1
    envelope['sha256'] = own.digest(envelope['payload'])
    harness.ownership.path.write_text(json.dumps(envelope)); process.calls.clear()
    with pytest.raises(IsolationError): harness._call('info')
    assert process.calls == []
    harness.ownership.close()


def test_cleanup_failure_does_not_replace_original_with_revocation_error(approval, monkeypatch):
    harness, process = build(approval); cleanup_permission(approval, harness)
    recovery = own.Recovery(approval[0], _process=process)
    failure = KeyboardInterrupt()
    def fault(*args): raise failure
    monkeypatch.setattr(own, 'cleanup_owned', fault)
    approval[0].unlink()
    with pytest.raises(KeyboardInterrupt) as caught: recovery.run()
    assert caught.value is failure


@pytest.mark.parametrize('target', ['lock', 'receipt.json'])
def test_replacing_a_live_lock_or_receipt_is_rejected_even_with_identical_bytes(approval, target):
    harness, process = build(approval)
    file = harness.ownership.path.parent / target
    raw = file.read_bytes()
    file.rename(file.with_name('replaced-' + target))
    file.write_bytes(raw); file.chmod(0o600)
    process.calls.clear()
    with pytest.raises(IsolationError): harness._call('info')
    assert process.calls == []
    harness.ownership.close()


def test_failure_during_journal_close_does_not_mask_execution_error(approval, monkeypatch):
    harness, _ = build(approval)
    original = RuntimeError('synthetic original')
    def failed(*args, **kwargs): raise original
    def close_failed(): raise OSError('synthetic journal release')
    harness.preflight = failed
    monkeypatch.setattr(harness.ownership, 'close', close_failed)
    with pytest.raises(RuntimeError) as caught: db.run_rehearsal(harness, None)
    assert caught.value is original
    own.Receipt.close(harness.ownership)


@pytest.mark.parametrize('kind', ['container', 'volume'])
def test_create_succeeds_but_response_is_lost_never_adopts_unrecorded_object(approval, kind):
    process = LifecycleProcess(); original = process.run
    def response_lost(args, data):
        result = original(args, data)
        if (kind == 'container' and args[0] == 'create') or (kind == 'volume' and args[:2] == ['volume', 'create']):
            result.returncode = 1; result.stderr = b'SYNTHETIC PRIVATE ERROR'
        return result
    process.run = response_lost
    harness = db.Harness(approval[0], _process=process); harness.preflight()
    with pytest.raises(IsolationError): harness.create()
    harness.record_failure(); cleanup_permission(approval, harness)
    process.run = original; process.calls.clear()
    with pytest.raises(IsolationError): own.Recovery(approval[0], _process=process).run()
    no_deletion(process)


def test_partial_volume_removal_failure_needs_new_permission_and_preserves_state(approval):
    harness, process = build(approval); permission = cleanup_permission(approval, harness)
    original = process.run
    def failed_volume_remove(args, data):
        if args[:2] == ['volume', 'rm']:
            return subprocess.CompletedProcess(args, 1, b'', b'PRIVATE-SENTINEL')
        return original(args, data)
    process.run = failed_volume_remove
    with pytest.raises(IsolationError) as caught: own.Recovery(approval[0], _process=process).run()
    assert 'PRIVATE-SENTINEL' not in str(caught.value)
    assert not process.container_exists and process.volume_exists and not approval[0].exists()
    receipt = own.Receipt(permission['receipt_path'])
    assert receipt.value['resources']['container']['state'] == 'removed'
    assert receipt.value['resources']['volume']['state'] == 'removing'
    receipt.close()
    process.run = original
    approval[0].write_text(json.dumps(permission)); approval[0].chmod(0o600)
    own.Recovery(approval[0], _process=process).run()
    assert not process.volume_exists
