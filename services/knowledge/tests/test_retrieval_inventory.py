"""Offline metadata transport fixtures. Never contact Docker."""
from types import SimpleNamespace
import pytest

from knowledge.database_target import IsolationError
from knowledge.retrieval_inventory import project_inventory, command_record, attest_protected

PROTECTED = dict(container='a'*64, network='b'*64, volume='digital-twin-corpus-data')


def response(output='', error='', code=0):
    return SimpleNamespace(stdout=output.encode(), stderr=error.encode(), returncode=code)


def test_supported_positive_filters_and_explicit_identity_comparison():
    commands, records = [], []
    def run(args):
        commands.append(args)
        return response(PROTECTED[args[0]]+'\n')
    assert project_inventory(run, PROTECTED, records.append) == {k:[v] for k,v in PROTECTED.items()}
    assert len(commands) == len(records) == 3
    assert all('label=digital-twin.project' in a and not any('label!' in x for x in a) for a in commands)
    assert all('--no-trunc' in a for a in commands[:2])


@pytest.mark.parametrize('error', ["invalid filter 'label!'", 'daemon unavailable', 'permission denied'])
def test_unsupported_filter_or_cli_failure_retains_diagnostics_and_stops(error):
    commands, records = [], []
    def run(args):
        commands.append(args)
        return response('', error, 1)
    with pytest.raises(IsolationError):
        project_inventory(run, PROTECTED, records.append)
    assert len(commands) == 1
    assert records == [dict(arguments=commands[0], stdout='', stderr=error, exit_status=1)]


@pytest.mark.parametrize('bad', ['', 'a'*12, 'c'*64, 'a'*64+'\n'+'c'*64, 'a'*64+'\n'+'a'*64])
def test_missing_truncated_wrong_duplicate_and_extra_resources_fail_closed(bad):
    with pytest.raises(IsolationError):
        project_inventory(lambda _:response(bad+'\n' if bad else ''), PROTECTED, lambda _:None)


def test_diagnostics_redact_secret_assignments():
    record = command_record(['container','ls'], response('token=synthetic-value', 'password: synthetic'))
    assert 'synthetic' not in record['stdout'] + record['stderr']
    assert record['stdout'] == 'token=[REDACTED]'


def test_protected_ownership_mismatch_stops_before_inventory(monkeypatch):
    from knowledge import retrieval_inventory as inventory
    from knowledge import database_ownership as own
    receipt = SimpleNamespace(daemon_id='daemon-test', image_id='sha256:image', owner_nonce='nonce',
        container_id='a'*64, network_id='b'*64, container_created='old', network_created='old', volume_created='old')
    def run(args):
        if args[:2] == ['context','show']: return response('desktop-linux')
        if args[:2] == ['context','inspect']:
            from pathlib import Path
            return response('unix://'+str(Path.home()/'.docker/run/docker.sock'))
        if args[0] == 'info': return response('{"id":"daemon-test"}')
        if args[:2] == ['image','inspect']:
            import json
            return response(json.dumps(dict(id=receipt.image_id,digests=[inventory.local.IMAGE])))
        pytest.fail('Must stop at ownership mismatch')
    monkeypatch.setattr(own, 'container_observation', lambda *_:dict(running=True))
    def mismatched(*_): raise IsolationError()
    monkeypatch.setattr(inventory.local, 'validate_container', mismatched)
    with pytest.raises(IsolationError): attest_protected(receipt, run)
