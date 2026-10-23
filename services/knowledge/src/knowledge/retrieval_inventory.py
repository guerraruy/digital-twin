"""Read-only M1-08 inventory: positive Docker filters, exact client-side ownership.

No lifecycle API or automatic filter fallback. Errors retain safe diagnostics and
fail closed. Only fixed metadata commands are passed through this module.
"""
import json
import re

from .database_target import IsolationError
from . import database_ownership as own, local_profile as local, persistent_database as persistent


def command_record(arguments, result):
    """For metadata-only commands; never use this recorder for SQL or credentials."""
    def sanitized(raw):
        text = raw.decode('utf-8', errors='replace')
        text = re.sub(r'(?i)(password|token|secret|api[_-]?key)([=: ]+)[^\s]+',
                      r'\1\2[REDACTED]', text)
        return text[:8192]
    return dict(arguments=list(arguments), exit_status=result.returncode,
                stdout=sanitized(result.stdout), stderr=sanitized(result.stderr))


def project_inventory(run, protected, record):
    """Require exactly the independently attested protected identities.

    Extra resources are never ignored/deleted. Full IDs prevent prefix matches.
    Missing resources also fail: an empty listing is not proof of safe ownership.
    """
    if set(protected) != {'container', 'network', 'volume'}:
        raise IsolationError()
    result = {}
    for kind in ('container', 'network', 'volume'):
        args = [kind, 'ls', *(['--all', '--no-trunc'] if kind == 'container'
            else ['--no-trunc'] if kind == 'network' else []),
            '--filter', 'label=digital-twin.project', '--format',
            '{{.Name}}' if kind == 'volume' else '{{.ID}}']
        response = run(args)
        record(command_record(args, response))
        if response.returncode:
            raise IsolationError()
        rows = response.stdout.decode('utf-8').splitlines()
        if rows != [protected[kind]]:
            raise IsolationError()
        result[kind] = rows
    return result


def attest_protected(receipt, run):
    """Same persistent identity/isolation checks; accepts its actual stopped state.

    Never starts a container, connects to PostgreSQL or changes a receipt.
    """
    from pathlib import Path
    from . import database_harness as db
    def call(*args):
        result = run(list(args))
        if result.returncode:
            raise IsolationError()
        return result.stdout.decode().strip()
    def get(*args):
        return json.loads(call(*args), object_pairs_hook=own.unique)
    if (call('context', 'show') != db.CONTEXT or
        call('context', 'inspect', db.CONTEXT, '--format', '{{.Endpoints.docker.Host}}')
            != 'unix://' + str(Path.home()/'.docker/run/docker.sock') or
        get('info', '--format', own.INFO_FORMAT)['id'] != receipt.daemon_id):
        raise IsolationError()
    image = get('image', 'inspect', local.IMAGE, '--format', own.IMAGE_FORMAT)
    if image['id'] != receipt.image_id or local.IMAGE not in image['digests']:
        raise IsolationError()
    intent = dict(project=persistent.PROJECT, image_id=receipt.image_id,
        labels={'digital-twin.project': persistent.PROJECT, 'digital-twin.owner': receipt.owner_nonce},
        names=dict(container=persistent.PROJECT, network=persistent.PROJECT+'-network',
                   volume=persistent.PROJECT+'-data'), isolation=local.isolation(persistent.PORT))
    container = own.container_observation(get, receipt.container_id)
    local.validate_container(container, intent, receipt.container_id, container['running'])
    network, = get('network', 'inspect', receipt.network_id)
    local.network_identity(network, intent, receipt.network_id)
    local.validate_network(network, intent, receipt.container_id if container['running'] else None)
    local.validate_attachment(container, network, intent, container['running'])
    volume = own.volume_observation(get, persistent.PROJECT+'-data')
    own.volume_metadata(volume, intent)
    if (container['created'], network['Created'], volume['created']) != (
            receipt.container_created, receipt.network_created, receipt.volume_created):
        raise IsolationError()
    if call('container', 'ls', '--all', '--no-trunc', '--filter',
            'volume='+persistent.PROJECT+'-data', '--format', '{{.ID}}') != receipt.container_id:
        raise IsolationError()
    return dict(container=receipt.container_id, network=receipt.network_id,
                volume=persistent.PROJECT+'-data')
