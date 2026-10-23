"""Explicitly gated disposable PostgreSQL test lifecycle. Imports perform no I/O.

No general Docker/SQL CLI: executable behavior is the fixed synthetic test suite.
B1 authors this runner; only a separate owner B2 authorization file enables it.
"""
import argparse
from datetime import datetime, timedelta, timezone
import hashlib
import io
import json
import os
from pathlib import Path
import re
import secrets
import stat
import subprocess
import tarfile
import time

from .database_target import IsolationError, reject_inherited_configuration
from .network_attestation import COLLECTOR, NetworkAttestationError, attest_network
from .database_ownership import (Receipt, ISOLATION, cleanup_owned, container_observation,
                                 container_metadata, volume_observation, volume_metadata)

ROOT = Path(__file__).resolve().parents[4]
DIGEST = 'sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3'
IMAGE = 'pgvector/pgvector@' + DIGEST
CONTEXT = 'desktop-linux'
MIGRATIONS = ('20261021000100_vector_store.sql', '20261021000200_vector_store_permissions.sql')
IDENTITIES = {'admin': 'postgres', 'migration': 'digital_twin_test_migrator',
              'indexer': 'digital_twin_test_indexer', 'runtime': 'digital_twin_test_runtime',
              'anonymous': 'digital_twin_test_anon', 'authenticated': 'digital_twin_test_authenticated'}
GROUPS = {'migration': 'digital_twin_owner', 'indexer': 'digital_twin_indexer',
          'runtime': 'digital_twin_runtime', 'anonymous': 'anon', 'authenticated': 'authenticated'}
OPERATIONS = ['create', 'start', 'bootstrap', 'migrate', 'test', 'cleanup']
PG_COMMAND = ['postgres', '-c', 'listen_addresses=127.0.0.1', '-c', 'log_statement=none',
              '-c', 'log_min_error_statement=panic', '-c', 'log_error_verbosity=terse',
              '-c', 'password_encryption=scram-sha-256']
CAPS = ['CHOWN', 'DAC_OVERRIDE', 'FOWNER', 'SETGID', 'SETUID']
DOCKER_BIN = Path('/Applications/Docker.app/Contents/Resources/bin')


def migration_bytes():
    return {name: (ROOT / 'supabase/migrations' / name).read_bytes() for name in MIGRATIONS}


def private_file(path):
    """No symlink ancestors, no general .env, private owned parent and regular file."""
    path = Path(path)
    if not path.is_absolute() or path.name != 'authorization.json' or ROOT in path.parents:
        raise IsolationError()
    # /tmp may be a platform alias; require canonical /private/tmp on macOS.
    if path != path.resolve() or any(p.is_symlink() for p in path.parents):
        raise IsolationError()
    parent, info = path.parent.stat(), path.lstat()
    if (not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid()
            or parent.st_uid != os.getuid() or stat.S_IMODE(info.st_mode) != 0o600
            or stat.S_IMODE(parent.st_mode) != 0o700 or info.st_size > 16384):
        raise IsolationError()
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW)
    with os.fdopen(fd, 'rb') as stream:
        if os.fstat(stream.fileno()) != info:
            raise IsolationError()
        return stream.read(16385)


def validate_authorization(value, *, now, migrations):
    """Authorization concerns permission only; never accepts resource identity."""
    fields = {'scope', 'context', 'image_digest', 'expires_at', 'operations',
              'image_security_review_accepted', 'supabase_parity_limit_accepted', 'docker_desktop_license_confirmed', 'migration_sha256'}
    try:
        if type(value) is not dict or set(value) != fields:
            raise IsolationError()
        expiry = datetime.fromisoformat(value['expires_at'])
        if (expiry.tzinfo is None or not now < expiry <= now.replace(microsecond=0) + timedelta(hours=24)
                or value['scope'] != 'M1-06-stage-b2' or value['context'] != CONTEXT
                or value['image_digest'] != DIGEST or value['operations'] != OPERATIONS
                or value['image_security_review_accepted'] is not True
                or value['supabase_parity_limit_accepted'] is not True
                or value['docker_desktop_license_confirmed'] is not True
                or value['migration_sha256'] != {n: hashlib.sha256(b).hexdigest() for n, b in migrations.items()}):
            raise IsolationError()
    except (ValueError, TypeError, KeyError, OverflowError):
        raise IsolationError() from None


def reject_environment(environment):
    reject_inherited_configuration(environment)
    if any(key.upper().startswith(('POSTGRES', 'DB_', 'RAG_')) or 'DATABASE' in key.upper()
           or key.upper() in ('DIRECT_URL', 'CONNECTION_STRING') for key in environment):
        raise IsolationError()


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise IsolationError()
        result[key] = value
    return result


class Process:
    """Fixed executable, no shell, no inherited environment, captured redacted failures."""
    def __init__(self):
        path = DOCKER_BIN / 'docker'
        # Docker's configured desktop credential store needs its bundled helper.
        # Inspect files only; never invoke the helper or read credentials here.
        for executable in (path, DOCKER_BIN / 'docker-credential-desktop'):
            if (not executable.is_file() or not os.access(executable, os.X_OK)
                    or executable.resolve() != executable
                    or stat.S_IMODE(executable.stat().st_mode) & 0o022):
                raise IsolationError()
        self.executable = str(path)

    def run(self, args, data=b''):
        try:
            return subprocess.run([self.executable, '--context', CONTEXT, *args], input=data,
                                  capture_output=True, timeout=90, check=False,
                                  env={'HOME': str(Path.home()),
                                       'PATH': f'/usr/bin:/bin:{DOCKER_BIN}', 'LANG': 'C'},
                                  cwd='/private/tmp' if Path('/private/tmp').exists() else '/tmp')
        except (OSError, subprocess.SubprocessError):
            raise IsolationError() from None


class Harness:
    """Owns only IDs returned by this instance's successful create operations.

    Transport is an internal unit-test seam, not a CLI/config option. No resume or
    target-ID override exists. Docker administrators are a trusted host boundary.
    """
    def __init__(self, authorization_file, *, _process=None):
        reject_environment(dict(os.environ))
        self._authorization_file = authorization_file
        self._migrations = self.migration_bytes()
        self._authorize()  # Before process discovery or any Docker request.
        self._process = _process if _process is not None else Process()
        self.container = None
        self.volume = None
        self.image_id = None
        self.running = False
        self.bootstrapped = False
        self._credential_uid = None
        self._version_verified = False
        self.project = 'digital-twin-test-' + secrets.token_hex(12)
        self.database = self.project.replace('-', '_')
        self.labels = {'digital-twin.project': self.project, 'digital-twin.owner': secrets.token_hex(32)}
        self._passwords = {key: secrets.token_hex(32) for key in IDENTITIES}
        self.receipts = []
        self.ownership = None
        self.daemon_id = None

    def migration_bytes(self):
        return migration_bytes()

    def __repr__(self):
        return 'Harness(<redacted>)'

    def _authorize(self):
        try:
            value = json.loads(private_file(self._authorization_file), object_pairs_hook=unique_object)
            validate_authorization(value, now=datetime.now(timezone.utc), migrations=self._migrations)
            return value
        except (OSError, ValueError, TypeError):
            raise IsolationError() from None

    def _call(self, *args, data=b'', failure=False):
        self._authorize()  # Expiry/deletion/revocation stops later operations too.
        reject_environment(dict(os.environ))
        if self.ownership is not None:
            self.ownership.check()
        result = self._process.run(list(args), data)
        if result.returncode and not failure:
            raise IsolationError()
        return result

    def _json(self, *args):
        try:
            return json.loads(self._call(*args).stdout)
        except (ValueError, TypeError):
            raise IsolationError() from None

    def preflight(self):
        if self._call('context', 'show').stdout.decode().strip() != CONTEXT:
            raise IsolationError()
        endpoint = self._call('context', 'inspect', CONTEXT, '--format', '{{.Endpoints.docker.Host}}').stdout.decode().strip()
        if endpoint != 'unix://' + str(Path.home() / '.docker/run/docker.sock'):
            raise IsolationError()
        info = self._json('info', '--format', '{"id":{{json .ID}},"os":{{json .OSType}},"arch":{{json .Architecture}},"system":{{json .OperatingSystem}},"cpus":{{json .NCPU}},"memory":{{json .MemTotal}}}')
        if (info.get('os') != 'linux' or info.get('arch') not in ('x86_64', 'amd64') or 'Docker Desktop' not in info.get('system', '')
                or type(info.get('cpus')) is not int or info['cpus'] < 2
                or type(info.get('memory')) is not int or info['memory'] < 3221225472):
            raise IsolationError()
        identifier = info.get('id', '')
        if not isinstance(identifier, str) or not re.fullmatch('[A-Za-z0-9:-]{8,128}', identifier):
            raise IsolationError()
        if self.daemon_id is not None and identifier != self.daemon_id:
            raise IsolationError()
        self.daemon_id = identifier
        # Never pull implicitly. Exact approved image must already be available.
        image = self._json('image', 'inspect', IMAGE, '--format', '{"id":{{json .Id}},"os":{{json .Os}},"arch":{{json .Architecture}},"digests":{{json .RepoDigests}},"entrypoint":{{json .Config.Entrypoint}}}')
        if (image.get('os') != 'linux' or image.get('arch') != 'amd64'
                or IMAGE not in image.get('digests', []) or image.get('entrypoint') != ['docker-entrypoint.sh']
                or not re.fullmatch(r'sha256:[a-f0-9]{64}', image.get('id', ''))):
            raise IsolationError()
        if self.image_id is not None and self.image_id != image['id']:
            raise IsolationError()
        self.image_id = image['id']

    def create(self):
        if self.container is not None or self.volume is not None or self.image_id is None or self.ownership is not None:
            raise IsolationError()
        # Successful lists distinguish absence from permission/daemon errors.
        for kind in ('container', 'volume'):
            ids = self._call(kind, 'ls', *(['--all'] if kind == 'container' else []),
                             '--format', '{{.Names}}' if kind == 'container' else '{{.Name}}').stdout.decode().splitlines()
            if self.project in ids or self.project + '-data' in ids:
                raise IsolationError()
        permission = self._authorize()
        intent = {'execution_nonce': self.labels['digital-twin.owner'], 'project': self.project,
                  'context': CONTEXT, 'endpoint': 'unix://' + str(Path.home() / '.docker/run/docker.sock'),
                  'daemon_id': self.daemon_id, 'image_digest': DIGEST, 'image_id': self.image_id,
                  'labels': self.labels, 'authorization_scope': permission['scope'],
                  'authorization_expires_at': permission['expires_at'], 'isolation': ISOLATION,
                  'created_at': datetime.now(timezone.utc).isoformat(),
                  'types': {'container': 'container', 'volume': 'volume'},
                  'names': {'container': self.project, 'volume': self.project + '-data'}}
        self.ownership = Receipt.create(Path(self._authorization_file).parent /
                                        ('ownership-' + self.project) / 'receipt.json', intent)
        self.ownership.update(kind='volume', state='creating')
        volume = self.project + '-data'
        labels = [item for k, v in self.labels.items() for item in ('--label', f'{k}={v}')]
        output = self._call('volume', 'create', *labels, volume).stdout.decode().strip()
        if output != volume:
            raise IsolationError()
        self.volume = volume
        metadata = self._volume_check()
        self.ownership.update(kind='volume', state='observed', metadata=metadata)
        self.ownership.update(kind='container', state='creating')
        output = self._call('create', '--pull=never', '--name', self.project, *labels,
            '--network', 'none', '--restart', 'no', '--cpus', '2', '--memory', '2g',
            '--cap-drop', 'ALL', *[x for cap in CAPS for x in ('--cap-add', cap)],
            '--security-opt', 'no-new-privileges=true',
            '--mount', f'type=volume,src={volume},dst=/var/lib/postgresql/data',
            '--env', 'POSTGRES_PASSWORD_FILE=/run/digital-twin/password',
            '--env', f'POSTGRES_DB={self.database}',
            '--env', 'POSTGRES_INITDB_ARGS=--auth-local=scram-sha-256 --auth-host=scram-sha-256',
            '--platform', 'linux/amd64', IMAGE, *PG_COMMAND).stdout.decode().strip()
        if not re.fullmatch('[a-f0-9]{64}', output):
            raise IsolationError()
        self.container = output
        observed = container_observation(self._json, self.container)
        metadata = container_metadata(observed, self.ownership.value['intent'], self.container)
        self.ownership.update(kind='container', state='observed', metadata=metadata)
        self.attest()
        # Read only this new stopped image's public passwd file; no archive extraction.
        archive = self._call('cp', self.container + ':/etc/passwd', '-').stdout
        try:
            with tarfile.open(fileobj=io.BytesIO(archive)) as tar:
                entry = tar.getmember('passwd')
                if not entry.isfile() or entry.size > 65536:
                    raise IsolationError()
                users = tar.extractfile(entry).read().decode().splitlines()
            row, = [line.split(':') for line in users if line.startswith('postgres:')]
            uid, gid = int(row[2]), int(row[3])
            if uid < 1 or gid < 1:
                raise IsolationError()
        except (ValueError, KeyError, tarfile.TarError):
            raise IsolationError() from None
        pgpass = '\n'.join(f'127.0.0.1:5432:{self.database}:{user}:{self._passwords[key]}' for key, user in IDENTITIES.items()) + '\n'
        payload = io.BytesIO()
        with tarfile.open(fileobj=payload, mode='w') as tar:
            directory = tarfile.TarInfo('digital-twin'); directory.type = tarfile.DIRTYPE
            directory.mode, directory.uid, directory.gid = 0o700, uid, gid
            tar.addfile(directory)
            for name, value in [('password', self._passwords['admin']), ('pgpass', pgpass)]:
                record = tarfile.TarInfo('digital-twin/' + name)
                raw = value.encode(); record.size = len(raw)
                record.mode, record.uid, record.gid = 0o600, uid, gid
                tar.addfile(record, io.BytesIO(raw))
        self._call('cp', '--archive', '-', self.container + ':/run/', data=payload.getvalue())
        self._credential_uid = uid

    def _volume_check(self):
        if self.volume is None:
            raise IsolationError()
        if self.ownership is None:
            raise IsolationError()
        metadata = volume_metadata(volume_observation(self._json, self.volume), self.ownership.value['intent'])
        recorded = self.ownership.value['resources']['volume']['metadata']
        if recorded is not None and metadata != recorded:
            raise IsolationError()
        return metadata

    def attest(self, phase='runtime'):
        if self.container is None or self.volume is None:
            raise IsolationError()
        self.preflight()
        self._volume_check()
        if self.ownership is None:
            raise IsolationError()
        value = container_observation(self._json, self.container)
        metadata = container_metadata(value, self.ownership.value['intent'], self.container)
        if metadata != self.ownership.value['resources']['container']['metadata']:
            raise IsolationError()
        check_container(value, container=self.container, image_id=self.image_id, project=self.project,
                        labels=self.labels, volume=self.volume, running=self.running)
        if self.running:
            try:
                raw = self._call('exec', '--interactive', '--user', 'postgres', self.container,
                    '/usr/bin/env', '-i', 'PATH=/usr/bin:/bin', 'LANG=C',
                    '/usr/bin/perl', '-', data=COLLECTOR.encode()).stdout
            except IsolationError:
                raise NetworkAttestationError('collector', phase) from None
            attest_network(raw, phase)
            if self._credential_uid is None:
                raise IsolationError()
            status = self._call('exec', self.container, '/usr/bin/env', '-i', 'LANG=C',
                '/usr/bin/stat', '-c', '%u:%a:%F', '/run/digital-twin',
                '/run/digital-twin/pgpass', '/run/digital-twin/password').stdout.decode().strip()
            expected = [f'{self._credential_uid}:700:directory'] + [f'{self._credential_uid}:600:regular file'] * 2
            if status.splitlines() != expected:
                raise IsolationError()

    def start(self):
        self.attest('startup')
        self._call('start', self.container)
        self.running = True
        self.attest('startup')
        for _ in range(60):
            self.attest('startup')
            ready = self._call('exec', '--user', 'postgres', self.container, '/usr/bin/pg_isready',
                               '-h', '127.0.0.1', '-p', '5432', '-d', self.database, '-U', 'postgres', failure=True)
            if ready.returncode == 0:
                return
            time.sleep(0.5)
        raise IsolationError()

    def sql(self, identity, statement, *, expected_state=None, guard=True):
        """Internal fixed-suite API. Never expose arbitrary SQL through arguments/config."""
        if identity not in IDENTITIES or not self.running or (guard and not self.bootstrapped):
            raise IsolationError()
        if not guard:
            probe = version_probe()
            bootstrap = bootstrap_sql(self.database, self.labels['digital-twin.owner'], self._passwords)
            if (identity != 'admin' or self.bootstrapped or
                    (statement != probe and not (self._version_verified and statement == bootstrap))):
                raise IsolationError()
        self.attest()
        user = IDENTITIES[identity]
        prefix = identity_guard(self.database, user, self.labels['digital-twin.owner']) if guard else ''
        result = self._call('exec', '--interactive', '--user', 'postgres', self.container,
            '/usr/bin/env', '-i', 'PATH=/usr/bin:/bin', 'LANG=C',
            'PGPASSFILE=/run/digital-twin/pgpass', 'PGSSLMODE=disable', 'PGCONNECT_TIMEOUT=3',
            '/usr/bin/psql', '--no-psqlrc', '--no-password', '--quiet', '--tuples-only', '--no-align',
            '--set=ON_ERROR_STOP=1', '--set=VERBOSITY=sqlstate', '-h', '127.0.0.1', '-p', '5432',
            '-U', user, '-d', self.database, '--file=-', data=(prefix + statement).encode(), failure=True)
        if expected_state is not None:
            # SQLSTATE only, never echo SQL, rows, passwords or native DETAIL.
            states = re.findall(rb'(?:ERROR|FATAL):\s+([0-9A-Z]{5})\b', result.stderr)
            if result.returncode == 0 or states != [expected_state.encode()]:
                raise IsolationError()
            return ''
        if result.returncode:
            raise IsolationError()
        return result.stdout.decode().strip()

    def bootstrap(self):
        # Fixed initial identity/version checks precede all authored bootstrap DDL.
        actual = self.sql('admin', version_probe(), guard=False)
        if actual != f'{self.database}|postgres|170011|0.8.7':
            raise IsolationError()
        self._version_verified = True
        self.sql('admin', bootstrap_sql(self.database, self.labels['digital-twin.owner'], self._passwords), guard=False)
        self.bootstrapped = True
        if self.sql('admin', "select count(*) from pg_hba_file_rules where error is not null or auth_method <> 'scram-sha-256';") != '0':
            raise IsolationError()
        if self.sql('admin', "show listen_addresses;") != '127.0.0.1':
            raise IsolationError()
        if self.sql('admin', "select extversion from pg_extension where extname='vector';") != '0.8.7':
            raise IsolationError()

    def apply_migration(self, name):
        if len(self.receipts) >= len(MIGRATIONS) or name != MIGRATIONS[len(self.receipts)]:
            raise IsolationError()
        self.sql('migration', self._migrations[name].decode())
        self.receipts.append(name)  # Only after psql's successful explicit COMMIT.

    def cleanup(self):
        if self.ownership is None:
            raise IsolationError()
        if self.running:
            self.attest('cleanup')
            self._call('stop', '--time', '10', self.container)
            self.running = False
            self.attest('cleanup')
        cleanup_owned(self.ownership, self._call, self._json, self.preflight)
        self.container = self.volume = None
        self._passwords.clear()
        self.ownership.close()

    def record_failure(self, interrupted=False):
        # Do not run cleanup automatically or hide the original failure.
        if self.ownership is not None:
            try:
                self.ownership.update(failure='execution_interrupted' if interrupted else 'execution_failed')
            except Exception:
                pass  # Existing journal/resource state remains available for review.
            finally:
                self.ownership.close()


def normalized_capabilities(value):
    """Accept only exact allowed names or their Linux CAP_ spelling, once each."""
    if type(value) is not list:
        raise IsolationError()
    result = set()
    for entry in value:
        if type(entry) is not str:
            raise IsolationError()
        name = entry[4:] if entry.startswith('CAP_') else entry
        if name not in CAPS or name in result:
            raise IsolationError()
        result.add(name)
    return result


def check_container(value, *, container, image_id, project, labels, volume, running):
    """Validate observations obtained internally from Docker, before any SQL."""
    try:
        host = value['host']
        mounts = value['mounts']
        networks = value['networks']
        required_host = {'NetworkMode', 'PortBindings', 'Privileged', 'PublishAllPorts',
                         'Binds', 'VolumesFrom', 'Devices', 'DeviceRequests', 'ExtraHosts',
                         'Links', 'PidMode', 'IpcMode', 'RestartPolicy', 'AutoRemove',
                         'CapDrop', 'CapAdd', 'SecurityOpt', 'Memory', 'NanoCpus'}
        if not required_host <= host.keys():
            raise IsolationError()
        if (value['id'] != container or value['image'] != image_id or value['name'] != '/' + project
                or value['labels'] != labels or value['entrypoint'] != ['docker-entrypoint.sh']
                or value['cmd'] != PG_COMMAND or value['running'] is not running
                or host['NetworkMode'] != 'none' or host.get('PortBindings') not in (None, {})
                or value['ports'] not in (None, {}, {'5432/tcp': None})
                or (set(networks) != {'none'} if running else set(networks) not in (set(), {'none'}))
                or ('none' in networks and not {'IPAddress', 'GlobalIPv6Address'} <= networks['none'].keys())
                or networks.get('none', {}).get('IPAddress') or networks.get('none', {}).get('GlobalIPv6Address')
                or host.get('Privileged') is not False or host.get('PublishAllPorts') is not False
                or host.get('Binds') not in (None, []) or host.get('VolumesFrom') not in (None, [])
                or host.get('Devices') not in (None, []) or host.get('DeviceRequests') not in (None, [])
                or host.get('ExtraHosts') not in (None, []) or host.get('Links') not in (None, [])
                or host.get('PidMode') not in ('', 'private') or host.get('IpcMode') not in ('', 'private')
                or host.get('RestartPolicy', {}).get('Name') != 'no'
                or host.get('AutoRemove') is not False or host.get('CapDrop') != ['ALL']
                or normalized_capabilities(host['CapAdd']) != set(CAPS)
                or host.get('SecurityOpt') not in (['no-new-privileges=true'], ['no-new-privileges'])
                or host.get('Memory') != 2147483648 or host.get('NanoCpus') != 2000000000
                or len(mounts) != 1 or mounts[0].get('Type') != 'volume'
                or mounts[0].get('Name') != volume or mounts[0].get('Destination') != '/var/lib/postgresql/data'
                or mounts[0].get('RW') is not True):
            raise IsolationError()
    except (KeyError, TypeError, AttributeError):
        raise IsolationError() from None


def check_network_file(filename, raw):
    try:
        if filename == '/proc/net/dev':
            devices = [line.split(':')[0].strip() for line in raw.splitlines()[2:] if line.strip()]
            if devices != ['lo']:
                raise IsolationError()
        elif filename == '/proc/net/route':
            if not raw.startswith('Iface') or any(len(line.split()) < 11 or line.split()[0] != 'lo' for line in raw.splitlines()[1:] if line.strip()):
                raise IsolationError()
        elif filename == '/proc/net/ipv6_route':
            if any(line.split()[-1] != 'lo' for line in raw.splitlines() if line.strip()):
                raise IsolationError()
        else:
            raise IsolationError()
    except (IndexError, AttributeError):
        raise IsolationError() from None


def version_probe():
    return "select current_database(), session_user, current_setting('server_version_num'), (select default_version from pg_available_extensions where name='vector');"


def identity_guard(database, user, nonce):
    return f"""do $identity$ begin
if current_database() <> '{database}' or session_user <> '{user}' or
   not exists (select 1 from harness.identity where database_name = current_database() and nonce = '{nonce}') then
  raise exception 'Isolated identity mismatch';
end if; end $identity$;
"""


def bootstrap_sql(database, nonce, passwords):
    restricted = 'nosuperuser nocreatedb nocreaterole noreplication nobypassrls noinherit'
    statements = ['begin;', 'set local log_statement=none;', "set local password_encryption='scram-sha-256';",
                  'revoke all on database postgres, template1 from public;',
                  f'revoke all on database {database} from public;',
                  'create schema extensions;', "create extension vector with schema extensions version '0.8.7';",
                  'create schema harness;', 'revoke all on schema harness from public;',
                  'create table harness.identity (database_name text primary key, nonce text not null);',
                  f"insert into harness.identity values ('{database}', '{nonce}');"]
    for group in GROUPS.values():
        statements.append(f'create role {group} nologin {restricted};')
    for key, user in IDENTITIES.items():
        if key == 'admin':
            continue
        statements.extend([f"create role {user} login {restricted} password '{passwords[key]}';",
            f'grant {GROUPS[key]} to {user} with inherit false, set true;',
            f'grant connect on database {database} to {user};',
            f'grant usage on schema harness to {user};', f'grant select on harness.identity to {user};'])
    statements.extend(['alter schema public owner to digital_twin_test_migrator;',
        'grant usage, create on schema public to digital_twin_owner;',
        'grant usage on schema extensions to digital_twin_owner;',
        'grant usage on type extensions.vector to digital_twin_owner;',
        'grant usage on schema extensions to digital_twin_test_migrator with grant option;',
        'grant usage on type extensions.vector to digital_twin_test_migrator with grant option;',
        'commit;'])
    return '\n'.join(statements)


class SafeParser(argparse.ArgumentParser):
    def error(self, message):
        raise IsolationError()


def run_rehearsal(harness, cases):
    try:
        harness.preflight(); harness.create(); harness.start(); harness.bootstrap()
        cases.verify(harness)
        harness.cleanup()
    except BaseException as error:
        try:
            harness.record_failure(interrupted=isinstance(error, (KeyboardInterrupt, SystemExit)))
        except Exception:
            pass  # Journal/release errors never replace the original execution failure.
        raise


def main(argv=None):
    try:
        parser = SafeParser(description='M1-06 synthetic DB rehearsal; separate B2 authorization required')
        parser.add_argument('--authorization-file', required=True)
        parser.add_argument('--cleanup-only', action='store_true')
        args = parser.parse_args(argv)
        if args.cleanup_only:
            from .database_ownership import Recovery
            Recovery(args.authorization_file).run()
            print('database: exact-resource cleanup passed')
            return 0
        from importlib.util import module_from_spec, spec_from_file_location
        spec = spec_from_file_location('database_cases', ROOT / 'supabase/tests/database_cases.py')
        cases = module_from_spec(spec); spec.loader.exec_module(cases)
        # Two fully fresh identities/volumes demonstrate rebuild repeatability.
        for _ in range(2):
            harness = Harness(args.authorization_file)
            run_rehearsal(harness, cases)
        print('database: two synthetic rehearsals passed')
        return 0
    except BaseException as error:
        if isinstance(error, NetworkAttestationError):
            print(error.diagnostic())
        # No traceback, subprocess stderr, SQL text, environment or credentials.
        print('database: rehearsal blocked or failed; owned resources may require review')
        if 'harness' in locals():
            print('database: recorded target', harness.project, 'container', harness.container or 'unrecorded',
                  'volume', harness.volume or 'unrecorded')
        return 2


if __name__ == '__main__':
    raise SystemExit(main())
