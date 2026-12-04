"""Restricted persistent-local connection; deliberately has no resource lifecycle API."""
from contextlib import contextmanager
from datetime import datetime
import hashlib
import importlib.metadata
import json
import os
from pathlib import Path
import platform
import re
from typing import Literal

import psycopg
from pydantic import Field

from . import database_harness as db, database_ownership as own, local_profile as local
from .database_target import IsolationError
from .validation import StrictModel

PORT = 55474
PROJECT = 'digital-twin-corpus'
DATABASE = 'digital_twin_corpus'
LOGIN = 'digital_twin_corpus_indexer'
MIGRATIONS = {
    '20261021000100_vector_store.sql': '3b69c58de38c19f39f15dfeca3a0957503d58d0b6712b8286a2aa41e32837d1e',
    '20261021000200_vector_store_permissions.sql': 'a29a337148109339e782e89c807623021ef37b34601490aedc50c6336ce16077',
    '20261022000100_corpus_publication.sql': '2cf8d602b2bee6177e76d689c198a892d86aa57061f60c5eefb2a3877c188e41',
}


class PersistentReceipt(StrictModel):
    version: Literal[1]
    scope: Literal['M1-07-persistent-local-corpus']
    daemon_id: str = Field(pattern=r'^[A-Za-z0-9:-]{8,128}$')
    container_id: str = Field(pattern=r'^[a-f0-9]{64}$')
    network_id: str = Field(pattern=r'^[a-f0-9]{64}$')
    image_id: Literal[local.DIGEST]
    owner_nonce: str = Field(pattern=r'^[a-f0-9]{64}$')
    creation_intent_sha256: str = Field(pattern=r'^[a-f0-9]{64}$')
    container_created: str
    network_created: str
    volume_created: str
    migration_sha256: dict[str, str]


def target_plan():
    return dict(host='127.0.0.1', port=PORT, database=DATABASE, indexer_login=LOGIN,
                container=PROJECT, network=PROJECT+'-network', volume=PROJECT+'-data',
                image=local.IMAGE, persistent=True, automatic_data_deletion=False,
                state='proposed-unverified', execution_approved=False)


def migration_hashes():
    actual = {n: hashlib.sha256((db.ROOT/'supabase/migrations'/n).read_bytes()).hexdigest() for n in MIGRATIONS}
    if actual != MIGRATIONS:
        raise IsolationError()
    return actual


def read_receipt(path):
    raw = own.read_private(Path(path))
    envelope = json.loads(raw, object_pairs_hook=own.unique)
    if set(envelope) != {'payload', 'sha256'} or own.digest(envelope['payload']) != envelope['sha256']:
        raise IsolationError()
    receipt = PersistentReceipt.model_validate(envelope['payload'])
    if type(envelope['payload']['version']) is not int or receipt.migration_sha256 != migration_hashes():
        raise IsolationError()
    for value in (receipt.container_created, receipt.network_created, receipt.volume_created):
        if datetime.fromisoformat(value).tzinfo is None:
            raise IsolationError()
    return receipt, hashlib.sha256(raw).hexdigest()


def attest(receipt):
    """Independent read-only Docker checks. No create/start/stop/remove method."""
    db.reject_environment(dict(os.environ))
    process = db.Process()
    def call(*args):
        result = process.run(list(args))
        if result.returncode:
            raise IsolationError()
        return result.stdout.decode().strip()
    def get(*args):
        return json.loads(call(*args), object_pairs_hook=own.unique)
    if (call('context', 'show') != db.CONTEXT
            or call('context', 'inspect', db.CONTEXT, '--format', '{{.Endpoints.docker.Host}}')
            != 'unix://' + str(Path.home()/'.docker/run/docker.sock')):
        raise IsolationError()
    info = get('info', '--format', own.INFO_FORMAT)
    version = call('version', '--format', '{{.Server.Version}}')
    if (info['id'] != receipt.daemon_id or info['os'] != 'linux'
            or info['arch'] not in ('amd64', 'x86_64') or 'Docker Desktop' not in info['system']
            or int(version.split('.')[0]) < 28):
        raise IsolationError()
    settings = Path.home()/'.docker/daemon.json'
    if settings.exists():
        value = json.loads(settings.read_text(), object_pairs_hook=own.unique)
        defaults = value.get('default-network-opts', {}).get('bridge', {})
        if (value.get('allow-direct-routing') or value.get('ip-forward-no-drop')
                or defaults.get('com.docker.network.bridge.trusted_host_interfaces')
                or defaults.get('com.docker.network.bridge.gateway_mode_ipv4', 'nat') != 'nat'):
            raise IsolationError()
    image = get('image', 'inspect', local.IMAGE, '--format', own.IMAGE_FORMAT)
    if (image['id'] != receipt.image_id or image['os'] != 'linux' or image['arch'] != 'amd64'
            or local.IMAGE not in image['digests']):
        raise IsolationError()
    intent = dict(project=PROJECT, image_id=receipt.image_id,
        labels={'digital-twin.project': PROJECT, 'digital-twin.owner': receipt.owner_nonce},
        names=dict(container=PROJECT, network=PROJECT+'-network', volume=PROJECT+'-data'),
        isolation=local.isolation(PORT))
    container = own.container_observation(get, receipt.container_id)
    local.validate_container(container, intent, receipt.container_id, True)
    network, = get('network', 'inspect', receipt.network_id)
    local.network_identity(network, intent, receipt.network_id)
    local.validate_network(network, intent, receipt.container_id)
    local.validate_attachment(container, network, intent, True)
    volume = own.volume_observation(get, PROJECT+'-data')
    own.volume_metadata(volume, intent)
    if (container['created'] != receipt.container_created or network['Created'] != receipt.network_created
            or volume['created'] != receipt.volume_created or volume['driver'] != 'local'
            or volume['scope'] != 'local'
            or call('container', 'ls', '--all', '--no-trunc', '--filter', 'volume='+PROJECT+'-data', '--format', '{{.ID}}') != receipt.container_id):
        raise IsolationError()
    local.host_listener(PORT)


IDENTITY = '''select current_database(), session_user, current_setting('server_version_num'),
 (select extversion from pg_catalog.pg_extension e join pg_catalog.pg_namespace n on n.oid=e.extnamespace
  where e.extname='vector' and n.nspname='extensions'),
 pg_catalog.shobj_description((select oid from pg_catalog.pg_database where datname=current_database()),'pg_database'),
 (select not (rolsuper or rolbypassrls or rolcreatedb or rolcreaterole or rolreplication or rolinherit)
  from pg_catalog.pg_roles where rolname=session_user)'''
PERMISSIONS = '''select current_user='digital_twin_indexer'
 and pg_catalog.has_function_privilege(current_user,'public.transition_corpus_release(text,text,jsonb,text)','EXECUTE')
 and not pg_catalog.has_column_privilege(current_user,'public.corpus_releases','status','UPDATE')
 and not pg_catalog.pg_has_role(current_user,'digital_twin_publisher','MEMBER')
 and not pg_catalog.pg_has_role(session_user,'digital_twin_owner','MEMBER')
 and not pg_catalog.pg_has_role(session_user,'digital_twin_publisher','MEMBER')
 and (select count(*)=1 and bool_and(not m.admin_option and not m.inherit_option and m.set_option)
      from pg_catalog.pg_auth_members m join pg_catalog.pg_roles r on r.oid=m.roleid
      where m.member=(select oid from pg_catalog.pg_roles where rolname=session_user)
      and r.rolname='digital_twin_indexer')
 and (select count(*)=1 from pg_catalog.pg_auth_members m
      where m.member=(select oid from pg_catalog.pg_roles where rolname=session_user))
 and exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_roles r on r.oid=p.proowner
      where p.oid='public.transition_corpus_release(text,text,jsonb,text)'::regprocedure
      and r.rolname='digital_twin_publisher' and not r.rolsuper and not r.rolbypassrls
      and not r.rolcanlogin and p.prosecdef
      and p.proconfig @> array['search_path=pg_catalog, pg_temp','row_security=on','lock_timeout=3s'])
 and (select count(*)=5 and bool_and(c.relrowsecurity and c.relforcerowsecurity)
      from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
      where n.nspname='public' and c.relkind='r'
      and c.oid in ('public.sources'::regclass,'public.documents'::regclass,
       'public.document_chunks'::regclass,'public.corpus_releases'::regclass,'public.corpus_release_documents'::regclass))
 and not exists(select 1 from unnest(array['public.documents','public.document_chunks',
      'public.corpus_releases','public.corpus_release_documents']) as t(name)
      where pg_catalog.has_table_privilege(current_user,t.name,'UPDATE,DELETE,TRUNCATE'))'''


ADMISSION_SCHEMA = "select pg_catalog.to_regclass('public.corpus_admission_attempts') is not null"
REVISION_AUTHORITY_SCHEMA = """select exists (
    select 1 from pg_catalog.pg_class c
    where c.oid=pg_catalog.to_regclass('public.source_revision_authority')
      and c.relrowsecurity and c.relforcerowsecurity
    ) and exists (
    select 1 from pg_catalog.pg_policy p where p.polrelid='public.documents'::regclass
      and p.polname='documents_publisher_revision_authority' and not p.polpermissive
    )"""


@contextmanager
def connect(receipt, directory, guard, *, require_admission=False):
    """Explicit approved capability only; close never stops resources or deletes data."""
    connection = None
    try:
        guard()
        db.reject_environment(dict(os.environ))
        if (platform.system() != 'Darwin' or platform.python_version() != '3.14.5'
                or importlib.metadata.version('psycopg') != '3.3.6'):
            raise IsolationError()
        attest(receipt)
        passfile = Path(directory)/'indexer.pgpass'
        # Single restricted entry; never accept a mixed administrator credential file.
        secret = own.read_private(passfile).decode().strip()
        prefix = f'127.0.0.1:{PORT}:{DATABASE}:{LOGIN}:'
        if not secret.startswith(prefix) or not re.fullmatch('[a-f0-9]{64}', secret[len(prefix):]):
            raise IsolationError()
        connection = psycopg.connect(host='127.0.0.1', hostaddr='127.0.0.1', port=PORT,
            dbname=DATABASE, user=LOGIN, passfile=str(passfile), require_auth='scram-sha-256',
            sslmode='disable', gssencmode='disable', connect_timeout=3, autocommit=True,
            prepare_threshold=None, application_name='digital-twin-approved-publication',
            options='-c statement_timeout=30000 -c lock_timeout=3000 -c idle_in_transaction_session_timeout=30000')
        comment = 'digital-twin-corpus-v1:'+receipt.owner_nonce+':'+own.digest(MIGRATIONS)
        with connection.cursor() as cursor:
            cursor.execute(IDENTITY)
            if cursor.fetchone() != (DATABASE, LOGIN, '170011', '0.8.7', comment, True):
                raise IsolationError()
            cursor.execute('set role digital_twin_indexer')
            cursor.execute(PERMISSIONS)
            if cursor.fetchone() != (True,):
                raise IsolationError()
            cursor.execute(ADMISSION_SCHEMA)
            if cursor.fetchone() != (require_admission,):
                raise IsolationError()
            if require_admission:
                cursor.execute(REVISION_AUTHORITY_SCHEMA)
                if cursor.fetchone() != (True,):
                    raise IsolationError()
        guard()
        yield connection
    finally:
        if connection is not None:
            connection.close()
