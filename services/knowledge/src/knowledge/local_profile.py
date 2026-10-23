"""M1-07 synthetic-only localhost profile; imports perform no external I/O."""
from contextlib import contextmanager
from copy import deepcopy
from datetime import datetime, timedelta, timezone
import hashlib
import importlib.metadata
import ipaddress
import json
import os
from pathlib import Path
import re
import stat
import subprocess
import sys

import psycopg

from . import database_harness as db
from . import database_ownership as own
from .database_target import IsolationError
from .publication_harness import MIGRATIONS, TEST_FILES

SCOPE = 'M1-07-local-synthetic'
CLEANUP_SCOPE = 'M1-07-local-cleanup'
DIGEST = 'sha256:c9f9997c9a711499b212133bc33ea05055d11dfb1e2ce243b516b1f55f0e5eb4'
IMAGE = 'pgvector/pgvector@' + DIGEST
NETWORK_OPTIONS = {'com.docker.network.bridge.gateway_mode_ipv4': 'nat',
                   'com.docker.network.bridge.host_binding_ipv4': '127.0.0.1',
                   'com.docker.network.bridge.enable_icc': 'false'}
PG_COMMAND = [*db.PG_COMMAND[0:1], '-c', 'listen_addresses=*', '-c', 'ssl=off', *db.PG_COMMAND[3:]]
LOCAL_FILES = ('services/knowledge/src/knowledge/local_profile.py',
               'services/knowledge/src/knowledge/local_harness.py',
               'services/knowledge/tests/test_local_database.py')
BOUND_FILES = tuple(n for n in TEST_FILES if '/docker/' not in n and not n.endswith('stage_c_readiness.py')) + LOCAL_FILES


def bindings():
    return {name: hashlib.sha256((db.ROOT / name).read_bytes()).hexdigest() for name in BOUND_FILES}


def validate_permission(value, *, cleanup=False):
    try:
        fields = {'scope', 'context', 'daemon_id', 'image_digest', 'host_port', 'expires_at',
                  'operations', 'synthetic_local_risk_accepted', 'docker_desktop_license_confirmed',
                  'migration_sha256', 'test_sha256'}
        if cleanup:
            fields |= {'receipt_path', 'intent_sha256', 'resources'}
        expiry = datetime.fromisoformat(value['expires_at'])
        now = datetime.now(timezone.utc)
        if (set(value) != fields or value['scope'] != (CLEANUP_SCOPE if cleanup else SCOPE)
                or value['context'] != db.CONTEXT or value['image_digest'] != DIGEST
                or not re.fullmatch('[A-Za-z0-9:-]{8,128}', value['daemon_id'])
                or type(value['host_port']) is not int or not 1024 <= value['host_port'] <= 65535
                or expiry.tzinfo is None or not now < expiry <= now + timedelta(hours=1)
                or value['operations'] != (['cleanup'] if cleanup else db.OPERATIONS)
                or value['synthetic_local_risk_accepted'] is not True
                or value['docker_desktop_license_confirmed'] is not True
                or value['test_sha256'] != bindings()
                or value['migration_sha256'] != {n: hashlib.sha256((db.ROOT/'supabase/migrations'/n).read_bytes()).hexdigest() for n in MIGRATIONS}):
            raise IsolationError()
    except (KeyError, TypeError, ValueError, OverflowError):
        raise IsolationError() from None


def isolation(port):
    return {**own.ISOLATION, 'network': 'private-bridge', 'published_ports': True,
            'host_ip': '127.0.0.1', 'host_port': port}


def validate_receipt(value):
    """Separate strict profile. Legacy receipt validation is never relaxed."""
    try:
        intent = value['intent']
        if (intent['authorization_scope'] != SCOPE or intent['image_digest'] != DIGEST
                or intent['isolation'] != isolation(intent['isolation']['host_port'])
                or type(intent['isolation']['host_port']) is not int
                or not 1024 <= intent['isolation']['host_port'] <= 65535
                or value['intent_sha256'] != own.digest(intent)
                or intent['types'] != {k: k for k in ('container', 'volume', 'network')}
                or intent['names'].get('network') != intent['project'] + '-network'
                or set(value['resources']) != {'container', 'volume', 'network'}):
            raise IsolationError()
        network = value['resources']['network']
        if set(network) != {'state', 'metadata'} or network['state'] not in own.STATES:
            raise IsolationError()
        meta = network['metadata']
        if meta is None:
            if network['state'] not in ('planned', 'creating', 'removed'):
                raise IsolationError()
        elif (network['state'] not in ('observed', 'removing', 'removed') or set(meta) != {'id', 'created'}
              or not re.fullmatch('[a-f0-9]{64}', meta['id'])
              or datetime.fromisoformat(meta['created']).tzinfo is None):
            raise IsolationError()
        # Reuse established common receipt constraints on a DATA-ONLY projection.
        # This does not convert execution permissions or activate the old runner.
        common = deepcopy(value)
        common['resources'].pop('network')
        i = common['intent']; i['types'].pop('network'); i['names'].pop('network')
        i.update(authorization_scope='M1-07-stage-c', image_digest=db.DIGEST, isolation=own.ISOLATION)
        common['intent_sha256'] = own.digest(i)
        own.validate(common)
    except (KeyError, TypeError, ValueError, AttributeError):
        raise IsolationError() from None


class LocalReceipt(own.Receipt):
    validate = staticmethod(validate_receipt)
    kinds = ('network', 'volume', 'container')


def record_network_creation(receipt, identifier):
    """Fsync the successful create response before inspection/configuration checks."""
    receipt.check()
    if (not re.fullmatch('[a-f0-9]{64}', identifier)
            or receipt.value['resources']['network'] != {'state': 'creating', 'metadata': None}):
        raise IsolationError()
    value = dict(version=1, intent_sha256=receipt.value['intent_sha256'], id=identifier)
    path = receipt.path.parent / 'network-created.json'
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
    with os.fdopen(fd, 'wb') as stream:
        stream.write(own.canonical({'payload': value, 'sha256': own.digest(value)}))
        stream.flush(); os.fsync(stream.fileno())
    own.sync_directory(path.parent)
    receipt.check()


def recorded_network_id(receipt):
    receipt.check()
    try:
        envelope = json.loads(own.read_private(receipt.path.parent / 'network-created.json'), object_pairs_hook=own.unique)
        value = envelope['payload']
        if (set(envelope) != {'payload', 'sha256'} or own.digest(value) != envelope['sha256']
                or set(value) != {'version', 'intent_sha256', 'id'} or type(value['version']) is not int
                or value['version'] != 1 or value['intent_sha256'] != receipt.value['intent_sha256']
                or not re.fullmatch('[a-f0-9]{64}', value['id'])):
            raise IsolationError()
        return value['id']
    except (OSError, ValueError, TypeError, KeyError):
        raise IsolationError() from None


def network_identity(value, intent, identifier):
    """Ownership only: unsafe configuration does not prevent empty owned cleanup."""
    try:
        if (not re.fullmatch('[a-f0-9]{64}', identifier) or value['Id'] != identifier
                or value['Name'] != intent['names']['network'] or value['Labels'] != intent['labels']
                or value['Driver'] != 'bridge' or value['Scope'] != 'local'
                or datetime.fromisoformat(value['Created']).tzinfo is None):
            raise IsolationError()
        return {'id': value['Id'], 'created': value['Created']}
    except (KeyError, TypeError, ValueError, AttributeError):
        raise IsolationError() from None


def validate_network(value, intent, container=None):
    try:
        if (value['Name'] != intent['names']['network'] or value['Labels'] != intent['labels']
                or not re.fullmatch('[a-f0-9]{64}', value['Id']) or value['Driver'] != 'bridge'
                or value['Scope'] != 'local' or value['Internal'] is not False
                or value['EnableIPv6'] is not False or value.get('Ingress') is not False
                or value.get('Attachable') is not False or value['Options'] not in (NETWORK_OPTIONS, {**NETWORK_OPTIONS, 'com.docker.network.enable_ipv4': 'true'})
                or set(value.get('Containers') or {}) != ({container} if container else set())
                or value['IPAM']['Driver'] != 'default'
                or any(':' in c.get('Subnet', '') for c in value['IPAM']['Config'])):
            raise IsolationError()
        return {'id': value['Id'], 'created': value['Created']}
    except (KeyError, TypeError, AttributeError):
        raise IsolationError() from None


def validate_container(value, intent, container, running):
    """Retain all old host restrictions; substitute only the authorized networking."""
    try:
        name = intent['names']['network']; port = str(intent['isolation']['host_port'])
        binding = {'5432/tcp': [{'HostIp': '127.0.0.1', 'HostPort': port}]}
        networks = value['networks']
        if (value['host']['NetworkMode'] != name or value['host']['PortBindings'] != binding
                or (value['ports'] != binding if running else value['ports'] not in (None, {}, {'5432/tcp': None}))
                or set(networks) not in ({name}, set() if not running else {name})
                or networks.get(name, {}).get('GlobalIPv6Address')
                or value['cmd'] != PG_COMMAND):
            raise IsolationError()
        # Legacy validator checks capabilities, mounts, ports, resources and identity.
        legacy = deepcopy(value)
        legacy['host'].update(NetworkMode='none', PortBindings={})
        legacy.update(ports={'5432/tcp': None}, networks={'none': {'IPAddress': '', 'GlobalIPv6Address': ''}}, cmd=db.PG_COMMAND)
        db.check_container(legacy, container=container, image_id=intent['image_id'],
            project=intent['project'], labels=intent['labels'], volume=intent['names']['volume'], running=running)
        return own.container_metadata(value, intent, container)
    except (KeyError, TypeError, AttributeError):
        raise IsolationError() from None


def validate_attachment(container, network, intent, running):
    """Configured identity before start; correlated endpoint evidence while running."""
    try:
        name = intent['names']['network']
        attached = container['networks'].get(name)
        if set(container['networks']) not in ({name}, set() if not running else {name}):
            raise IsolationError()
        if not running:
            if (network['Containers'] != {} or (attached is not None and
                    (attached.get('NetworkID', '') not in ('', network['Id'])
                     or any(attached.get(k) for k in ('EndpointID', 'IPAddress', 'Gateway',
                         'GlobalIPv6Address', 'IPv6Gateway', 'MacAddress'))))):
                raise IsolationError()
            return
        if (not isinstance(attached, dict) or attached['NetworkID'] != network['Id']
                or not re.fullmatch('[a-f0-9]{64}', attached['EndpointID'])
                or attached.get('GlobalIPv6Address') or attached.get('IPv6Gateway')
                or set(network['Containers']) != {container['id']}):
            raise IsolationError()
        endpoint = network['Containers'][container['id']]
        address = ipaddress.ip_address(attached['IPAddress'])
        observed = ipaddress.ip_interface(endpoint['IPv4Address'])
        if (address.version != 4 or not address.is_private or address.is_loopback or address.is_link_local
                or address.is_unspecified or address.is_multicast
                or observed.version != 4 or observed.ip != address
                or endpoint['EndpointID'] != attached['EndpointID']
                or endpoint['Name'] != intent['names']['container'] or endpoint.get('IPv6Address')
                or not any(address in ipaddress.ip_network(c['Subnet']) for c in network['IPAM']['Config'])):
            raise IsolationError()
    except (KeyError, TypeError, ValueError, AttributeError):
        raise IsolationError() from None


HOST_IDENTITY = '''select current_database(), session_user, current_setting('server_version_num'),
 exists(select 1 from harness.identity where database_name=%s and nonce=%s),
 (select extversion from pg_catalog.pg_extension where extname='vector')'''


@contextmanager
def host_indexer_connection(harness):
    """Trusted local runner supplies authority, never a DSN or untrusted kwargs."""
    connection = None
    try:
        permission = harness._authorize()
        db.reject_environment(dict(os.environ))
        if sys.platform != 'darwin' or sys.version_info[:3] != (3, 14, 5) or importlib.metadata.version('psycopg') != '3.3.6':
            raise IsolationError()
        harness.attest()
        intent = harness.ownership.value['intent']
        if (not harness.bootstrapped or harness.database != harness.project.replace('-', '_')
                or not re.fullmatch('digital-twin-test-[a-f0-9]{24}', harness.project)
                or harness.port != permission['host_port']
                or intent['isolation'] != isolation(harness.port)
                or intent['project'] != harness.project
                or intent['labels'] != harness.labels):
            raise IsolationError()
        own.private_directory(harness.ownership.path.parent)
        passfile = harness.ownership.path.parent / 'indexer.pgpass'
        info = passfile.lstat()
        if (not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid()
                or stat.S_IMODE(info.st_mode) != 0o600 or info.st_nlink != 1):
            raise IsolationError()
        connection = psycopg.connect(host='127.0.0.1', hostaddr='127.0.0.1', port=harness.port,
            dbname=harness.database, user=db.IDENTITIES['indexer'], passfile=str(passfile),
            require_auth='scram-sha-256', sslmode='disable', gssencmode='disable', connect_timeout=3,
            autocommit=True, prepare_threshold=None, application_name='digital-twin-local-synthetic',
            options='-c statement_timeout=30000 -c lock_timeout=3000 -c idle_in_transaction_session_timeout=30000')
        with connection.cursor() as cursor:
            cursor.execute(HOST_IDENTITY, (harness.database, harness.labels['digital-twin.owner']))
            if cursor.fetchone() != (harness.database, db.IDENTITIES['indexer'], '170011', True, '0.8.7'):
                raise IsolationError()
            cursor.execute('set role digital_twin_indexer')
        harness._authorize()
    except (psycopg.Error, OSError, ValueError, KeyError, TypeError):
        if connection is not None:
            try:
                connection.close()
            except psycopg.Error:
                pass
        raise IsolationError() from None
    try:
        yield connection
    finally:
        primary = sys.exc_info()[0]
        try:
            connection.close()
        except psycopg.Error:
            if primary is None:
                raise IsolationError() from None


def host_listener(port):
    """Independent read-only Mac socket observation; no shell or inherited config."""
    try:
        if type(port) is not int or not 1024 <= port <= 65535:
            raise IsolationError()
        result = subprocess.run(['/usr/sbin/lsof', '-nP', '-a', f'-iTCP:{port}',
            '-sTCP:LISTEN', '-FfnPt'], capture_output=True, timeout=5, check=False,
            env={'PATH': '/usr/bin:/bin', 'LANG': 'C'}, cwd='/private/tmp')
        if result.returncode != 0:
            raise IsolationError()
        validate_listener(result.stdout, port)
    except (OSError, subprocess.SubprocessError):
        raise IsolationError() from None


def validate_listener(raw, port):
    """All observed listeners must be IPv4 TCP on the exact numeric loopback."""
    try:
        records = []
        current = None
        for line in raw.decode('ascii').splitlines():
            if line.startswith('f'):
                current = {}; records.append(current)
            elif line[:1] in ('n', 'P', 't'):
                if current is None or line[0] in current:
                    raise IsolationError()
                current[line[0]] = line[1:]
            elif line.startswith('p') and line[1:].isdigit():
                current = None
            else:
                raise IsolationError()
        if not records or any(r != {'t':'IPv4', 'P':'TCP', 'n':f'127.0.0.1:{port}'} for r in records):
            raise IsolationError()
    except (UnicodeError, AttributeError):
        raise IsolationError() from None
