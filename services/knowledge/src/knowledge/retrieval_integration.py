"""Bounded M1-08 handoff over the existing local profile. No import-time I/O.

No general SQL/target CLI. A private, expiring permission binds source, migrations,
the protected receipt and one fresh disposable run. Existing cleanup is unchanged.
"""
from datetime import datetime, timezone
import hashlib
import importlib.util
import json
from pathlib import Path
import re

from . import database_harness as db, local_profile as local, persistent_database as persistent
from .database_target import IsolationError
from .local_harness import LocalHarness
from .publisher_membership import publisher_membership, reject_unresolved, INSPECT
from .retrieval_inventory import attest_protected, project_inventory

MIGRATION = '20261023000100_secure_retrieval.sql'
MIGRATIONS = (*local.MIGRATIONS, MIGRATION)
FILES = (*local.BOUND_FILES, 'supabase/tests/retrieval_cases.py',
    'services/knowledge/src/knowledge/retrieval_inventory.py',
    'services/knowledge/src/knowledge/retrieval_integration.py',
    'services/knowledge/tests/test_retrieval.py',
    'services/knowledge/tests/test_retrieval_inventory.py',
    'services/knowledge/tests/test_retrieval_integration.py')


def bindings():
    return {name: hashlib.sha256((db.ROOT/name).read_bytes()).hexdigest() for name in FILES}


def load_cases():
    spec = importlib.util.spec_from_file_location('live_retrieval_cases', db.ROOT/'supabase/tests/retrieval_cases.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class RetrievalHarness(LocalHarness):
    def __init__(self, permission, protected_path, evidence):
        self.protected_path = Path(protected_path)
        self.evidence = Path(evidence)
        self.case_results = []
        self.prepared_cases = load_cases().acceptance_cases()
        self.case_index = 0
        super().__init__(permission)

    def migration_bytes(self):
        return {n:(db.ROOT/'supabase/migrations'/n).read_bytes() for n in MIGRATIONS}

    def _authorize(self):
        db.reject_environment(dict(__import__('os').environ))
        value = json.loads(db.private_file(self._authorization_file), object_pairs_hook=db.unique_object)
        if (set(value) != {'scope','base_permission','bindings','migration_sha256','protected_receipt_sha256'}
            or value['scope'] != 'M1-08-D101-synthetic' or value['bindings'] != bindings()
            or value['migration_sha256'] != {n:hashlib.sha256(raw).hexdigest() for n,raw in self._migrations.items()}
            or persistent.read_receipt(self.protected_path)[1] != value['protected_receipt_sha256']):
            raise IsolationError()
        permission = value['base_permission']
        # Compatibility validation retains all old profile checks; the outer
        # scope/hash binding above is mandatory and cannot be supplied by D94/D100.
        local.validate_permission(permission)
        if permission != getattr(self, '_permission', permission):
            raise IsolationError()
        self._permission, self.port = permission, permission['host_port']
        directory = Path(self._authorization_file).parent
        reject_unresolved(directory, getattr(self, '_membership_journal', None))
        for path in directory.glob('ownership-*/receipt.json'):
            if getattr(self, 'ownership', None) is not None and self.ownership.path == path:
                continue
            receipt = local.LocalReceipt(path)
            try:
                if any(r['state'] != 'removed' for r in receipt.value['resources'].values()):
                    raise IsolationError()
            finally:
                receipt.close()
        return permission

    def check_project_inventory(self):
        self._authorize()
        receipt, _ = persistent.read_receipt(self.protected_path)
        protected = attest_protected(receipt, self._process.run)
        records = []
        try:
            project_inventory(self._process.run, protected, records.append)
        finally:
            (self.evidence/'positive-inventory.json').write_text(json.dumps(records, indent=2))
            (self.evidence/'positive-inventory.json').chmod(0o600)

    def _call(self, *args, **kwargs):
        result = super()._call(*args, **kwargs)
        if args[:1] == ('exec',) and '/usr/bin/psql' in args:
            self.last_sql = dict(exit_status=result.returncode,
                sqlstates=[s.decode() for s in re.findall(rb'(?:ERROR|FATAL):\s+([0-9A-Z]{5})\b',result.stderr)])
        return result

    def sql(self, identity, statement, **kwargs):
        case = self.prepared_cases[self.case_index] if self.case_index < len(self.prepared_cases) else None
        matching = case is not None and case.sql == statement and case.identity == identity
        output = None
        try:
            output = super().sql(identity, statement, **kwargs)
            if matching:
                if case.expected_output is not None and output != case.expected_output:
                    raise IsolationError()
                self.case_results.append(dict(name=case.name, identity=identity, status='passed',
                    actual_output=output, **self.last_sql))
                self.case_index += 1
                print(f'retrieval SQL {self.case_index}/92 passed: {case.name}', flush=True)
            return output
        except BaseException:
            if matching:
                self.case_results.append(dict(name=case.name, identity=identity,status='failed',
                    expected_state=case.expected_state, actual_output=output, **getattr(self,'last_sql',{})))
            raise

    def apply_migration(self, name):
        if name != MIGRATION:
            return super().apply_migration(name)
        if self.receipts != list(MIGRATIONS[:-1]):
            raise IsolationError()
        with publisher_membership(self):
            self.sql('migration',self._migrations[name].decode())
            self.receipts.append(name)


def run_synthetic(harness):
    """One attempt, mandatory-failure stop; always exact owned-resource cleanup."""
    cases = load_cases()
    stage = 'preflight'
    result = dict(status='running', phase_b_allowed=False)
    try:
        harness.preflight()
        stage = 'create'
        harness.create(); harness.start(); harness.bootstrap()
        stage = 'accepted-migrations'
        for name in MIGRATIONS[:-1]: harness.apply_migration(name)
        stage = 'retrieval-migration-rollback'
        before = harness.sql('admin', "select has_schema_privilege('digital_twin_runtime','extensions','USAGE');")
        with publisher_membership(harness):
            raw = cases.publication().previous_cases().failure_injection(harness._migrations[MIGRATION].decode())
            harness.sql('migration', raw, expected_state='P0001')
        if harness.sql('admin', INSPECT) != 'absent': raise IsolationError()
        if harness.sql('admin', "select to_regprocedure('"+cases.FUNCTION+"') is null;") != 't':
            raise IsolationError()
        if harness.sql('admin', "select has_schema_privilege('digital_twin_runtime','extensions','USAGE');") != before:
            raise IsolationError()
        result['rollback_verified'] = True
        stage = 'retrieval-migration'
        harness.apply_migration(MIGRATION)
        stage = 'retrieval-cases'
        cases.verify(harness)
        if len(harness.case_results) != 92 or harness.sql('admin', INSPECT) != 'absent':
            raise IsolationError()
        result.update(status='passed', phase_b_allowed=True, temporary_membership_absent=True,
                      migrations=list(harness.receipts))
    except BaseException as error:
        import traceback
        result.update(status='failed',failed_stage=stage,error_category=type(error).__name__,
            last_sql=getattr(harness,'last_sql',None),
            frames=[dict(file=Path(f.filename).name,function=f.name,line=f.lineno)
                    for f in traceback.extract_tb(error.__traceback__)])
    finally:
        result['cases'] = harness.case_results
        result.update(passed=sum(c['status']=='passed' for c in harness.case_results),
                      failed=sum(c['status']=='failed' for c in harness.case_results),
                      not_reached=92-len(harness.case_results))
        try:
            if harness.ownership is not None:
                harness.cleanup()
                result['cleanup_verified'] = True
            harness.revoke_authorization()
        except BaseException as error:
            result.update(status='failed',phase_b_allowed=False,cleanup_verified=False,
                          cleanup_category=type(error).__name__)
        finally:
            if harness.ownership is not None:
                if result['status'] != 'passed': harness.ownership.update(failure='execution_failed')
                result['ownership_receipt'] = str(harness.ownership.path)
                harness.ownership.close()
    return result
