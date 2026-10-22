"""Pure local-target guards. No connector, subprocess, environment or file reads."""
from dataclasses import dataclass
import re


class IsolationError(ValueError):
    def __init__(self):
        super().__init__('database: isolated target verification required')


@dataclass(frozen=True, repr=False)
class LocalTestTarget:
    host: str
    port: int
    database: str
    project_id: str
    ownership_token: str

    def __repr__(self):
        return 'LocalTestTarget(<redacted>)'


def validate_target(value):
    """Require explicit numeric loopback and owned test name, never a DSN."""
    try:
        if type(value) is not dict or set(value) != {'host', 'port', 'database', 'project_id', 'ownership_token'}:
            raise IsolationError()
        if value['host'] not in ('127.0.0.1', '::1') or type(value['port']) is not int or not 1024 <= value['port'] <= 65535:
            raise IsolationError()
        if not isinstance(value['project_id'], str) or not re.fullmatch(r'digital-twin-test-[a-z0-9]{8,32}', value['project_id']):
            raise IsolationError()
        if value['database'] != value['project_id'].replace('-', '_'):
            raise IsolationError()
        if not isinstance(value['ownership_token'], str) or not re.fullmatch(r'[a-f0-9]{64}', value['ownership_token']):
            raise IsolationError()
        return LocalTestTarget(**value)
    except (ValueError, TypeError, KeyError):
        raise IsolationError() from None


def connection_environment(value, *, credential_file, identity):
    """Planning only, never execution permission. File is a future 0600 pgpass.

    Return an allowlist, never os.environ; the execution preflight separately
    rejects inherited configuration rather than silently overriding it.
    """
    target = validate_target(value)
    identities = {'migration': 'digital_twin_test_migrator', 'indexer': 'digital_twin_test_indexer',
                  'runtime': 'digital_twin_test_runtime', 'anonymous': 'digital_twin_test_anon',
                  'authenticated': 'digital_twin_test_authenticated'}
    if not isinstance(identity, str) or identity not in identities:
        raise IsolationError()
    if (not isinstance(credential_file, str)
            or not re.fullmatch(r'(?:/private)?/tmp/digital-twin-test-[a-z0-9]{8,32}/pgpass', credential_file)
            or credential_file.split('/')[-2] != target.project_id):
        raise IsolationError()
    return {'PGHOST': target.host, 'PGPORT': str(target.port), 'PGDATABASE': target.database,
            'PGUSER': identities[identity], 'PGPASSFILE': credential_file,
            'PGCONNECT_TIMEOUT': '3', 'PGSSLMODE': 'disable',
            'PGOPTIONS': '-c statement_timeout=10000 -c lock_timeout=3000'}


def require_disposable_identity(value, observed):
    """Compare planned observations only; this is NOT execution authorization.

    A Stage B runner must obtain observations independently, with no caller
    override, and recheck on the same connection before destructive operations.
    server_address/server_port describe the independently attested host endpoint,
    not inet_server_addr()/inet_server_port() inside a port-mapped container.
    """
    target = validate_target(value)
    expected = {'database': target.database, 'project_id': target.project_id,
                'ownership_token': target.ownership_token, 'server_address': target.host,
                'server_port': target.port, 'disposable': True}
    if type(observed) is not dict or observed != expected or observed.get('disposable') is not True:
        raise IsolationError()
    return target


def reject_inherited_configuration(environment):
    """Inspect an explicit environment snapshot without reading ambient secrets."""
    if type(environment) is not dict or any(
        not isinstance(key, str) or key.upper().startswith(
            ('PG', 'DATABASE', 'SUPABASE', 'DOCKER', 'COMPOSE', 'DOTENV'))
        for key in environment
    ):
        raise IsolationError()


def validate_host_observation(value, observed, *, image_digest):
    """Pure fixture check, not independent attestation or permission to connect.

    A future trusted collector must obtain effective Docker state itself, verify
    credential-file ownership and correlate DB identity on the same connection.
    Neither an internal network nor requested port flags prove actual isolation.
    """
    target = validate_target(value)
    try:
        fields = {'container_id', 'network_id', 'volume_name', 'image_digest',
                  'container_labels', 'network_labels', 'volume_labels',
                  'network_internal', 'network_members', 'container_networks',
                  'port_bindings', 'mounts'}
        if type(observed) is not dict or set(observed) != fields:
            raise IsolationError()
        for key in ('container_id', 'network_id'):
            if not isinstance(observed[key], str) or not re.fullmatch('[a-f0-9]{64}', observed[key]):
                raise IsolationError()
        if not isinstance(image_digest, str) or not re.fullmatch('sha256:[a-f0-9]{64}', image_digest):
            raise IsolationError()
        labels = {'digital-twin.project': target.project_id,
                  'digital-twin.owner': target.ownership_token}
        expected = {
            'container_id': observed['container_id'], 'network_id': observed['network_id'],
            'volume_name': target.project_id + '-data', 'image_digest': image_digest,
            'container_labels': labels, 'network_labels': labels, 'volume_labels': labels,
            'network_internal': True, 'network_members': [observed['container_id']],
            'container_networks': [observed['network_id']],
            'port_bindings': [{'container_port': '5432/tcp', 'host_ip': target.host,
                               'host_port': target.port}],
            'mounts': [{'type': 'volume', 'name': target.project_id + '-data',
                        'destination': '/var/lib/postgresql/data'}],
        }
        if observed != expected or observed['network_internal'] is not True:
            raise IsolationError()
    except (ValueError, TypeError, KeyError):
        raise IsolationError() from None


def require_database_execution(value, *, environment, operation, observations=None):
    """Deny ALL operations until an independently verified Stage B runner exists.

    Caller dictionaries, including perfectly matching synthetic observations,
    cannot enable connections, bootstrap, migrations, SQL, resets or cleanup.
    There is deliberately no override flag, callback or environment escape hatch.
    """
    validate_target(value)
    reject_inherited_configuration(environment)
    raise IsolationError()
