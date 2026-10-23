"""Offline artifact/permissions/argv checks; no runtime or credential acquisition."""
from copy import deepcopy
import hashlib
import json
from pathlib import Path
import stat
from types import SimpleNamespace

import pytest

from knowledge import database_connection as connection
from knowledge import stage_c_readiness as readiness
from knowledge.database_target import IsolationError

ROOT = Path(__file__).resolve().parents[3]


def metadata(*, credential=False):
    directory = SimpleNamespace(st_mode=stat.S_IFDIR | 0o750, st_uid=0, st_gid=39431)
    file = SimpleNamespace(st_mode=stat.S_IFREG | (0o600 if credential else 0o440),
        st_uid=39431 if credential else 0, st_gid=39431, st_nlink=1, st_size=100)
    return directory, file


@pytest.mark.parametrize('credential', [False, True])
def test_root_controls_and_runner_only_pgpass_metadata(credential):
    directory, file = metadata(credential=credential)
    connection.validate_handoff_metadata(directory, file, credential=credential)


@pytest.mark.parametrize('target,field,value', [
    ('directory', 'st_uid', 39431), ('directory', 'st_mode', stat.S_IFDIR | 0o770),
    ('directory', 'st_gid', 0), ('file', 'st_uid', 39431),
    ('file', 'st_mode', stat.S_IFREG | 0o640), ('file', 'st_mode', stat.S_IFREG | 0o444),
    ('file', 'st_mode', stat.S_IFLNK | 0o440), ('file', 'st_nlink', 2), ('file', 'st_size', 20000)])
def test_runner_cannot_rewrite_controls_or_use_unsafe_handoff(target, field, value):
    directory, file = metadata()
    setattr(directory if target == 'directory' else file, field, value)
    with pytest.raises(IsolationError):
        connection.validate_handoff_metadata(directory, file)


@pytest.mark.parametrize('bad', ['/tmp/pgpass', '/run/digital-twin-indexer/../admin', '/run/digital-twin/pgpass'])
def test_handoff_rejects_unknown_paths_before_filesystem_access(bad, monkeypatch):
    monkeypatch.setattr(connection.os, 'open', lambda *a, **k: pytest.fail('Unexpected file access'))
    with pytest.raises(IsolationError):
        connection.read_handoff(Path(bad))


def test_catalog_known_inputs_and_exact_locked_linux_closure():
    value = readiness.build_catalog()
    assert value == readiness.build_catalog()
    # Retired custom-image snapshot remains historical evidence, not the active local profile.
    raw = (ROOT/readiness.CATALOG).read_bytes()
    assert hashlib.sha256(raw).hexdigest() == '9eb7c9515c59b4f48a025ba4678fdcbf6b38d644f7becc1ef41b3717cba72c0f'
    historical = json.loads(raw)
    assert value['dependencies'] == historical['dependencies']
    assert historical['execution_permission'] is False
    from knowledge.publication_harness import TEST_FILES
    assert set(historical['application_files']) <= set(TEST_FILES)
    assert len(value['dependencies']) == 25
    assert {'psycopg', 'psycopg-binary'} <= value['dependencies'].keys()
    assert not ({'tzdata', 'pytest', 'pypdf', 'colorama'} & value['dependencies'].keys())
    assert value['dependencies']['psycopg']['version'] == '3.3.6'
    assert value['dependencies']['psycopg-binary']['sha256'] == '31cd942c23f613276b81a6e6598cefa12960058b0f46e1e874b540c793f6aca5'
    assert len(value['python_source']['sha256']) == 64
    assert value['python_source']['acquisition_authorized'] is False
    assert value['execution_permission'] is False and value['unresolved']
    assert value['tokenizer']['local_status'] == 'approved bytes verified locally'
    assert set(value['fixtures']) == {'tests/fixtures/cv/valid.md', 'tests/fixtures/courses/valid.md'}
    assert all(not p.startswith(('content/', 'public/', '.git/')) for p in value['application_files'])
    assert all(not p.endswith(('.env', '.pyc')) for p in value['application_files'])
    for name in readiness.CONTRACTS:
        assert 'contracts/'+name in value['application_files']
    assert 'services/knowledge/src/knowledge/sources/cv.py' in value['application_files']


def test_fixed_argv_has_no_shell_ports_mounts_or_configurable_sql():
    argv = readiness.fixed_indexer_command('a'*64)
    assert argv[:6] == ['exec', '--user', '39431:39431', '--workdir', '/opt/digital-twin', 'a'*64]
    assert argv[-3:] == ['-I', '-B', '/opt/digital-twin/stage-c-entry.py']
    assert not any('docker.sock' in x or x in ('sh', '-c', '--privileged', '--publish', '--mount') for x in argv)
    assert '--kill-after=5s' in argv and '180s' in argv


@pytest.mark.parametrize('bad', ['latest', 'a'*63, 'a'*65, 'a'*64+';echo sentinel', '', None])
def test_unknown_execution_identity_is_rejected(bad):
    with pytest.raises(IsolationError):
        readiness.fixed_indexer_command(bad)


def test_no_unapproved_plan_can_activate_connection(monkeypatch):
    value = json.loads((ROOT/'services/knowledge/docker/stage-c-runtime.json').read_text())
    assert value['owner_approved'] is False and value['result_image_digest'] is None
    monkeypatch.setattr(connection.psycopg, 'connect', lambda **kw: pytest.fail('Database forbidden'))
    with pytest.raises(IsolationError):
        with connection.container_indexer_connection():
            pass


def test_dockerfile_preserves_base_and_nonroot_control_boundary():
    text = (ROOT/'services/knowledge/docker/stage-c.Dockerfile').read_text()
    assert 'FROM pgvector/pgvector@'+readiness.BASE_DIGEST in text
    assert '-o 0 -g 39431 -m 0750 /run/digital-twin-indexer' in text
    assert 'apt-get' not in text and 'curl ' not in text and 'pip install' not in text
    assert 'COPY --chown=0:0 stage-c-entry.py' in text
    entry = (ROOT/'services/knowledge/docker/stage-c-entry.py').read_text()
    assert 'sys.flags.isolated' in entry and 'len(sys.argv) != 1' in entry
    assert '/application/services/knowledge/src' in entry
    assert 'sys.argv[1]' not in entry and 'os.environ' not in entry
