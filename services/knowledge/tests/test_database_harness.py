"""Offline B1 runner checks; fake transports are not real SQL/Docker evidence."""
import copy
from datetime import datetime, timedelta, timezone
import importlib.util
import json
import shutil
from pathlib import Path
import subprocess

import pytest

from knowledge import database_harness as db
from knowledge.database_target import IsolationError

# Pure filesystem initializer; real Process construction stays denied by autouse.
PROCESS_FILESYSTEM_INIT = db.Process.__init__


@pytest.fixture(autouse=True)
def no_real_docker_process(monkeypatch):
    def forbidden(*args, **kwargs):
        pytest.fail('Docker process discovery is forbidden in B1 offline tests')
    monkeypatch.setattr(db.Process, '__init__', forbidden)


@pytest.fixture
def approval(tmp_path, monkeypatch):
    # Existing unrelated env is rejected by the runner; do not read .env files.
    for key in list(db.os.environ):
        if key.upper().startswith(('PG', 'DATABASE', 'SUPABASE', 'DOCKER', 'COMPOSE', 'DOTENV')):
            monkeypatch.delenv(key)
    directory = tmp_path.resolve(); directory.chmod(0o700)
    path = directory / 'authorization.json'
    now = datetime.now(timezone.utc)
    value = {'scope': 'M1-06-stage-b2', 'context': db.CONTEXT, 'image_digest': db.DIGEST,
             'expires_at': (now + timedelta(hours=1)).isoformat(), 'operations': db.OPERATIONS,
             'image_security_review_accepted': True, 'supabase_parity_limit_accepted': True, 'docker_desktop_license_confirmed': True,
             'migration_sha256': {n: db.hashlib.sha256(b).hexdigest() for n, b in db.migration_bytes().items()}}
    path.write_text(json.dumps(value)); path.chmod(0o600)
    return path, value, now


class NoProcess:
    def run(self, args, data):
        raise AssertionError('Real or fake Docker transport was not authorized here')


def test_missing_authorization_does_not_discover_or_contact_docker(monkeypatch, capsys):
    monkeypatch.setattr(db, 'Process', lambda: pytest.fail('process discovery forbidden'))
    assert db.main([]) == 2
    assert db.main(['--authorization-file', '/nonexistent/authorization.json']) == 2
    assert db.main(['--PRIVATE-SENTINEL']) == 2
    output = capsys.readouterr()
    assert 'PRIVATE-SENTINEL' not in output.out + output.err
    assert output.err == ''


@pytest.mark.parametrize('key,value', [('scope', 'M1-06-stage-b1'), ('context', 'default'),
    ('image_digest', 'latest'), ('operations', ['create']), ('expires_at', 'invalid'),
    ('image_security_review_accepted', False), ('supabase_parity_limit_accepted', 1),
    ('docker_desktop_license_confirmed', False), ('migration_sha256', {}), ('target_container', 'unowned')])
def test_authorization_rejects_ambiguous_or_unapproved_scope(approval, key, value):
    _, data, now = approval
    with pytest.raises(IsolationError):
        db.validate_authorization({**data, key: value}, now=now, migrations=db.migration_bytes())


@pytest.mark.parametrize('offset', [-1, 25])
def test_expired_or_unbounded_authorization(approval, offset):
    _, value, now = approval
    value['expires_at'] = (now + timedelta(hours=offset)).isoformat()
    with pytest.raises(IsolationError):
        db.validate_authorization(value, now=now, migrations=db.migration_bytes())


def test_authorization_file_safety_and_no_environment_opt_in(approval, monkeypatch):
    path, _, _ = approval
    assert db.Harness(path, _process=NoProcess()).container is None
    assert repr(db.Harness(path, _process=NoProcess())) == 'Harness(<redacted>)'
    path.chmod(0o644)
    with pytest.raises(IsolationError):
        db.Harness(path, _process=NoProcess())
    path.chmod(0o600)
    link = path.parent / 'alias'; link.symlink_to(path)
    with pytest.raises(IsolationError):
        db.private_file(link)
    monkeypatch.setenv('PGHOST', 'PRIVATE-SENTINEL')
    with pytest.raises(IsolationError) as error:
        db.Harness(path, _process=NoProcess())
    assert 'PRIVATE-SENTINEL' not in str(error.value)


def test_authorization_is_rechecked_before_every_operation(approval):
    path, _, _ = approval
    harness = db.Harness(path, _process=NoProcess())
    path.unlink()
    with pytest.raises(IsolationError):
        harness._call('info')


def container_observation():
    return {'id': 'a' * 64, 'image': 'sha256:' + 'b' * 64, 'name': '/digital-twin-test-12345678',
            'labels': {'digital-twin.owner': 'c' * 64}, 'entrypoint': ['docker-entrypoint.sh'],
            'cmd': db.PG_COMMAND, 'running': True, 'ports': {'5432/tcp': None},
            'networks': {'none': {'IPAddress': '', 'GlobalIPv6Address': ''}},
            'mounts': [{'Type': 'volume', 'Name': 'owned-data', 'Destination': '/var/lib/postgresql/data', 'RW': True}],
            'host': {'NetworkMode': 'none', 'PortBindings': {}, 'Privileged': False,
                     'PublishAllPorts': False, 'Binds': None, 'VolumesFrom': None, 'Devices': [],
                     'DeviceRequests': None, 'ExtraHosts': None, 'Links': None,
                     'PidMode': '', 'IpcMode': 'private', 'RestartPolicy': {'Name': 'no'},
                     'AutoRemove': False, 'CapDrop': ['ALL'], 'CapAdd': db.CAPS,
                     'SecurityOpt': ['no-new-privileges=true'], 'Memory': 2147483648, 'NanoCpus': 2000000000}}


def check(value):
    db.check_container(value, container='a' * 64, image_id='sha256:' + 'b' * 64,
                       project='digital-twin-test-12345678', labels={'digital-twin.owner': 'c' * 64},
                       volume='owned-data', running=True)


@pytest.mark.parametrize('field,value', [('NetworkMode', 'host'), ('NetworkMode', 'bridge'),
    ('PortBindings', {'5432/tcp': [{'HostIp': '127.0.0.1', 'HostPort': '55432'}]}),
    ('Privileged', True), ('PublishAllPorts', True), ('Binds', ['/host:/data']),
    ('VolumesFrom', ['other']), ('Devices', ['/dev/foo']), ('DeviceRequests', [{}]),
    ('ExtraHosts', ['host:1.2.3.4']), ('Links', ['other']), ('PidMode', 'host'),
    ('IpcMode', 'host'), ('RestartPolicy', {'Name': 'always'}), ('AutoRemove', True),
    ('CapDrop', []), ('CapAdd', ['SYS_ADMIN']), ('SecurityOpt', []), ('Memory', 0), ('NanoCpus', 0)])
def test_effective_host_configuration_rejects_unsafe_changes(field, value):
    observed = container_observation(); check(observed)
    observed['host'][field] = value
    with pytest.raises(IsolationError):
        check(observed)


@pytest.mark.parametrize('field,value', [('id', 'unowned'), ('image', 'unapproved'),
    ('labels', {}), ('entrypoint', ['/bin/sh']), ('cmd', ['sh', '-c', 'evil']),
    ('running', False), ('ports', {'5432/tcp': [{'HostPort': '5432'}]}),
    ('networks', {'none': {}, 'bridge': {}}), ('networks', {'none': {'IPAddress': '1.2.3.4'}}),
    ('mounts', []), ('mounts', [{'Type': 'bind', 'Name': 'owned-data', 'Destination': '/var/lib/postgresql/data', 'RW': True}])])
def test_effective_identity_mounts_and_networks(field, value):
    observed = container_observation(); observed[field] = value
    with pytest.raises(IsolationError):
        check(observed)


def test_missing_observations_are_not_assumed_safe():
    value = container_observation()
    for field in list(value):
        missing = {k: v for k, v in value.items() if k != field}
        with pytest.raises(IsolationError):
            check(missing)


def test_actual_network_interface_and_route_checks():
    db.check_network_file('/proc/net/dev', 'Inter-| Receive\n face |bytes\n lo: 0 0\n')
    db.check_network_file('/proc/net/route', 'Iface Destination Gateway Flags RefCnt Use Metric Mask MTU Window IRTT\n')
    db.check_network_file('/proc/net/ipv6_route', '')
    for filename, raw in [('/proc/net/dev', ''), ('/proc/net/dev', 'header\nheader\neth0: 0\n'),
                           ('/proc/net/route', ''), ('/proc/net/route', 'Iface\neth0 0\n'),
                           ('/proc/net/ipv6_route', '0 0 eth0\n'), ('unknown', '')]:
        with pytest.raises(IsolationError):
            db.check_network_file(filename, raw)


class ObservingProcess:
    def __init__(self):
        self.calls = []
        self.endpoint = 'unix://' + str(Path.home() / '.docker/run/docker.sock')
        self.context = db.CONTEXT

    def run(self, args, data):
        self.calls.append((args, data))
        if args[:2] == ['context', 'show']:
            output = self.context
        elif args[:2] == ['context', 'inspect']:
            output = self.endpoint
        elif args[0] == 'info':
            output = json.dumps({'id': 'daemon-12345678', 'os': 'linux', 'arch': 'amd64', 'system': 'Docker Desktop', 'cpus': 2, 'memory': 4 * 1024**3})
        elif args[:2] == ['image', 'inspect']:
            output = json.dumps({'id': 'sha256:' + 'b' * 64, 'os': 'linux', 'arch': 'amd64', 'digests': [db.IMAGE], 'entrypoint': ['docker-entrypoint.sh']})
        else:
            raise AssertionError('Unexpected fake transport call')
        return subprocess.CompletedProcess(args, 0, output.encode(), b'')


@pytest.mark.parametrize('field,value', [('endpoint', 'tcp://127.0.0.1:2375'),
    ('endpoint', 'ssh://remote'), ('endpoint', 'unix:///other.sock'), ('context', 'default')])
def test_independent_context_observations_reject_remote_or_unexpected(approval, field, value):
    process = ObservingProcess(); setattr(process, field, value)
    harness = db.Harness(approval[0], _process=process)
    with pytest.raises(IsolationError):
        harness.preflight()


def test_no_existing_target_or_resume_api(approval):
    harness = db.Harness(approval[0], _process=ObservingProcess())
    harness.preflight()
    harness.container = 'unowned'
    with pytest.raises(IsolationError):
        harness.create()
    assert not any(args[0] == 'create' for args, _ in harness._process.calls)
    with pytest.raises(IsolationError):
        db.Harness(approval[0], _process=NoProcess()).cleanup()


def test_subprocess_is_fixed_no_shell_and_environment_is_minimal(monkeypatch):
    observed = []
    def fake_run(args, **kwargs):
        observed.append((args, kwargs))
        return subprocess.CompletedProcess(args, 0, b'', b'')
    monkeypatch.setattr(db.subprocess, 'run', fake_run)
    process = db.Process.__new__(db.Process); process.executable = '/fixed/docker'
    process.run(['info'])
    args, options = observed[0]
    assert args == ['/fixed/docker', '--context', 'desktop-linux', 'info']
    assert not options.get('shell') and options['capture_output'] and options['timeout'] == 90
    assert set(options['env']) == {'HOME', 'PATH', 'LANG'}
    assert options['env']['PATH'] == '/usr/bin:/bin:/Applications/Docker.app/Contents/Resources/bin'


def test_ordered_migration_receipts_never_advance_on_failure(approval):
    harness = db.Harness(approval[0], _process=NoProcess())
    with pytest.raises(IsolationError):
        harness.apply_migration(db.MIGRATIONS[1])
    def failed(*args):
        raise IsolationError()
    harness.sql = failed
    with pytest.raises(IsolationError):
        harness.apply_migration(db.MIGRATIONS[0])
    assert harness.receipts == []


def test_sql_errors_redact_stderr_and_keep_credentials_out_of_arguments(approval):
    harness = db.Harness(approval[0], _process=NoProcess())
    harness.running = harness.bootstrapped = True
    harness.attest = lambda: None
    calls = []
    def failed(*args, **kwargs):
        calls.append((args, kwargs))
        return subprocess.CompletedProcess([], 1, b'', b'ERROR:  42501\nPRIVATE-SENTINEL')
    harness._call = failed
    assert harness.sql('runtime', 'select 1;', expected_state='42501') == ''
    with pytest.raises(IsolationError) as error:
        harness.sql('runtime', 'select 1;')
    assert 'PRIVATE-SENTINEL' not in str(error.value)
    args, kwargs = calls[0]
    assert all(password not in repr(args) for password in harness._passwords.values())
    assert 'harness.identity' in kwargs['data'].decode()
    assert '--no-psqlrc' in args and '--no-password' in args


def test_bootstrap_privileges_and_failure_definitions_are_offline_only():
    sql = db.bootstrap_sql('digital_twin_test_synthetic', 'a' * 64, {key: 'b' * 64 for key in db.IDENTITIES})
    assert sql.count('create role ') == 10
    assert sql.count('nobypassrls noinherit') == 10 and 'with inherit false, set true' in sql
    assert 'create role postgres' not in sql and 'grant digital_twin_owner to digital_twin_test_migrator' in sql
    assert 'grant usage on type extensions.vector to digital_twin_test_migrator with grant option;' in sql
    assert 'grant usage on schema extensions to digital_twin_owner;' in sql
    assert 'grant usage on type extensions.vector to digital_twin_owner;' in sql
    assert 'grant select on harness.identity' in sql and 'grant update on harness.identity' not in sql
    spec = importlib.util.spec_from_file_location('database_cases', db.ROOT / 'supabase/tests/database_cases.py')
    cases = importlib.util.module_from_spec(spec); spec.loader.exec_module(cases)
    assert cases.failure_injection('begin;\ncreate table example (id int);\ncommit;').endswith('commit;')
    assert 'Synthetic migration fault' in cases.failure_injection('begin; commit;')
    assert cases.actor('anonymous', 'select 1;').startswith('set role anon;')
    with pytest.raises(IsolationError):
        cases.insert('untrusted; drop table sources', {})


def test_missing_host_observations_fail_closed():
    value = container_observation()
    for field in value['host']:
        missing = copy.deepcopy(value); del missing['host'][field]
        with pytest.raises(IsolationError):
            check(missing)


class LifecycleProcess(ObservingProcess):
    """Docker-shaped fixtures only, never a real Docker/SQL implementation."""
    def __init__(self):
        super().__init__()
        self.running = False
        self.labels = {}
        self.project = None
        self.volume = None
        self.tampered = False
        self.existing = None
        self.container_exists = False
        self.volume_exists = False

    def run(self, args, data):
        import io
        import tarfile
        if args[:2] in (['context', 'show'], ['context', 'inspect'], ['image', 'inspect']) or args[0] == 'info':
            return super().run(args, data)
        self.calls.append((args, data))
        output = b''
        if args[:2] == ['container', 'ls'] or args[:2] == ['volume', 'ls']:
            if args[:2] == ['volume', 'ls']:
                output = (self.existing or (self.volume if self.volume_exists else '')).encode()
            elif '--filter' in args:
                output = (('a' * 64) if self.container_exists else '').encode()
            elif args[-1] == '{{.ID}} {{.Names}}':
                output = ((('a' * 64) + ' ' + self.project) if self.container_exists else '').encode()
            else:
                output = (self.existing or '').encode()
        elif args[:2] == ['volume', 'create']:
            self.volume = args[-1]
            self.volume_exists = True
            self.labels = dict(args[i+1].split('=', 1) for i, x in enumerate(args) if x == '--label')
            output = self.volume.encode()
        elif args[:2] == ['volume', 'inspect']:
            output = json.dumps({'name': self.volume, 'labels': self.labels, 'driver': 'local', 'options': None,
                                 'created': '2026-10-21T16:21:06Z', 'scope': 'local',
                                 'mountpoint': '/var/lib/docker/volumes/' + self.volume + '/_data'}).encode()
        elif args[0] == 'create':
            self.project = args[args.index('--name') + 1]
            self.container_exists = True
            output = ('a' * 64).encode()
        elif args[0] == 'inspect':
            observed = container_observation()
            observed.update(name='/' + self.project, labels={} if self.tampered else self.labels, running=self.running,
                            created='2026-10-21T16:21:06Z')
            observed['mounts'][0]['Name'] = self.volume
            output = json.dumps(observed).encode()
        elif args[0] == 'cp' and args[-1] == '-':
            payload = io.BytesIO()
            with tarfile.open(fileobj=payload, mode='w') as tar:
                record = tarfile.TarInfo('passwd'); raw = b'postgres:x:999:999:PostgreSQL:/var/lib/postgresql:/bin/bash\n'
                record.size = len(raw); tar.addfile(record, io.BytesIO(raw))
            output = payload.getvalue()
        elif args[0] == 'cp':
            assert args[1] == '--archive'
            with tarfile.open(fileobj=io.BytesIO(data)) as tar:
                assert [(m.name, m.mode, m.uid) for m in tar] == [
                    ('digital-twin', 0o700, 999), ('digital-twin/password', 0o600, 999),
                    ('digital-twin/pgpass', 0o600, 999)]
        elif args[0] == 'start':
            self.running = True
        elif args[0] == 'stop':
            self.running = False
        elif args[0] == 'rm':
            self.container_exists = False
        elif args[:2] == ['volume', 'rm']:
            self.volume_exists = False
        elif args[0] == 'exec':
            if '/usr/bin/perl' in args:
                from test_network_attestation import network_dump
                assert data == db.COLLECTOR.encode()
                output = network_dump()
            elif '/usr/bin/stat' in args:
                output = b'999:700:directory\n999:600:regular file\n999:600:regular file\n'
            elif '/usr/bin/pg_isready' in args:
                pass
            else:
                raise AssertionError('SQL must not run in lifecycle fixture')
        else:
            raise AssertionError('Unexpected lifecycle fixture command')
        return subprocess.CompletedProcess(args, 0, output, b'')


def test_lifecycle_builds_no_network_or_host_port_and_cleans_only_created_ids(approval):
    process = LifecycleProcess(); harness = db.Harness(approval[0], _process=process)
    harness.preflight(); harness.create(); harness.start(); harness.cleanup()
    create, = [args for args, _ in process.calls if args[0] == 'create']
    assert create[create.index('--network') + 1] == 'none'
    assert '--pull=never' in create and '--publish' not in create and '--privileged' not in create
    assert create[-len(db.PG_COMMAND)-1] == db.IMAGE
    assert not any('prune' in args or args[0] == 'network' for args, _ in process.calls)
    assert harness.container is None and harness.volume is None and not harness._passwords
    assert all(password not in repr([args for args, _ in process.calls]) for password in ('PRIVATE-SENTINEL',))


def test_independent_tampering_blocks_cleanup_before_destructive_commands(approval):
    process = LifecycleProcess(); harness = db.Harness(approval[0], _process=process)
    harness.preflight(); harness.create(); harness.start()
    process.tampered = True
    with pytest.raises(IsolationError):
        harness.cleanup()
    assert not any(args[0] in ('stop', 'rm') for args, _ in process.calls)


def test_existing_resource_collision_blocks_creation(approval):
    process = LifecycleProcess(); harness = db.Harness(approval[0], _process=process)
    harness.preflight(); process.existing = harness.project + '-data'
    with pytest.raises(IsolationError):
        harness.create()
    assert not any(args[:2] == ['volume', 'create'] for args, _ in process.calls)


def test_bootstrap_guard_has_no_arbitrary_initial_sql_escape(approval):
    harness = db.Harness(approval[0], _process=NoProcess())
    harness.running = True
    for identity, statement in [('admin', 'drop database anything;'),
                                ('runtime', db.version_probe()),
                                ('admin', db.bootstrap_sql(harness.database, harness.labels['digital-twin.owner'], harness._passwords))]:
        with pytest.raises(IsolationError):
            harness.sql(identity, statement, guard=False)


@pytest.mark.parametrize('key', ['POSTGRES_URL', 'POSTGRES_HOST', 'DB_URL', 'RAG_DATABASE_URL', 'DIRECT_URL', 'CONNECTION_STRING'])
def test_additional_inherited_database_aliases_rejected(approval, monkeypatch, key):
    monkeypatch.setenv(key, 'PRIVATE-SENTINEL')
    with pytest.raises(IsolationError):
        db.Harness(approval[0], _process=NoProcess())


def test_ambiguous_duplicate_authorization_keys_rejected(approval):
    path, _, _ = approval
    raw = path.read_text()
    path.write_text(raw[:-1] + ', "context": "desktop-linux"}')
    with pytest.raises(IsolationError):
        db.Harness(path, _process=NoProcess())


@pytest.fixture
def bundled_docker_files(tmp_path, monkeypatch):
    directory = tmp_path.resolve() / 'reviewed-docker-bin'
    directory.mkdir()
    for name in ('docker', 'docker-credential-desktop'):
        file = directory / name
        file.write_text('SYNTHETIC EXECUTABLE SENTINEL: NEVER INVOKE')
        file.chmod(0o755)
    monkeypatch.setattr(db, 'DOCKER_BIN', directory)
    return directory


def test_configured_desktop_helper_discovery_uses_only_fixed_child_path(bundled_docker_files, monkeypatch):
    observed = []
    def no_execution(args, **options):
        observed.append((args, options))
        return subprocess.CompletedProcess(args, 0, b'', b'')
    monkeypatch.setattr(db.subprocess, 'run', no_execution)
    monkeypatch.setenv('PATH', '/UNTRUSTED-PATH-SENTINEL')
    monkeypatch.setenv('DOCKER_CONFIG', '/PRIVATE-CONFIG-SENTINEL')
    process = db.Process.__new__(db.Process)
    PROCESS_FILESYSTEM_INIT(process)
    process.run(['info'])
    args, options = observed[0]
    helper = 'docker-credential-desktop'
    assert shutil.which(helper, path='/usr/bin:/bin') is None
    assert shutil.which(helper, path=options['env']['PATH']) == str(bundled_docker_files / helper)
    assert args[0] == str(bundled_docker_files / 'docker')
    assert 'DOCKER_CONFIG' not in options['env'] and 'PRIVATE-CONFIG-SENTINEL' not in repr(options)
    assert 'UNTRUSTED-PATH-SENTINEL' not in options['env']['PATH']
    assert not options.get('shell')


@pytest.mark.parametrize('name,defect', [('docker', 'missing'), ('docker', 'nonexecutable'),
    ('docker-credential-desktop', 'missing'), ('docker-credential-desktop', 'nonexecutable'),
    ('docker-credential-desktop', 'writable'), ('docker-credential-desktop', 'symlink')])
def test_unreviewed_or_unsafe_docker_executables_fail_closed(bundled_docker_files, name, defect):
    file = bundled_docker_files / name
    if defect == 'missing':
        file.unlink()
    elif defect == 'nonexecutable':
        file.chmod(0o644)
    elif defect == 'writable':
        file.chmod(0o777)
    else:
        outside = bundled_docker_files.parent / 'unreviewed-helper'
        outside.write_text('NEVER INVOKE'); outside.chmod(0o755)
        file.unlink(); file.symlink_to(outside)
    process = db.Process.__new__(db.Process)
    with pytest.raises(IsolationError):
        PROCESS_FILESYSTEM_INIT(process)


@pytest.mark.parametrize('names', [db.CAPS, ['CAP_' + name for name in db.CAPS],
    ['CAP_CHOWN', 'DAC_OVERRIDE', 'CAP_FOWNER', 'SETGID', 'CAP_SETUID'], list(reversed(db.CAPS))])
def test_capability_representations_preserve_exact_allowed_set(names):
    observed = container_observation(); observed['host']['CapAdd'] = names
    check(observed)
    assert db.normalized_capabilities(names) == set(db.CAPS)


@pytest.mark.parametrize('extra', ['SYS_ADMIN', 'CAP_SYS_ADMIN', 'NET_ADMIN', 'CAP_NET_ADMIN',
    'SYS_PTRACE', 'CAP_SYS_PTRACE', 'ALL', 'CAP_ALL', 'UNKNOWN', 'CAP_UNKNOWN',
    'cap_chown', 'CAP_chown', 'chown', 'CAP_CAP_CHOWN', ' CAP_CHOWN', 'CHOWN ',
    'CAP_CHOWN\n', '', 'CAP_', None, 1, True, {}, []])
def test_unknown_forbidden_malformed_or_duplicate_capabilities_fail_closed(extra):
    observed = container_observation(); observed['host']['CapAdd'] = [*db.CAPS, extra]
    with pytest.raises(IsolationError):
        check(observed)


@pytest.mark.parametrize('value', [None, {}, 'CHOWN', ('CHOWN',), 1, True, [],
    db.CAPS[:-1], [*db.CAPS, 'CHOWN'], [*db.CAPS, 'CAP_CHOWN']])
def test_capability_container_shape_completeness_and_uniqueness(value):
    observed = container_observation(); observed['host']['CapAdd'] = value
    with pytest.raises(IsolationError):
        check(observed)


@pytest.mark.parametrize('value', [None, [], 'invalid', 1])
def test_unexpected_inspect_structure_fails_closed(value):
    with pytest.raises(IsolationError):
        check(value)
    observed = container_observation(); observed['host'] = value
    with pytest.raises(IsolationError):
        check(observed)


@pytest.mark.parametrize('field,value', [('Privileged', True), ('NetworkMode', 'host'),
    ('PortBindings', {'5432/tcp': [{'HostPort': '5432'}]}), ('Binds', ['/host:/data']),
    ('CapDrop', []), ('CapDrop', ['CAP_ALL'])])
def test_prefixed_capabilities_do_not_relax_other_host_guards(field, value):
    observed = container_observation()
    observed['host']['CapAdd'] = ['CAP_' + name for name in db.CAPS]
    observed['host'][field] = value
    with pytest.raises(IsolationError):
        check(observed)


def test_cleanup_only_permission_remains_rejected_without_docker_discovery(approval, monkeypatch):
    path, value, _ = approval
    value['operations'] = ['cleanup']
    path.write_text(json.dumps(value))
    monkeypatch.setattr(db, 'Process', lambda: pytest.fail('cleanup-only permission must not discover Docker'))
    with pytest.raises(IsolationError):
        db.Harness(path)
