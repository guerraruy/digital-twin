"""Fixed, separately authorized Mac-to-loopback synthetic integration runner.

No Docker or database activity occurs on import. Never accepts SQL, DSNs, images,
resource names, credentials or fixture paths from command-line input.
"""
from datetime import datetime, timezone
import io
import json
import os
from pathlib import Path
import re
import tarfile
import tempfile

from . import database_harness as db
from . import database_ownership as own
from . import local_profile as profile
from .database_target import IsolationError
from .publication_harness import PublicationHarness, publisher_bootstrap
from .publisher_membership import INSPECT, reject_unresolved, record_disposal


class LocalHarness(PublicationHarness):
    def apply_migration(self, name):
        super().apply_migration(name)
        # Preserve the legacy suite's empty-schema migration/rollback checks.
        # Probe as soon as existing restricted grants permit it, then again after
        # publication permissions. The third migration's membership scope recurses.
        count = len(self.receipts)
        if (name in (db.MIGRATIONS[-1], profile.MIGRATIONS[-1])
                and getattr(self, '_vector_smoke_receipts', None) != count):
            from .publication_integration import VECTOR_SMOKE
            if self.sql('indexer', VECTOR_SMOKE) != 't':
                raise IsolationError()
            self._vector_smoke_receipts = count

    def _authorize(self):
        db.reject_environment(dict(os.environ))
        try:
            value = json.loads(db.private_file(self._authorization_file), object_pairs_hook=db.unique_object)
            cleanup = getattr(self, '_cleanup_only', False)
            profile.validate_permission(value, cleanup=cleanup)
            previous = getattr(self, '_permission', value)
            if value != previous:
                raise IsolationError()
            self._permission, self.port = value, value['host_port']
            directory = Path(self._authorization_file).parent
            if cleanup and getattr(self, 'ownership', None) is not None:
                receipt = self.ownership
                expected = {k: (r['metadata']['name' if k == 'volume' else 'id'] if r['metadata'] else None)
                            for k, r in receipt.value['resources'].items()}
                network = receipt.value['resources']['network']
                if (network['metadata'] is None and network['state'] == 'creating'
                        and (receipt.path.parent / 'network-created.json').exists()):
                    expected['network'] = profile.recorded_network_id(receipt)
                if (value['receipt_path'] != str(receipt.path)
                        or value['intent_sha256'] != receipt.value['intent_sha256']
                        or value['resources'] != expected
                        or value['host_port'] != receipt.value['intent']['isolation']['host_port']
                        or value['daemon_id'] != receipt.value['intent']['daemon_id']):
                    raise IsolationError()
            if not cleanup:
                reject_unresolved(directory, getattr(self, '_membership_journal', None))
                for path in directory.glob('ownership-*/receipt.json'):
                    current = getattr(self, 'ownership', None)
                    if current is not None and current.path == path:
                        continue
                    receipt = profile.LocalReceipt(path)
                    try:
                        if any(r['state'] != 'removed' for r in receipt.value['resources'].values()):
                            raise IsolationError()
                    finally:
                        receipt.close()
            return value
        except (OSError, ValueError, TypeError):
            raise IsolationError() from None

    def _call(self, *args, data=b'', failure=False):
        if getattr(self, '_cleanup_only', False):
            allowed = (args[:1] in (('context',), ('info',), ('version',), ('inspect',), ('stop',), ('rm',))
                       or args[:2] in (('image', 'inspect'), ('container', 'ls'), ('volume', 'ls'),
                           ('volume', 'inspect'), ('volume', 'rm'), ('network', 'ls'),
                           ('network', 'inspect'), ('network', 'rm'))
                       or (args[:1] == ('exec',) and '/usr/bin/stat' in args))
            if not allowed or data:
                raise IsolationError()
        return super()._call(*args, data=data, failure=failure)

    def sql(self, *args, **kwargs):
        if getattr(self, '_cleanup_only', False):
            raise IsolationError()
        result = super().sql(*args, **kwargs)
        self.sql_executions = getattr(self, 'sql_executions', 0) + 1
        self.sqlstate_assertions = getattr(self, 'sqlstate_assertions', 0) + int(kwargs.get('expected_state') is not None)
        return result

    def preflight(self):
        permission = self._authorize()
        if self._call('context', 'show').stdout.decode().strip() != db.CONTEXT:
            raise IsolationError()
        endpoint = self._call('context', 'inspect', db.CONTEXT, '--format', '{{.Endpoints.docker.Host}}').stdout.decode().strip()
        if endpoint != 'unix://' + str(Path.home() / '.docker/run/docker.sock'):
            raise IsolationError()
        info = self._json('info', '--format', own.INFO_FORMAT)
        if (info.get('id') != permission['daemon_id'] or info.get('os') != 'linux'
                or info.get('arch') not in ('amd64', 'x86_64') or 'Docker Desktop' not in info.get('system', '')):
            raise IsolationError()
        version = self._call('version', '--format', '{{.Server.Version}}').stdout.decode().strip()
        match = re.fullmatch(r'(\d+)\.(\d+)\.(\d+)(?:[-+][\w.-]+)?', version)
        if not match or tuple(map(int, match.groups())) < (28, 0, 0):
            raise IsolationError()  # Older engines have a known localhost publication exposure.
        image = self._json('image', 'inspect', profile.IMAGE, '--format', own.IMAGE_FORMAT)
        if (image.get('os') != 'linux' or image.get('arch') != 'amd64'
                or profile.IMAGE not in image.get('digests', [])
                or not re.fullmatch('sha256:[a-f0-9]{64}', image.get('id', ''))
                or self.image_id not in (None, image['id'])):
            raise IsolationError()
        self.image_id, self.daemon_id = image['id'], info['id']

    def _network_identity(self):
        receipt = self.ownership
        record = receipt.value['resources']['network']
        identifier = record['metadata']['id'] if record['metadata'] else profile.recorded_network_id(receipt)
        value, = self._json('network', 'inspect', identifier)
        metadata = profile.network_identity(value, receipt.value['intent'], identifier)
        if record['metadata'] is None:
            if record['state'] != 'creating':
                raise IsolationError()
            receipt.update(kind='network', state='observed', metadata=metadata)
        elif metadata != record['metadata']:
            raise IsolationError()
        return value, metadata

    def _network_check(self, *, container=None):
        value, metadata = self._network_identity()
        profile.validate_network(value, self.ownership.value['intent'], self.container if self.running else None)
        if container is not None:
            profile.validate_attachment(container, value, self.ownership.value['intent'], self.running)
        return metadata

    def _network_cleanup_check(self):
        value, metadata = self._network_identity()
        if value.get('Containers') != {}:
            raise IsolationError()
        return metadata

    def check_project_inventory(self):
        """Default historical profile permits no existing project resources."""
        for kind in ('container', 'volume', 'network'):
            if self._call(kind, 'ls', *(['--all'] if kind == 'container' else []), '--filter',
                          'label=digital-twin.project', '--format', '{{.ID}}' if kind != 'volume' else '{{.Name}}').stdout.strip():
                raise IsolationError()  # Never adopt leftover test resources.

    def create(self):
        if self.ownership is not None or self.image_id is None:
            raise IsolationError()
        permission = self._authorize()
        self.check_project_inventory()
        self.network = self.project + '-network'
        intent = dict(execution_nonce=self.labels['digital-twin.owner'], project=self.project,
            context=db.CONTEXT, endpoint='unix://' + str(Path.home()/'.docker/run/docker.sock'),
            daemon_id=self.daemon_id, image_digest=profile.DIGEST, image_id=self.image_id,
            labels=self.labels, authorization_scope=profile.SCOPE, authorization_expires_at=permission['expires_at'],
            isolation=profile.isolation(self.port), created_at=datetime.now(timezone.utc).isoformat(),
            types={k: k for k in profile.LocalReceipt.kinds},
            names=dict(container=self.project, volume=self.project+'-data', network=self.network))
        self.ownership = profile.LocalReceipt.create(Path(self._authorization_file).parent /
            ('ownership-'+self.project) / 'receipt.json', intent)
        labels = [x for k, v in self.labels.items() for x in ('--label', k+'='+v)]
        self.ownership.update(kind='network', state='creating')
        identifier = self._call('network', 'create', '--driver', 'bridge', '--ipv6=false',
            *[x for k, v in profile.NETWORK_OPTIONS.items() for x in ('--opt', k+'='+v)], *labels, self.network).stdout.decode().strip()
        profile.record_network_creation(self.ownership, identifier)
        self._network_check()
        self.ownership.update(kind='volume', state='creating')
        self.volume = intent['names']['volume']
        if self._call('volume', 'create', *labels, self.volume).stdout.decode().strip() != self.volume:
            raise IsolationError()
        self.ownership.update(kind='volume', state='observed', metadata=self._volume_check())
        self.ownership.update(kind='container', state='creating')
        self.container = self._call('create', '--pull=never', '--name', self.project, *labels,
            '--network', self.network, '--publish', f'127.0.0.1:{self.port}:5432', '--restart', 'no',
            '--cpus', '2', '--memory', '2g', '--cap-drop', 'ALL',
            *[x for cap in db.CAPS for x in ('--cap-add', cap)], '--security-opt', 'no-new-privileges=true',
            '--mount', f'type=volume,src={self.volume},dst=/var/lib/postgresql/data',
            '--env', 'POSTGRES_PASSWORD_FILE=/run/digital-twin/password', '--env', f'POSTGRES_DB={self.database}',
            '--env', 'POSTGRES_INITDB_ARGS=--auth-local=scram-sha-256 --auth-host=scram-sha-256',
            '--platform', 'linux/amd64', profile.IMAGE, *profile.PG_COMMAND).stdout.decode().strip()
        value = own.container_observation(self._json, self.container)
        self.ownership.update(kind='container', state='observed',
            metadata=profile.validate_container(value, intent, self.container, False))
        self.attest()
        # Read public passwd metadata only; do not extract archive paths.
        archive = self._call('cp', self.container+':/etc/passwd', '-').stdout
        with tarfile.open(fileobj=io.BytesIO(archive)) as tar:
            entry = tar.getmember('passwd')
            if not entry.isfile() or entry.size > 65536:
                raise IsolationError()
            row, = [r.split(':') for r in tar.extractfile(entry).read().decode().splitlines() if r.startswith('postgres:')]
            uid, gid = int(row[2]), int(row[3])
            if min(uid, gid) < 1:
                raise IsolationError()
        pgpass = '\n'.join(f'127.0.0.1:5432:{self.database}:{user}:{self._passwords[key]}' for key, user in db.IDENTITIES.items())+'\n'
        payload = io.BytesIO()
        with tarfile.open(fileobj=payload, mode='w') as tar:
            directory = tarfile.TarInfo('digital-twin'); directory.type = tarfile.DIRTYPE
            directory.mode, directory.uid, directory.gid = 0o700, uid, gid
            tar.addfile(directory)
            for name, text in [('password', self._passwords['admin']), ('pgpass', pgpass)]:
                item = tarfile.TarInfo('digital-twin/'+name); raw = text.encode()
                item.mode, item.uid, item.gid, item.size = 0o600, uid, gid, len(raw)
                tar.addfile(item, io.BytesIO(raw))
        self._call('cp', '--archive', '-', self.container+':/run/', data=payload.getvalue())
        self._credential_uid = uid
        path = self.ownership.path.parent/'indexer.pgpass'
        fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
        with os.fdopen(fd, 'w') as stream:
            stream.write(f'127.0.0.1:{self.port}:{self.database}:{db.IDENTITIES["indexer"]}:{self._passwords["indexer"]}\n')
            stream.flush(); os.fsync(stream.fileno())
        own.sync_directory(path.parent)

    def attest(self, phase='runtime'):
        self.preflight(); self._volume_check()
        intent = self.ownership.value['intent']
        value = own.container_observation(self._json, self.container)
        metadata = profile.validate_container(value, intent, self.container, self.running)
        if metadata != self.ownership.value['resources']['container']['metadata']:
            raise IsolationError()
        self._network_check(container=value)
        consumers = self._call('container', 'ls', '--all', '--no-trunc', '--filter', 'volume='+self.volume,
            '--format', '{{.ID}}').stdout.decode().splitlines()
        if consumers != [self.container]:
            raise IsolationError()
        if self.running:
            profile.host_listener(self.port)
            status = self._call('exec', self.container, '/usr/bin/env', '-i', 'LANG=C', '/usr/bin/stat', '-c',
                '%u:%a:%F', '/run/digital-twin', '/run/digital-twin/pgpass', '/run/digital-twin/password',
                '/var/lib/postgresql/data').stdout.decode().splitlines()
            if status != [f'{self._credential_uid}:700:directory',
                          *[f'{self._credential_uid}:600:regular file']*2, f'{self._credential_uid}:700:directory']:
                raise IsolationError()

    def bootstrap(self):
        if self.sql('admin', db.version_probe(), guard=False) != f'{self.database}|postgres|170011|0.8.7':
            raise IsolationError()
        self._version_verified = True
        self.sql('admin', db.bootstrap_sql(self.database, self.labels['digital-twin.owner'], self._passwords), guard=False)
        self.bootstrapped = True
        if (self.sql('admin', "select count(*) from pg_hba_file_rules where error is not null or auth_method <> 'scram-sha-256';") != '0'
                or self.sql('admin', 'show listen_addresses;') != '*'
                or self.sql('admin', 'show ssl;') != 'off'):
            raise IsolationError()
        self.sql('admin', publisher_bootstrap())

    def cleanup(self):
        """Exact IDs only. Ambiguous creation/deletion requires fresh cleanup review."""
        self._authorize(); self.preflight()
        receipt = self.ownership
        if receipt is None:
            raise IsolationError()
        if self.running:
            self.attest('cleanup')
            self._call('stop', '--time', '10', self.container)
            self.running = False
        for kind in ('container', 'volume', 'network'):
            record = receipt.value['resources'][kind]
            if (kind == 'network' and record['state'] == 'creating' and record['metadata'] is None
                    and (receipt.path.parent / 'network-created.json').exists()):
                self._network_cleanup_check()
                record = receipt.value['resources'][kind]
            if record['state'] == 'removed':
                continue
            if kind == 'network' and record['state'] == 'removing' and record['metadata'] is not None:
                rows = self._call('network', 'ls', '--no-trunc', '--format', '{{.ID}} {{.Name}}').stdout.decode().splitlines()
                identifiers = [row.split() for row in rows]
                if any(len(row) != 2 or not re.fullmatch('[a-f0-9]{64}', row[0]) for row in identifiers):
                    raise IsolationError()
                if all(record['metadata']['id'] not in row and receipt.value['intent']['names']['network'] not in row
                       for row in identifiers):
                    receipt.update(kind='network', state='removed')
                    continue  # Reconcile only a durable removal intent with independently verified absence.
            if record['metadata'] is None:
                # Never discover and delete an unrecorded resource after a lost create response.
                rows = self._call(kind, 'ls', *(['--all'] if kind == 'container' else []), '--format',
                    '{{.Names}}' if kind == 'container' else '{{.Name}}').stdout.decode().splitlines()
                if receipt.value['intent']['names'][kind] in rows:
                    raise IsolationError()
                receipt.update(kind=kind, state='removed')
                continue
            if kind == 'container':
                self.attest('cleanup')
                identifier = record['metadata']['id']
            elif kind == 'volume':
                self._volume_check()
                if self._call('container', 'ls', '--all', '--filter', 'volume='+self.volume, '--format', '{{.ID}}').stdout.strip():
                    raise IsolationError()
                identifier = self.volume
            else:
                self._network_cleanup_check(); identifier = record['metadata']['id']
            if record['state'] == 'observed':
                receipt.update(kind=kind, state='removing')
            self._call('rm', identifier) if kind == 'container' else self._call(kind, 'rm', identifier)
            rows = self._call(kind, 'ls', *(['--all', '--no-trunc'] if kind == 'container' else ['--no-trunc'] if kind == 'network' else []),
                '--format', '{{.ID}} {{.Names}}' if kind == 'container' else '{{.ID}} {{.Name}}' if kind == 'network' else '{{.Name}}').stdout.decode().splitlines()
            if any(identifier in row.split() or receipt.value['intent']['names'][kind] in row.split() for row in rows):
                raise IsolationError()
            receipt.update(kind=kind, state='removed')
        record_disposal(receipt)
        path = receipt.path.parent/'indexer.pgpass'
        if path.exists():
            own.read_private(path); path.unlink(); own.sync_directory(path.parent)
        self._passwords.clear()

    def revoke_authorization(self):
        self._authorize()
        path = Path(self._authorization_file)
        revoked = path.with_name('authorization.revoked.json')
        if revoked.exists():
            raise IsolationError()
        path.rename(revoked)
        own.sync_directory(path.parent)


def recover(authorization_file):
    """Cleanup-only authority cannot bootstrap, index or issue SQL."""
    h = object.__new__(LocalHarness)
    h._authorization_file = authorization_file; h._cleanup_only = True
    h.ownership = None
    value = h._authorize()
    h.ownership = profile.LocalReceipt(Path(value['receipt_path']))
    try:
        h._authorize()
        i = h.ownership.value['intent']
        h.project, h.labels, h.image_id, h.daemon_id = i['project'], i['labels'], i['image_id'], i['daemon_id']
        h.network, h.volume = i['names']['network'], i['names']['volume']
        record = h.ownership.value['resources']['container']
        h.container = record['metadata']['id'] if record['metadata'] else None
        h._process = db.Process(); h._passwords = {}; h._credential_uid = None
        h.running = False
        if h.container is not None and record['state'] != 'removed':
            observation = own.container_observation(h._json, h.container)
            h.running = observation['running']
            if h.running:
                # Public numeric ownership metadata only; no credential content.
                raw = h._call('exec', h.container, '/usr/bin/stat', '-c', '%u', '/run/digital-twin').stdout.decode().strip()
                if not re.fullmatch('[1-9][0-9]{0,5}', raw):
                    raise IsolationError()
                h._credential_uid = int(raw)
        h.cleanup(); h.revoke_authorization()
    finally:
        h.ownership.close()


def run(harness):
    """One disposable build; mandatory failure stops phases and still attempts cleanup."""
    from .publication_integration import exercise_synthetic_indexer, MANIFEST
    import importlib.util
    primary = cleanup = None
    result = None
    try:
        harness.preflight(); harness.create(); harness.start(); harness.bootstrap()
        spec = importlib.util.spec_from_file_location('local_publication_cases', db.ROOT/'supabase/tests/publication_cases.py')
        cases = importlib.util.module_from_spec(spec); spec.loader.exec_module(cases)
        cases.verify(harness)
        with tempfile.TemporaryDirectory(prefix='digital-twin-local-synthetic-') as temporary:
            root = Path(temporary); (root/'content/courses').mkdir(parents=True)
            (root/'content/cv.md').write_bytes((db.ROOT/'tests/fixtures/cv/valid.md').read_bytes())
            (root/'content/courses/synthetic-course.md').write_bytes((db.ROOT/'tests/fixtures/courses/valid.md').read_bytes())
            (root/'content/sources.yaml').write_text(MANIFEST)
            with profile.host_indexer_connection(harness) as connection:
                result = exercise_synthetic_indexer(root, connection, authorization_check=harness._authorize)
        if harness.sql('admin', INSPECT) != 'absent':
            raise IsolationError()
        result['sql_executions'] = harness.sql_executions
        result['expected_sqlstate_assertions'] = harness.sqlstate_assertions
        result['publication_case_definitions_completed'] = len(cases.acceptance_cases())
    except BaseException as error:
        primary = error
    finally:
        try:
            if harness.ownership is not None:
                harness.cleanup()
                harness.revoke_authorization()
        except BaseException as error:
            cleanup = error
        finally:
            if harness.ownership is not None:
                if primary is not None or cleanup is not None:
                    harness.ownership.update(failure='execution_failed')
                harness.ownership.close()
        if primary is not None or cleanup is not None:
            raise IsolationError() from None
    return result


def main(argv=None):
    try:
        parser = db.SafeParser(description='One fixed M1-07 localhost synthetic build; fresh permission required')
        parser.add_argument('--authorization-file', required=True)
        parser.add_argument('--cleanup-only', action='store_true')
        args = parser.parse_args(argv)
        if args.cleanup_only:
            recover(args.authorization_file)
            print('local synthetic integration: exact-resource cleanup verified; permission revoked')
            return 0
        result = run(LocalHarness(args.authorization_file))
        print(json.dumps({'local_synthetic_verified': True, 'real_corpus_published': False,
                          'indexer': result, 'cleanup_verified': True}))
        return 0
    except BaseException:
        print('local synthetic integration: blocked or failed; review private ownership and membership receipts')
        return 2


if __name__ == '__main__':
    raise SystemExit(main())
