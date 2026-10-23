"""Durable, receipt-bound temporary publisher membership; fixed SQL only."""
from contextlib import contextmanager
import json
import os
import re

from .database_ownership import canonical, digest, read_private, sync_directory, unique
from .database_target import IsolationError

GRANT = 'grant digital_twin_publisher to digital_twin_test_migrator with inherit false, set true;'
REVOKE = 'revoke digital_twin_publisher from digital_twin_test_migrator;'
INSPECT = """select case when count(*)=0
 and not pg_catalog.pg_has_role('digital_twin_test_migrator','digital_twin_publisher','MEMBER') then 'absent'
 when count(*)=1 and bool_and(not m.inherit_option and m.set_option and not m.admin_option)
 and not pg_catalog.pg_has_role('digital_twin_owner','digital_twin_publisher','MEMBER')
 then 'set-only' else 'unexpected' end from pg_catalog.pg_auth_members m
 join pg_catalog.pg_roles r on r.oid=m.roleid join pg_catalog.pg_roles u on u.oid=m.member
 where r.rolname='digital_twin_publisher' and u.rolname='digital_twin_test_migrator';"""
STATES = {'intent', 'granted', 'revoking', 'absent', 'unresolved', 'disposed'}


class MembershipCleanupError(IsolationError):
    def __init__(self, primary=None):
        super().__init__()
        # Categories only, never native messages, SQL text or credentials.
        self.primary_category = ('interrupted' if isinstance(primary, (KeyboardInterrupt, SystemExit))
                                 else 'operation_failed' if primary else None)
        self.cleanup_category = 'publisher_membership_unresolved'


def read_journal(path):
    try:
        envelope = json.loads(read_private(path), object_pairs_hook=unique)
        value = envelope['payload']
        if (set(envelope) != {'payload', 'sha256'} or digest(value) != envelope['sha256']
                or set(value) != {'version', 'intent_sha256', 'container_id', 'state', 'generation',
                                  'primary_category', 'cleanup_category'}
                or value['version'] != 1 or value['state'] not in STATES
                or value['primary_category'] not in (None, 'interrupted', 'operation_failed')
                or value['cleanup_category'] not in (None, 'revocation_unverified', 'unexpected_membership')
                or type(value['generation']) is not int or value['generation'] < 1
                or not re.fullmatch('[a-f0-9]{64}', value['intent_sha256'])
                or not re.fullmatch('[a-f0-9]{64}', value['container_id'])):
            raise IsolationError()
        return value
    except (ValueError, TypeError, KeyError):
        raise IsolationError() from None


class MembershipJournal:
    def __init__(self, receipt):
        receipt.check()
        self.receipt = receipt
        self.path = receipt.path.parent / 'publisher.json'
        container = receipt.value['resources']['container']['metadata']
        if container is None:
            raise IsolationError()
        self.value = dict(version=1, intent_sha256=receipt.value['intent_sha256'],
                          container_id=container['id'], state='absent', generation=0,
                          primary_category=None, cleanup_category=None)
        if self.path.exists():
            value = read_journal(self.path)
            if (value['intent_sha256'] != self.value['intent_sha256']
                    or value['container_id'] != container['id'] or value['state'] != 'absent'):
                raise IsolationError()
            self.value = value

    def write(self, state, *, primary=None, cleanup=None):
        self.receipt.check()
        if state not in STATES:
            raise IsolationError()
        if self.path.exists() and read_journal(self.path) != self.value:
            raise IsolationError()
        value = {**self.value, 'state': state, 'generation': self.value['generation'] + 1}
        if primary is not None:
            value['primary_category'] = primary
        if cleanup is not None:
            value['cleanup_category'] = cleanup
        pending = self.path.with_name('publisher.pending')
        fd = os.open(pending, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
        with os.fdopen(fd, 'wb') as stream:
            stream.write(canonical({'payload': value, 'sha256': digest(value)}))
            stream.flush()
            os.fsync(stream.fileno())
        self.receipt.check()
        os.replace(pending, self.path)
        sync_directory(self.path.parent)
        self.value = value


def reject_unresolved(directory, allowed=None):
    """Only journals within the private authorization directory; no resource adoption."""
    for folder in directory.glob('ownership-digital-twin-test-*'):
        if folder.is_symlink() or not folder.is_dir():
            raise IsolationError()
        path = folder / 'publisher.json'
        if (folder / 'publisher.pending').exists():
            raise IsolationError()
        if path.exists() and path != allowed and read_journal(path)['state'] not in ('absent', 'disposed'):
            raise IsolationError()


@contextmanager
def publisher_membership(harness):
    if getattr(harness, '_publisher_prepared', False):
        raise IsolationError()
    journal = MembershipJournal(harness.ownership)
    if harness.sql('admin', INSPECT) != 'absent':
        journal.write('unresolved', cleanup='unexpected_membership')
        raise MembershipCleanupError()
    # Durable intent precedes even a grant that might commit without acknowledgement.
    journal.write('intent')
    harness._membership_journal = journal.path
    primary = None
    try:
        harness.sql('admin', GRANT)
        if harness.sql('admin', INSPECT) != 'set-only':
            raise IsolationError()
        journal.write('granted')
        harness._publisher_prepared = True
        yield
    except BaseException as error:
        primary = error
        raise
    finally:
        harness._publisher_prepared = False
        cleanup_failed = False
        try:
            journal.write('revoking')
        except BaseException:
            cleanup_failed = True
        # Even a journal write failure must not suppress the revoke attempt.
        try:
            harness.sql('admin', REVOKE)
            if harness.sql('admin', INSPECT) != 'absent':
                raise IsolationError()
        except BaseException:
            cleanup_failed = True
        try:
            if cleanup_failed:
                raise IsolationError()
            journal.write('absent', primary=MembershipCleanupError(primary).primary_category)
            harness._membership_journal = None
        except BaseException:
            try:
                journal.write('unresolved', primary=MembershipCleanupError(primary).primary_category,
                              cleanup='revocation_unverified')
            except BaseException:
                pass  # Intent/pending state still blocks subsequent execution.
            harness._membership_journal = None  # No active-scope exemption for later phases.
            raise MembershipCleanupError(primary) from None


def record_disposal(receipt):
    """Only after exact-resource recovery verified both DB-bearing resources removed."""
    if any(r['state'] != 'removed' for r in receipt.value['resources'].values()):
        raise IsolationError()
    path = receipt.path.parent / 'publisher.json'
    if path.exists():
        value = read_journal(path)
        # Re-open unresolved journals only for disposal, never to resume SQL.
        journal = object.__new__(MembershipJournal)
        journal.receipt, journal.path, journal.value = receipt, path, value
        if (value['intent_sha256'] != receipt.value['intent_sha256']
                or value['container_id'] != receipt.value['resources']['container']['metadata']['id']):
            raise IsolationError()
        journal.write('disposed')
