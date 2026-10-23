"""Offline scope and mandatory-stop checks for the M1-08 handoff, never SQL/RLS mocks."""
import json
from datetime import datetime, timedelta, timezone

import pytest

from knowledge import retrieval_integration as run
from knowledge.database_target import IsolationError


def permission():
    return dict(scope='M1-08-D101-synthetic', bindings=run.bindings(),
        migration_sha256={n:__import__('hashlib').sha256((run.db.ROOT/'supabase/migrations'/n).read_bytes()).hexdigest()
                          for n in run.MIGRATIONS}, protected_receipt_sha256='receipt',
        base_permission=dict(scope=run.local.SCOPE, context=run.db.CONTEXT,daemon_id='daemon-test',
            image_digest=run.local.DIGEST,host_port=55475,
            expires_at=(datetime.now(timezone.utc)+timedelta(minutes=45)).isoformat(),
            operations=run.db.OPERATIONS, synthetic_local_risk_accepted=True,
            docker_desktop_license_confirmed=True,test_sha256=run.local.bindings(),
            migration_sha256={n:run.persistent.MIGRATIONS[n] for n in run.local.MIGRATIONS}))


@pytest.mark.parametrize('defect', ['scope', 'bindings', 'migration', 'receipt', 'expiry'])
def test_changed_or_old_permission_stops_before_process_discovery(monkeypatch, tmp_path, defect):
    value = permission()
    if defect == 'scope': value['scope'] = 'M1-07-local-synthetic'
    elif defect == 'bindings': value['bindings'] = {}
    elif defect == 'migration': value['migration_sha256'].pop(run.MIGRATION)
    elif defect == 'receipt': value['protected_receipt_sha256'] = 'changed'
    else: value['base_permission']['expires_at'] = datetime.now(timezone.utc).isoformat()
    monkeypatch.setattr(run.db, 'private_file', lambda _:json.dumps(value).encode())
    monkeypatch.setattr(run.persistent, 'read_receipt', lambda _:(None, 'receipt'))
    def denied(*args, **kwargs): pytest.fail('Must reject before Docker process discovery')
    monkeypatch.setattr(run.db, 'Process', denied)
    with pytest.raises(IsolationError):
        run.RetrievalHarness(str(tmp_path/'permission.json'), tmp_path/'receipt.json', tmp_path)


def test_mandatory_failure_stops_without_retry_or_phase_b():
    class Harness:
        ownership = None
        case_results = []
        def __init__(self): self.attempts = self.revoked = 0
        def preflight(self):
            self.attempts += 1
            raise IsolationError()
        def create(self): pytest.fail('No resource creation after failure')
        def revoke_authorization(self): self.revoked += 1
    h = Harness()
    result = run.run_synthetic(h)
    assert h.attempts == h.revoked == 1
    assert result['status'] == 'failed' and result['failed_stage'] == 'preflight'
    assert result['not_reached'] == 92 and not result['phase_b_allowed']
