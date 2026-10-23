"""Private local ownership journal. Imports never contact Docker or create files.

The trusted boundary is the local UID and Docker administrator, not a signature.
Checksums detect corruption; they do not authenticate hostile same-UID changes.
"""
import copy
from datetime import datetime, timezone
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import stat

from .database_target import IsolationError

ROOT = Path(__file__).resolve().parents[4]
STATES = {'planned', 'creating', 'observed', 'removing', 'removed'}
TRANSITIONS = {'planned': {'creating', 'removed'}, 'creating': {'observed', 'removed'},
               'observed': {'removing'}, 'removing': {'removed'}, 'removed': set()}
ISOLATION = {'network': 'none', 'published_ports': False, 'privileged': False,
             'data_mount': '/var/lib/postgresql/data', 'cpus': 2, 'memory': 2147483648}


def canonical(value):
    return json.dumps(value, sort_keys=True, separators=(',', ':'), allow_nan=False).encode()


def digest(value):
    return hashlib.sha256(canonical(value)).hexdigest()


def unique(pairs):
    value = {}
    for key, item in pairs:
        if key in value:
            raise IsolationError()
        value[key] = item
    return value


def private_directory(path):
    path = Path(path)
    if (not path.is_absolute() or path != path.resolve() or ROOT == path or ROOT in path.parents
            or any(p.is_symlink() for p in path.parents)):
        raise IsolationError()
    info = path.lstat()
    if not stat.S_ISDIR(info.st_mode) or info.st_uid != os.getuid() or stat.S_IMODE(info.st_mode) != 0o700:
        raise IsolationError()
    return path


def read_private(path):
    private_directory(path.parent)
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW)
    with os.fdopen(fd, 'rb') as stream:
        info = os.fstat(stream.fileno())
        if (not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid()
                or stat.S_IMODE(info.st_mode) != 0o600 or info.st_nlink != 1 or info.st_size > 32768):
            raise IsolationError()
        return stream.read(32769)


def sync_directory(path):
    fd = os.open(path, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


def validate(value):
    """Strict journal schema: identities remain after removal for audit/retry."""
    from .database_harness import CONTEXT, DIGEST
    try:
        if set(value) != {'version', 'intent', 'intent_sha256', 'generation', 'resources', 'failure'} or type(value['version']) is not int or value['version'] != 1:
            raise IsolationError()
        intent = value['intent']
        if (set(intent) != {'execution_nonce', 'project', 'context', 'endpoint', 'daemon_id',
                            'image_digest', 'image_id', 'labels', 'authorization_scope',
                            'authorization_expires_at', 'isolation', 'created_at', 'types', 'names'}
                or not re.fullmatch('[a-f0-9]{64}', intent['execution_nonce'])
                or not re.fullmatch('digital-twin-test-[a-f0-9]{24}', intent['project'])
                or intent['context'] != CONTEXT or intent['image_digest'] != DIGEST
                or not re.fullmatch('sha256:[a-f0-9]{64}', intent['image_id'])
                or intent['endpoint'] != 'unix://' + str(Path.home() / '.docker/run/docker.sock')
                or not re.fullmatch('[A-Za-z0-9:-]{8,128}', intent['daemon_id'])
                or intent['authorization_scope'] not in ('M1-06-stage-b2', 'M1-07-stage-c')
                or intent['labels'] != {'digital-twin.project': intent['project'], 'digital-twin.owner': intent['execution_nonce']}
                or intent['types'] != {'container': 'container', 'volume': 'volume'}
                or intent['names'] != {'container': intent['project'], 'volume': intent['project'] + '-data'}
                or intent['isolation'] != ISOLATION or value['intent_sha256'] != digest(intent)
                or type(value['generation']) is not int or value['generation'] < 0
                or value['failure'] not in (None, 'execution_failed', 'execution_interrupted')
                or set(value['resources']) != {'container', 'volume'}):
            raise IsolationError()
        for key in ('created_at', 'authorization_expires_at'):
            if datetime.fromisoformat(intent[key]).tzinfo is None:
                raise IsolationError()
        for kind, record in value['resources'].items():
            if set(record) != {'state', 'metadata'} or record['state'] not in STATES:
                raise IsolationError()
            metadata = record['metadata']
            if metadata is None:
                if record['state'] not in ('planned', 'creating', 'removed'):
                    raise IsolationError()
                continue
            if record['state'] not in ('observed', 'removing', 'removed'):
                raise IsolationError()
            if kind == 'container':
                if set(metadata) != {'id', 'created'} or not re.fullmatch('[a-f0-9]{64}', metadata['id']):
                    raise IsolationError()
            elif (set(metadata) != {'name', 'created', 'driver', 'scope', 'mountpoint'}
                  or metadata['name'] != intent['names']['volume'] or metadata['driver'] != 'local'
                  or metadata['scope'] != 'local' or not metadata['mountpoint'].startswith('/')
                  or not metadata['mountpoint'].endswith('/' + metadata['name'] + '/_data')):
                raise IsolationError()
            # Docker timestamps can contain nanoseconds and Z.
            if datetime.fromisoformat(metadata['created']).tzinfo is None:
                raise IsolationError()
    except (KeyError, TypeError, ValueError, AttributeError):
        raise IsolationError() from None


class Receipt:
    """Single writer, exclusive directory, fsync + atomic replacement, no reuse."""
    validate = staticmethod(validate)
    kinds = ('container', 'volume')
    def __init__(self, path):
        self.path = Path(path)
        if self.path.name != 'receipt.json':
            raise IsolationError()
        private_directory(self.path.parent)
        self.lock = None
        if (self.path.parent / 'receipt.pending').exists():
            raise IsolationError()
        self.directory_identity = self.path.parent.stat()
        self.lock = os.open(self.path.parent / 'lock', os.O_RDWR | os.O_NOFOLLOW)
        try:
            info = os.fstat(self.lock)
            if (not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid()
                    or stat.S_IMODE(info.st_mode) != 0o600 or info.st_nlink != 1):
                raise IsolationError()
            fcntl.flock(self.lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            self.raw = read_private(self.path)
            envelope = json.loads(self.raw, object_pairs_hook=unique)
            if set(envelope) != {'payload', 'sha256'} or digest(envelope['payload']) != envelope['sha256']:
                raise IsolationError()
            self.validate(envelope['payload'])
            self.value = envelope['payload']
            info = self.path.lstat()
            self.file_identity = (info.st_dev, info.st_ino)
        except BaseException:
            self.close()
            raise

    @classmethod
    def create(cls, path, intent):
        path = Path(path)
        private_directory(path.parent.parent)
        if path.name != 'receipt.json':
            raise IsolationError()
        value = {'version': 1, 'intent': copy.deepcopy(intent), 'intent_sha256': digest(intent),
                 'generation': 0, 'failure': None,
                 'resources': {k: {'state': 'planned', 'metadata': None} for k in cls.kinds}}
        cls.validate(value)
        path.parent.mkdir(mode=0o700)  # Exclusive; never replace an existing run.
        for name, raw in [('lock', b''), ('receipt.json', canonical({'payload': value, 'sha256': digest(value)}))]:
            fd = os.open(path.parent / name, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
            with os.fdopen(fd, 'wb') as stream:
                stream.write(raw); stream.flush(); os.fsync(stream.fileno())
        sync_directory(path.parent); sync_directory(path.parent.parent)
        return cls(path)

    def check(self):
        directory = self.path.parent.stat()
        if (directory.st_dev, directory.st_ino) != (self.directory_identity.st_dev, self.directory_identity.st_ino):
            raise IsolationError()
        if self.lock is None:
            raise IsolationError()
        lock = os.stat(self.path.parent / 'lock', follow_symlinks=False)
        held = os.fstat(self.lock)
        file = self.path.lstat()
        if ((lock.st_dev, lock.st_ino) != (held.st_dev, held.st_ino)
                or stat.S_IMODE(lock.st_mode) != 0o600 or lock.st_nlink != 1
                or (file.st_dev, file.st_ino) != self.file_identity):
            raise IsolationError()
        if (read_private(self.path) != self.raw
                or digest(self.value) != json.loads(self.raw)['sha256']):
            raise IsolationError()

    def update(self, *, kind=None, state=None, metadata=None, failure=None):
        self.check()
        value = copy.deepcopy(self.value)
        if kind is not None:
            record = value['resources'][kind]
            if state not in TRANSITIONS[record['state']]:
                raise IsolationError()
            if metadata is not None:
                if record['metadata'] is not None or state != 'observed':
                    raise IsolationError()
                record['metadata'] = metadata
            record['state'] = state
        elif failure is not None:
            value['failure'] = failure
        else:
            raise IsolationError()
        value['generation'] += 1
        self.validate(value)
        raw = canonical({'payload': value, 'sha256': digest(value)})
        temporary = self.path.parent / 'receipt.pending'
        fd = os.open(temporary, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
        with os.fdopen(fd, 'wb') as stream:
            stream.write(raw); stream.flush(); os.fsync(stream.fileno())
        self.check()
        os.replace(temporary, self.path)
        sync_directory(self.path.parent)
        info = self.path.lstat()
        self.file_identity = (info.st_dev, info.st_ino)
        self.raw, self.value = raw, value

    def close(self):
        if self.lock is not None:
            os.close(self.lock); self.lock = None

    def __repr__(self):
        return 'Receipt(<redacted>)'


VOLUME_FORMAT = ('{"name":{{json .Name}},"labels":{{json .Labels}},"driver":{{json .Driver}},'
                 '"options":{{json .Options}},"created":{{json .CreatedAt}},'
                 '"scope":{{json .Scope}},"mountpoint":{{json .Mountpoint}}}')
CONTAINER_FORMAT = ('{"id":{{json .Id}},"image":{{json .Image}},"name":{{json .Name}},"labels":{{json .Config.Labels}},'
                    '"entrypoint":{{json .Config.Entrypoint}},"cmd":{{json .Config.Cmd}},"host":{{json .HostConfig}},'
                    '"mounts":{{json .Mounts}},"networks":{{json .NetworkSettings.Networks}},'
                    '"ports":{{json .NetworkSettings.Ports}},"running":{{json .State.Running}},"created":{{json .Created}}}')
INFO_FORMAT = '{"id":{{json .ID}},"os":{{json .OSType}},"arch":{{json .Architecture}},"system":{{json .OperatingSystem}}}'
IMAGE_FORMAT = '{"id":{{json .Id}},"digests":{{json .RepoDigests}},"os":{{json .Os}},"arch":{{json .Architecture}}}'


def volume_observation(get, name):
    return get('volume', 'inspect', name, '--format', VOLUME_FORMAT)


def volume_metadata(value, intent):
    if (set(value) != {'name', 'labels', 'driver', 'options', 'created', 'scope', 'mountpoint'}
            or value['labels'] != intent['labels'] or value['options'] not in (None, {})
            or value['name'] != intent['names']['volume']):
        raise IsolationError()
    return {k: value[k] for k in ('name', 'created', 'driver', 'scope', 'mountpoint')}


def container_observation(get, identifier):
    return get('inspect', identifier, '--format', CONTAINER_FORMAT)


def container_metadata(value, intent, identifier):
    if value['id'] != identifier or value['name'] != '/' + intent['names']['container'] or value['labels'] != intent['labels']:
        raise IsolationError()
    return {'id': value['id'], 'created': value['created']}


def cleanup_owned(receipt, call, get, check_context):
    """No discovery-and-delete: only receipt IDs, stopped, attested, no force."""
    from .database_harness import check_container
    receipt.check()
    intent = receipt.value['intent']

    def inventory(kind):
        args = ('container', 'ls', '--all', '--no-trunc', '--format', '{{.ID}} {{.Names}}') if kind == 'container' else ('volume', 'ls', '--format', '{{.Name}}')
        rows = call(*args).stdout.decode().splitlines()
        if kind == 'volume':
            return {row: row for row in rows}
        result = {}
        for row in rows:
            identifier, name = row.split(' ')
            if name in result or not re.fullmatch('[a-f0-9]{64}', identifier):
                raise IsolationError()
            result[name] = identifier
        return result

    def consumers():
        return call('container', 'ls', '--all', '--no-trunc', '--filter',
                    'volume=' + intent['names']['volume'], '--format', '{{.ID}}').stdout.decode().splitlines()

    def check_volume():
        current = volume_metadata(volume_observation(get, intent['names']['volume']), intent)
        if current != receipt.value['resources']['volume']['metadata']:
            raise IsolationError()

    # Never delete if an incomplete creation has an unrecorded existing object.
    check_context()
    existing = {kind: inventory(kind) for kind in ('container', 'volume')}
    for kind in ('container', 'volume'):
        resource = receipt.value['resources'][kind]
        name = intent['names'][kind]
        if resource['metadata'] is None:
            if name in existing[kind] or resource['state'] not in ('planned', 'creating', 'removed'):
                raise IsolationError()
            if resource['state'] != 'removed':
                receipt.update(kind=kind, state='removed')
        elif resource['state'] == 'removed' and (name in existing[kind] or
                (kind == 'container' and resource['metadata']['id'] in existing[kind].values())):
            raise IsolationError()

    container = receipt.value['resources']['container']
    if container['metadata'] is not None and container['state'] != 'removed':
        identifier = container['metadata']['id']
        if intent['names']['container'] not in existing['container']:
            # Only a durable removing intent can reconcile an interrupted deletion.
            if container['state'] != 'removing' or identifier in existing['container'].values():
                raise IsolationError()
            receipt.update(kind='container', state='removed')
        else:
            if existing['container'][intent['names']['container']] != identifier:
                raise IsolationError()
            check_context(); check_volume()
            observed = container_observation(get, identifier)
            if container_metadata(observed, intent, identifier) != container['metadata']:
                raise IsolationError()
            check_container(observed, container=identifier, image_id=intent['image_id'],
                            project=intent['project'], labels=intent['labels'],
                            volume=intent['names']['volume'], running=False)
            if consumers() != [identifier]:
                raise IsolationError()
            if container['state'] == 'observed':
                receipt.update(kind='container', state='removing')
            check_context(); receipt.check()
            # Reinspect immediately before removal; no stop or forced removal here.
            again = container_observation(get, identifier)
            if again != observed or consumers() != [identifier]:
                raise IsolationError()
            call('rm', identifier)
            if intent['names']['container'] in inventory('container'):
                raise IsolationError()
            receipt.update(kind='container', state='removed')

    volume = receipt.value['resources']['volume']
    if volume['metadata'] is not None and volume['state'] != 'removed':
        if intent['names']['volume'] not in inventory('volume'):
            if volume['state'] != 'removing':
                raise IsolationError()
            receipt.update(kind='volume', state='removed')
        else:
            check_context(); check_volume()
            if consumers():
                raise IsolationError()
            if volume['state'] == 'observed':
                receipt.update(kind='volume', state='removing')
            check_context(); check_volume(); receipt.check()
            if consumers():
                raise IsolationError()
            call('volume', 'rm', intent['names']['volume'])
            if intent['names']['volume'] in inventory('volume'):
                raise IsolationError()
            receipt.update(kind='volume', state='removed')
    check_context()  # Includes cached image preservation.


class Recovery:
    """Separate cleanup scope; never constructs a Harness or credentials."""
    AUTHORIZATION_SCOPE = 'M1-06-cleanup'
    EXECUTION_SCOPE = 'M1-06-stage-b2'
    def __init__(self, authorization_file, *, _process=None):
        from . import database_harness as db
        db.reject_environment(dict(os.environ))
        self.authorization_file = Path(authorization_file)
        self.receipt = None
        self.permission = json.loads(db.private_file(self.authorization_file), object_pairs_hook=unique)
        # Validate scope and expiry before receipt reads or process discovery.
        self._validate_permission()
        self.receipt = Receipt(self.permission['receipt_path'])
        try:
            self._authorize()
            self.process = _process if _process is not None else db.Process()
        except BaseException:
            self.receipt.close()
            raise

    def _validate_permission(self):
        from . import database_harness as db
        try:
            p = self.permission
            if (set(p) != {'scope', 'operations', 'expires_at', 'context', 'daemon_id', 'image_digest',
                           'receipt_path', 'execution_nonce', 'intent_sha256', 'resources'}
                    or p['scope'] != self.AUTHORIZATION_SCOPE or p['operations'] != ['cleanup']
                    or p['context'] != db.CONTEXT or p['image_digest'] != db.DIGEST):
                raise IsolationError()
            expiry = datetime.fromisoformat(p['expires_at'])
            now = datetime.now(timezone.utc)
            if expiry.tzinfo is None or not now < expiry <= now + db.timedelta(hours=1):
                raise IsolationError()
        except (KeyError, ValueError, TypeError):
            raise IsolationError() from None

    def _authorize(self):
        from . import database_harness as db
        db.reject_environment(dict(os.environ))
        current = json.loads(db.private_file(self.authorization_file), object_pairs_hook=unique)
        if current != self.permission:
            raise IsolationError()
        self._validate_permission(); self.receipt.check()
        value = self.receipt.value; intent = value['intent']
        expected = {kind: (item['metadata']['id' if kind == 'container' else 'name'] if item['metadata'] else None)
                    for kind, item in value['resources'].items()}
        if (intent['authorization_scope'] != self.EXECUTION_SCOPE
                or self.permission['execution_nonce'] != intent['execution_nonce']
                or self.permission['intent_sha256'] != value['intent_sha256']
                or self.permission['daemon_id'] != intent['daemon_id'] or self.permission['resources'] != expected):
            raise IsolationError()

    def _call(self, *args):
        self._authorize()
        intent = self.receipt.value['intent']
        records = self.receipt.value['resources']
        name = intent['names']['volume']
        allowed = [('context', 'show'),
                   ('context', 'inspect', intent['context'], '--format', '{{.Endpoints.docker.Host}}'),
                   ('info', '--format', INFO_FORMAT),
                   ('image', 'inspect', 'pgvector/pgvector@' + intent['image_digest'], '--format', IMAGE_FORMAT),
                   ('volume', 'inspect', name, '--format', VOLUME_FORMAT),
                   ('volume', 'ls', '--format', '{{.Name}}'),
                   ('container', 'ls', '--all', '--no-trunc', '--format', '{{.ID}} {{.Names}}'),
                   ('container', 'ls', '--all', '--no-trunc', '--filter', 'volume=' + name, '--format', '{{.ID}}')]
        if records['container']['metadata'] is not None:
            identifier = records['container']['metadata']['id']
            allowed.append(('inspect', identifier, '--format', CONTAINER_FORMAT))
            if records['container']['state'] == 'removing':
                allowed.append(('rm', identifier))
        if records['volume']['state'] == 'removing':
            allowed.append(('volume', 'rm', name))
        if args not in allowed:
            raise IsolationError()
        result = self.process.run(list(args), b'')
        if result.returncode:
            raise IsolationError()
        return result

    def _json(self, *args):
        return json.loads(self._call(*args).stdout, object_pairs_hook=unique)

    def check_context(self):
        from . import database_harness as db
        intent = self.receipt.value['intent']
        if (self._call('context', 'show').stdout.decode().strip() != intent['context']
                or self._call('context', 'inspect', intent['context'], '--format', '{{.Endpoints.docker.Host}}').stdout.decode().strip() != intent['endpoint']):
            raise IsolationError()
        info = self._json('info', '--format', INFO_FORMAT)
        if (info['id'] != intent['daemon_id'] or info['os'] != 'linux'
                or info['arch'] not in ('amd64', 'x86_64') or 'Docker Desktop' not in info['system']):
            raise IsolationError()
        image = self._json('image', 'inspect', db.IMAGE, '--format', IMAGE_FORMAT)
        if (image['id'] != intent['image_id'] or db.IMAGE not in image['digests']
                or image['os'] != 'linux' or image['arch'] != 'amd64'):
            raise IsolationError()

    def run(self):
        from . import database_harness as db
        failure = None
        try:
            cleanup_owned(self.receipt, self._call, self._json, self.check_context)
        except BaseException as error:
            failure = error
        try:
            # Consume even failed cleanup permission. Never unlink a replacement.
            current = json.loads(db.private_file(self.authorization_file), object_pairs_hook=unique)
            if current == self.permission:
                self.authorization_file.unlink(); sync_directory(self.authorization_file.parent)
            elif failure is None:
                failure = IsolationError()
        except Exception:
            if failure is None:
                failure = IsolationError()
        finally:
            try:
                self.receipt.close()
            except Exception:
                if failure is None:
                    failure = IsolationError()
        if failure is not None:
            raise failure

    def __repr__(self):
        return 'Recovery(<redacted>)'
