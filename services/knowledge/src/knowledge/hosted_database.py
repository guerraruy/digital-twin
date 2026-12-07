"""A target-bound owner connection for the existing M2 admission commands."""
from contextlib import contextmanager
import hashlib
import importlib.metadata
import json
import os
import platform
import re
from typing import Literal

import psycopg
from pydantic import Field

from . import database_harness as db, database_ownership as own, persistent_database as local
from .database_target import IsolationError
from .models import Digest
from .validation import StrictModel


SESSION_TIMEOUTS = """select
    pg_catalog.set_config('statement_timeout', '30s', false),
    pg_catalog.set_config('lock_timeout', '3s', false),
    pg_catalog.set_config('idle_in_transaction_session_timeout', '30s', false)"""


class HostedReceipt(StrictModel):
    version: Literal[1]
    scope: Literal['M2-hosted-corpus']
    project_ref: str = Field(pattern=r'^[a-z0-9]{20}$')
    login: str = Field(pattern=r'^digital_twin_[a-z0-9_]{1,40}$')
    ca_sha256: Digest
    server_version_num: str = Field(pattern=r'^1[6-9][0-9]{4}$')
    vector_version: str = Field(pattern=r'^0\.[0-9]+\.[0-9]+$')
    session_pooler_host: str | None = Field(
        default=None, pattern=r'^aws-[0-9]+-[a-z0-9-]+\.pooler\.supabase\.com$', max_length=100
    )

    @property
    def host(self):
        return self.session_pooler_host or f'db.{self.project_ref}.supabase.co'

    @property
    def connection_user(self):
        if self.session_pooler_host is not None:
            return f'{self.login}.{self.project_ref}'
        return self.login

    @property
    def origin(self):
        return f'https://{self.project_ref}.supabase.co'


def read_receipt(path):
    raw = own.read_private(path)
    value = json.loads(raw, object_pairs_hook=own.unique)
    if value.get('scope') != 'M2-hosted-corpus':
        return local.read_receipt(path)
    if type(value['version']) is not int:
        raise IsolationError()
    return HostedReceipt.model_validate(value), hashlib.sha256(raw).hexdigest()


@contextmanager
def connect(receipt, directory, guard, *, require_admission):
    if not isinstance(receipt, HostedReceipt):
        with local.connect(receipt, directory, guard, require_admission=require_admission) as connection:
            yield connection
        return

    guard()
    environment = dict(os.environ)
    if environment.get('SUPABASE_URL', '').rstrip('/') == receipt.origin:
        # The coordinator also performs restricted HTTPS read-back on this
        # target. Its public gateway inputs never configure this SQL connection.
        for key in ('SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_RUNTIME_TOKEN'):
            environment.pop(key, None)
    db.reject_environment(environment)
    if (not require_admission or platform.python_version() != '3.14.5'
            or importlib.metadata.version('psycopg') != '3.3.6'):
        raise IsolationError()
    ca = directory/'database-ca.pem'
    if hashlib.sha256(own.read_private(ca)).hexdigest() != receipt.ca_sha256:
        raise IsolationError()
    passfile = directory/'indexer.pgpass'
    prefix = f'{receipt.host}:5432:postgres:{receipt.connection_user}:'
    secret = own.read_private(passfile).decode('ascii').removesuffix('\n')
    if not secret.startswith(prefix) or not re.fullmatch('[a-f0-9]{64}', secret[len(prefix):]):
        raise IsolationError()

    with psycopg.connect(host=receipt.host, port=5432, dbname='postgres', user=receipt.connection_user,
                         passfile=str(passfile), sslrootcert=str(ca), sslmode='verify-full',
                         gssencmode='disable', require_auth='scram-sha-256', connect_timeout=5,
                         autocommit=True, prepare_threshold=None,
                         application_name='digital-twin-owner-publication') as connection:
        with connection.cursor() as cursor:
            # Apply the limits to the backend session without relying on pooler startup options.
            cursor.execute(SESSION_TIMEOUTS)
            if cursor.fetchone() != ('30s', '3s', '30s'):
                raise IsolationError()
            cursor.execute(local.IDENTITY)
            database, login, server, vector, _, restricted = cursor.fetchone()
            if (database, login, server, vector, restricted) != (
                    'postgres', receipt.login, receipt.server_version_num, receipt.vector_version, True):
                raise IsolationError()
            cursor.execute('set role digital_twin_indexer')
            for assertion in (local.PERMISSIONS, local.ADMISSION_SCHEMA, local.REVISION_AUTHORITY_SCHEMA):
                cursor.execute(assertion)
                if cursor.fetchone() != (True,):
                    raise IsolationError()
        guard()
        yield connection
