"""Default-deny container-local connection construction; no host/hosted connector."""
from contextlib import contextmanager
from datetime import datetime, timezone
import json
import os
import platform
from pathlib import Path
import re
import sys
import stat

import psycopg

from .database_ownership import read_private, unique
from .database_target import IsolationError, reject_inherited_configuration

RUNTIME_PLAN = (Path('/run/digital-twin-indexer/runtime-plan.json') if sys.platform == 'linux'
                else Path(__file__).resolve().parents[2] / 'docker/stage-c-runtime.json')
AUTHORIZATION = Path('/run/digital-twin-indexer/authorization.json')
PASSFILE = '/run/digital-twin-indexer/pgpass'
IDENTITY = '''select current_database()=%s and session_user='digital_twin_test_indexer'
 and current_setting('server_version_num')='170011'
 and exists(select 1 from harness.identity where database_name=current_database() and nonce=%s)
 and (select extversion='0.8.7' from pg_catalog.pg_extension where extname='vector')'''


def validate_handoff_metadata(directory, file, *, credential=False):
    """Controls cannot be rewritten by the runner; libpq requires private pgpass."""
    if (not stat.S_ISDIR(directory.st_mode) or directory.st_uid != 0
            or directory.st_gid != 39431 or stat.S_IMODE(directory.st_mode) != 0o750
            or not stat.S_ISREG(file.st_mode) or file.st_nlink != 1
            or file.st_uid != (39431 if credential else 0) or file.st_gid != 39431
            or stat.S_IMODE(file.st_mode) != (0o600 if credential else 0o440)
            or file.st_size > (4096 if credential else 16384)):
        raise IsolationError()


def read_handoff(path, *, credential=False):
    """Only three fixed files, opened without symlink following; never logs bytes."""
    allowed = {Path(PASSFILE)} if credential else {AUTHORIZATION, Path('/run/digital-twin-indexer/runtime-plan.json')}
    if path not in allowed or path.parent != Path('/run/digital-twin-indexer'):
        raise IsolationError()
    directory = os.open(path.parent, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        fd = os.open(path.name, os.O_RDONLY | os.O_NOFOLLOW, dir_fd=directory)
        with os.fdopen(fd, 'rb') as stream:
            validate_handoff_metadata(os.fstat(directory), os.fstat(stream.fileno()), credential=credential)
            return None if credential else stream.read(16385)
    finally:
        os.close(directory)


def runtime_plan():
    raw = (read_handoff(RUNTIME_PLAN) if RUNTIME_PLAN == Path('/run/digital-twin-indexer/runtime-plan.json')
           else RUNTIME_PLAN.read_bytes())
    value = json.loads(raw, object_pairs_hook=unique)
    if (not isinstance(value, dict) or set(value) != {'version', 'scope', 'base_image_digest', 'platform',
            'python_version', 'runner_uid', 'result_image_digest', 'runtime_artifact_sha256',
            'application_artifact_sha256', 'fixture_artifact_sha256', 'owner_approved'}
            or value.get('version') != 1
            or value.get('base_image_digest') != 'sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3'
            or value.get('owner_approved') is not True or value.get('scope') != 'M1-07-stage-c'
            or value.get('python_version') != '3.14.5' or value.get('platform') != 'linux/amd64'
            or value.get('runner_uid') != 39431
            or not re.fullmatch('sha256:[a-f0-9]{64}', value.get('result_image_digest') or '')
            or any(not re.fullmatch('[a-f0-9]{64}', value.get(k) or '') for k in
                   ('runtime_artifact_sha256', 'application_artifact_sha256', 'fixture_artifact_sha256'))):
        raise IsolationError()
    return value


def container_authorization():
    plan = runtime_plan()  # Unapproved/missing artifacts fail before credentials or networking.
    if (sys.platform != 'linux' or os.getuid() != 39431 or sys.version_info[:3] != (3, 14, 5)
            or platform.machine() not in ('x86_64', 'amd64')):
        raise IsolationError()
    reject_inherited_configuration(dict(os.environ))
    value = json.loads(read_handoff(AUTHORIZATION), object_pairs_hook=unique)
    if (set(value) != {'scope', 'expires_at', 'database', 'nonce', 'runtime_plan'}
            or value['scope'] != 'M1-07-stage-c' or value['runtime_plan'] != plan
            or not re.fullmatch('digital_twin_test_[a-f0-9]{24}', value['database'])
            or not re.fullmatch('[a-f0-9]{64}', value['nonce'])):
        raise IsolationError()
    expiry = datetime.fromisoformat(value['expires_at'])
    now = datetime.now(timezone.utc)
    if expiry.tzinfo is None or not now < expiry or (expiry - now).total_seconds() > 3600:
        raise IsolationError()
    read_handoff(Path(PASSFILE), credential=True)  # Validate metadata; libpq alone reads its contents.
    return value


@contextmanager
def container_indexer_connection():
    """Future fixed runner only; current unapproved runtime plan always refuses."""
    connection = None
    try:
        authority = container_authorization()
        connection = psycopg.connect(host='127.0.0.1', port=5432,
            dbname=authority['database'], user='digital_twin_test_indexer',
            passfile=PASSFILE, sslmode='disable', connect_timeout=3, autocommit=True,
            prepare_threshold=None, application_name='digital-twin-stage-c-indexer',
            options='-c statement_timeout=30000 -c lock_timeout=3000 -c idle_in_transaction_session_timeout=30000')
        with connection.cursor() as cursor:
            cursor.execute(IDENTITY, (authority['database'], authority['nonce']))
            if cursor.fetchone() != (True,):
                raise IsolationError()
            cursor.execute('set role digital_twin_indexer')
    except (psycopg.Error, ValueError, KeyError, TypeError, OSError):
        if connection is not None:
            connection.close()
        raise IsolationError() from None
    try:
        yield connection
    finally:
        if connection is not None:
            connection.close()
