"""Offline synthetic credential handoff checks; no real credentials or Docker."""
import json
from types import SimpleNamespace

import pytest

from knowledge import backup_credentials as backup

CONTAINER = 'a'*64
PATH = '/dev/shm/digital-twin-m1-08-backup-abcdefghijkl.pgpass'
PASSWORD = r'synthetic:pass\word'


def entry(password=PASSWORD):
    fields = (backup.HOST, backup.HOST_PORT, backup.DATABASE, backup.BACKUP_USER, password)
    return (':'.join(backup.escape_field(v) for v in fields)+'\n').encode()


def result(stdout=b'', stderr=b'', code=0):
    return SimpleNamespace(stdout=stdout, stderr=stderr, returncode=code)


class Process:
    def __init__(self, failure=False, cleanup_failure=False):
        self.commands = []
        self.failure = failure
        self.cleanup_failure = cleanup_failure
    def run(self, args, data=b''):
        self.commands.append((args, data))
        if backup.CREATE_PASSFILE in args:
            return result(json.dumps(dict(path=PATH,mode='0600',owner_matches=True)).encode())
        if '/usr/bin/pg_dump' in args:
            if self.failure:
                return result(stderr=('password='+PASSWORD).encode(),code=1)
            return result(b'PGDMP-synthetic-archive')
        assert backup.CLEAN_PASSFILE in args and args[-1] == PATH
        return result(b'removed\n',code=1 if self.cleanup_failure else 0)


def test_pgpass_escaping_and_exact_endpoint_rewrite():
    assert backup.decode_admin_password(entry()) == PASSWORD
    data = backup.passfile_bytes(PASSWORD)
    assert data == b'127.0.0.1:5432:digital_twin_corpus:postgres:synthetic\\:pass\\\\word\n'


@pytest.mark.parametrize('raw', [b'', b'127.0.0.1:55474:digital_twin_corpus:postgres:\n',
    b'127.0.0.1:5432:digital_twin_corpus:postgres:synthetic\n',
    b'*:55474:digital_twin_corpus:postgres:synthetic\n',
    b'127.0.0.1:55474:other:postgres:synthetic\n',
    b'127.0.0.1:55474:digital_twin_corpus:digital_twin_runtime:synthetic\n',
    b'\xff', b'127.0.0.1:55474:digital_twin_corpus:postgres:synthetic\\',
    b'127.0.0.1:55474:digital_twin_corpus:postgres:synthetic\nsecond\n'])
def test_missing_or_wrong_credentials_refused_before_any_command(raw):
    process = Process()
    with pytest.raises(backup.BackupCredentialError):
        backup.dump_archive(process, CONTAINER, raw, lambda _:None)
    assert process.commands == []


@pytest.mark.parametrize('bad', ['', 'with\nnewline', 'with\rcarriage', 'with\0null'])
def test_password_file_injection_is_rejected(bad):
    with pytest.raises(backup.BackupCredentialError): backup.passfile_bytes(bad)


def test_stdin_only_secret_clean_environment_explicit_args_and_cleanup(monkeypatch):
    monkeypatch.setenv('PGHOST', 'unapproved.invalid')
    monkeypatch.setenv('PGPASSWORD', 'inherited-secret')
    monkeypatch.setenv('PGSERVICE', 'unapproved-service')
    process, audit = Process(), []
    assert backup.dump_archive(process, CONTAINER, entry(), audit.append) == b'PGDMP-synthetic-archive'
    assert len(process.commands) == 3
    create, dump, cleanup = process.commands
    assert create[1] == backup.passfile_bytes(PASSWORD)
    assert dump[1] == cleanup[1] == b''
    assert dump[0] == backup.dump_arguments(CONTAINER, PATH)
    assert '/usr/bin/env' in dump[0] and '-i' in dump[0]
    for args, _ in process.commands:
        assert PASSWORD not in repr(args) and 'inherited-secret' not in repr(args)
        assert 'unapproved.invalid' not in repr(args) and 'PGSERVICE=unapproved-service' not in args
    assert audit[-1]['removed'] and PASSWORD not in repr(audit)


def test_dump_authentication_failure_is_not_retried_and_secret_is_removed():
    process, audit = Process(failure=True), []
    with pytest.raises(backup.BackupCredentialError) as error:
        backup.dump_archive(process, CONTAINER, entry(), audit.append)
    assert len(process.commands) == 3 and audit[-1]['removed']
    assert PASSWORD not in repr(audit) + str(error.value)
    failure = next(record for record in audit if record['operation'] == 'pg_dump')
    assert failure['exit_status'] == 1 and '[REDACTED]' in failure['stderr']


def test_cleanup_failure_is_mandatory_not_silently_ignored():
    process, audit = Process(cleanup_failure=True), []
    with pytest.raises(backup.BackupCredentialError):
        backup.dump_archive(process, CONTAINER, entry(), audit.append)
    assert len(process.commands) == 3 and audit[-1]['removed'] is False


def test_redacts_raw_and_pgpass_encoded_secrets():
    raw = (PASSWORD+' '+backup.escape_field(PASSWORD)+' password=other-synthetic').encode()
    text = backup.redact(raw, PASSWORD)
    assert PASSWORD not in text and backup.escape_field(PASSWORD) not in text
    assert 'other-synthetic' not in text
