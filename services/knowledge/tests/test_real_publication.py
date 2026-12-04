"""Offline capability/encoding tests; no real database, Docker, secret or provider use."""
from copy import deepcopy
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
import hashlib
import json
import os
import re
from pathlib import Path
from types import SimpleNamespace

import pytest

from knowledge import real_publication as real, persistent_database as persistent
from knowledge import database_ownership as own, local_profile as local
from knowledge.database_target import IsolationError
from knowledge.index_cli import main
from knowledge.normalize import canonical_json
from knowledge.releases import IndexingError
from test_postgres_store import Connection


@pytest.fixture(autouse=True)
def no_external(monkeypatch):
    monkeypatch.setattr(persistent.db.Process, '__init__', lambda *a, **k: pytest.fail('Docker forbidden'))
    monkeypatch.setattr(persistent.psycopg, 'connect', lambda **k: pytest.fail('PostgreSQL forbidden'))
    monkeypatch.setattr(real.StandardHttpsTransport, 'post', lambda *a, **k: pytest.fail('Provider forbidden'))


def private(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.parent.chmod(0o700)
    path.write_text(json.dumps(value) if not isinstance(value, str) else value)
    path.chmod(0o600)
    return path


def receipt_value():
    return dict(version=1, scope='M1-07-persistent-local-corpus', daemon_id='local-daemon',
        container_id='a'*64, network_id='b'*64, image_id=local.DIGEST, owner_nonce='c'*64,
        creation_intent_sha256='d'*64, container_created='2026-10-23T10:00:00Z',
        network_created='2026-10-23T10:00:00Z', volume_created='2026-10-23T10:00:00Z',
        migration_sha256=persistent.MIGRATIONS)


def setup_approval(fixture_root, tmp_path, monkeypatch):
    prepared, dry = real.review(fixture_root)
    directory = tmp_path/'private'
    value = receipt_value()
    receipt = private(directory/'database-receipt.json', dict(payload=value, sha256=own.digest(value)))
    hashes = real.code_hashes()
    approval = dict(version=1, scope='M1-07-real-publication',
        expires_at=(datetime.now(timezone.utc)+timedelta(minutes=20)).isoformat(), execution_nonce='e'*64,
        release_id=dry['expected_release_id'], embedding_fingerprint=dry['embedding_fingerprint'],
        snapshot_sha256=dry['snapshot_sha256'], target_receipt_sha256=hashlib.sha256(receipt.read_bytes()).hexdigest(),
        code_sha256=hashes, max_input_tokens=10000, max_requests=1, max_cost_nanodollars=10000000,
        content_approved=True, provider_processing_approved=True, expense_approved=True,
        persistent_target_approved=True, publication_approved=True)
    path = private(directory/'authorization.json', approval)
    # Test-only root/capability seams; no CLI switch can substitute production checks.
    monkeypatch.setattr(real.db, 'ROOT', fixture_root)
    monkeypatch.setattr(real, 'code_hashes', lambda: hashes)
    monkeypatch.setattr(persistent, 'migration_hashes', lambda: persistent.MIGRATIONS)
    return path, approval, prepared, dry


def test_offline_review_is_deterministic_and_no_credentials_are_read(fixture_root, monkeypatch):
    monkeypatch.setattr(own, 'read_private', lambda *a: pytest.fail('No private file read during dry run'))
    a, first = real.review(fixture_root)
    b, second = real.review(fixture_root)
    assert first == second and a.release.release_id == b.release.release_id
    assert first['published'] is False and first['target']['persistent']
    assert first['embedding']['requests'] == 1 and first['embedding']['dimensions'] == 1024
    assert first['cost']['actual_charge'] is None and not first['cost']['free_credit_assumed']
    assert len(first['sources']) == 2 and all(s['status']=='approved' for s in first['sources'])
    assert first['target']['host']=='127.0.0.1' and first['target']['port']==55474
    assert not first['target']['automatic_data_deletion'] and first['blockers']


@pytest.mark.parametrize('args', [['--mode','publish'], ['--mode=publish'],
    ['--mode','dry-run','--authorization-file','PRIVATE-SENTINEL'], ['--dsn','PRIVATE-SENTINEL']])
def test_cli_rejects_unauthorized_publication_without_echoing_arguments(args, capsys):
    with pytest.raises(SystemExit) as error:
        main(args)
    assert error.value.code==2 and 'PRIVATE-SENTINEL' not in capsys.readouterr().err


@pytest.mark.parametrize('defect', ['expired','scope','release','fingerprint','snapshot','cost','tokens',
    'requests','code','target','unapproved','integer-approval','extra','boolean-version'])
def test_bad_approval_stops_before_connection_or_provider(fixture_root, tmp_path, monkeypatch, defect):
    path, value, _, _ = setup_approval(fixture_root, tmp_path, monkeypatch)
    if defect=='expired': value['expires_at']='2000-01-01T00:00:00Z'
    elif defect=='scope': value['scope']='M1-07-local-synthetic'
    elif defect in ('release','fingerprint','snapshot'):
        value[dict(release='release_id',fingerprint='embedding_fingerprint',snapshot='snapshot_sha256')[defect]]='0'*64
    elif defect in ('cost','tokens','requests'):
        value[dict(cost='max_cost_nanodollars',tokens='max_input_tokens',requests='max_requests')[defect]]=0
    elif defect=='code': value['code_sha256']={}
    elif defect=='target': value['target_receipt_sha256']='0'*64
    elif defect=='unapproved': value['provider_processing_approved']=False
    elif defect=='integer-approval': value['expense_approved']=1
    elif defect=='boolean-version': value['version']=True
    else: value['dsn']='PRIVATE-SENTINEL'
    private(path,value)
    with pytest.raises(Exception): real.publish(fixture_root,path)
    assert not (path.parent/'publication-attempt.json').exists()


def test_approval_and_receipt_reject_unsafe_file_permissions(tmp_path):
    path=private(tmp_path/'private'/'receipt.json',{'payload':receipt_value(),'sha256':own.digest(receipt_value())})
    path.chmod(0o644)
    with pytest.raises(IsolationError): persistent.read_receipt(path)


@pytest.mark.parametrize('defect', ['scope','image','extra','hash','creation','migration','boolean-version'])
def test_persistent_receipt_is_not_a_disposable_target_or_arbitrary_dsn(tmp_path, defect):
    value=deepcopy(receipt_value())
    if defect=='scope': value['scope']='M1-07-local-synthetic'
    elif defect=='image': value['image_id']='sha256:'+'0'*64
    elif defect=='extra': value['host']='remote.example'
    elif defect=='creation': value['volume_created']='invalid'
    elif defect=='migration': value['migration_sha256']={}
    elif defect=='boolean-version': value['version']=True
    path=private(tmp_path/'private'/'receipt.json',dict(payload=value,sha256='0'*64 if defect=='hash' else own.digest(value)))
    with pytest.raises(Exception): persistent.read_receipt(path)


def test_transport_rechecks_snapshot_and_exact_request_before_key_read(fixture_root, tmp_path, monkeypatch):
    prepared, dry=real.review(fixture_root)
    transport=real.ApprovedTransport(tmp_path,prepared,dry['embedding'],lambda:None)
    monkeypatch.setattr(own,'read_private',lambda *a:pytest.fail('Premature key read'))
    with pytest.raises(IndexingError): transport.post(b'PRIVATE-SENTINEL')
    assert transport.sent==0
    path=fixture_root/'content/cv.md';path.write_text(path.read_text()+'\n')
    with pytest.raises(IndexingError): transport.post(b'{}')
    assert transport.sent==0


def test_live_wiring_uses_same_indexer_and_rejects_replay(fixture_root,tmp_path,monkeypatch):
    path, _, _, _=setup_approval(fixture_root,tmp_path,monkeypatch)
    connection=Connection()
    @contextmanager
    def connect(receipt,directory,guard):
        guard();yield connection
    monkeypatch.setattr(persistent,'connect',connect)
    # Only the transport is fake; shared index_corpus and PostgresCorpusStore run.
    from knowledge.fake_embeddings import FakeTransport
    monkeypatch.setattr(real,'ApprovedTransport',lambda *a:FakeTransport())
    result=real.publish(fixture_root,path)
    assert result['release_status']=='ready' and not result['reused_ready']
    evidence=json.loads((path.parent/'publication-attempt.json').read_text())
    assert evidence['status']=='ready' and not evidence['automatic_retry']
    with pytest.raises(IndexingError): real.publish(fixture_root,path)


def test_guarded_transport_uses_exact_incremental_workload(fixture_root, tmp_path, monkeypatch):
    from knowledge.fake_embeddings import FakeEmbeddingProvider, FakeTransport

    connection = Connection()
    store = real.PostgresCorpusStore(connection)
    first = real.index_corpus(fixture_root, store, FakeEmbeddingProvider())
    cv = fixture_root / 'content/cv.md'
    cv.write_text(cv.read_text().replace('Café.', 'Synthetic revision. Café.'))
    _, incremental = real.review(fixture_root, store, baseline_release_id=first['release_id'])
    path, _, _, offline = setup_approval(fixture_root, tmp_path, monkeypatch)
    assert incremental['embedding']['recompute_vectors'] == 1
    assert incremental['embedding']['input_tokens'] < offline['embedding']['input_tokens']
    private(path.parent/'voyage.key', 'synthetic-token\n')
    fake = FakeTransport()
    sent = []

    @contextmanager
    def connect(*args):
        yield connection

    def post(self, body, **limits):
        sent.append(hashlib.sha256(body).hexdigest())
        return fake.post(body, **limits)

    monkeypatch.setattr(persistent, 'connect', connect)
    monkeypatch.setattr(real.StandardHttpsTransport, 'post', post)
    result = real.publish(fixture_root, path)
    assert result['workload']['baseline_release_id'] == first['release_id']
    assert result['requests'] == fake.request_count == 1
    assert sent == incremental['embedding']['request_sha256']
    assert sent != offline['embedding']['request_sha256']


def test_failed_connection_preserves_durable_intent_and_does_not_delete_resources(fixture_root,tmp_path,monkeypatch):
    path, _, _, _=setup_approval(fixture_root,tmp_path,monkeypatch)
    @contextmanager
    def fail(*a):
        raise RuntimeError('PRIVATE-SENTINEL')
        yield
    monkeypatch.setattr(persistent,'connect',fail)
    with pytest.raises(IndexingError) as error: real.publish(fixture_root,path)
    assert 'PRIVATE-SENTINEL' not in str(error.value)
    assert json.loads((path.parent/'publication-attempt.json').read_text())['status']=='stopped'
    assert not hasattr(persistent,'cleanup') and not hasattr(persistent,'recover')


@pytest.mark.parametrize('defect', [None,'identity','permissions','mixed-credential','inherited'])
def test_persistent_connection_is_fixed_scram_and_closes_without_resource_cleanup(tmp_path,monkeypatch,defect):
    receipt=persistent.PersistentReceipt.model_validate(receipt_value())
    directory=tmp_path/'private'
    private(directory/'indexer.pgpass',f'127.0.0.1:55474:digital_twin_corpus:digital_twin_corpus_indexer:{"a"*64}\n')
    if defect=='mixed-credential':
        private(directory/'indexer.pgpass','PRIVATE-SENTINEL:administrator')
    if defect=='inherited':monkeypatch.setenv('PGHOST','PRIVATE-SENTINEL')
    monkeypatch.setattr(persistent.platform, 'system', lambda: 'Darwin')
    monkeypatch.setattr(persistent,'attest',lambda r:None)
    calls=[]
    class Cursor:
        def __enter__(self):return self
        def __exit__(self,*a):return False
        def execute(self,sql):self.sql=sql;calls.append(sql)
        def fetchone(self):
            if self.sql==persistent.PERMISSIONS:return (defect!='permissions',)
            if self.sql==persistent.ADMISSION_SCHEMA:return (False,)
            return ('unexpected' if defect=='identity' else persistent.DATABASE,persistent.LOGIN,'170011','0.8.7',
                    'digital-twin-corpus-v1:'+receipt.owner_nonce+':'+own.digest(persistent.MIGRATIONS),True)
    class Probe:
        closed=False
        def cursor(self):return Cursor()
        def close(self):self.closed=True
    connection=Probe()
    options=[]
    def connect(**kw):options.append(kw);return connection
    monkeypatch.setattr(persistent.psycopg,'connect',connect)
    if defect:
        with pytest.raises(Exception):
            with persistent.connect(receipt,directory,lambda:None):pytest.fail('Unsafe identity admitted')
    else:
        with persistent.connect(receipt,directory,lambda:None) as observed:assert observed is connection
    if defect in ('mixed-credential','inherited'):assert not options
    else:
        assert connection.closed
        assert options[0]['host']==options[0]['hostaddr']=='127.0.0.1'
        assert options[0]['port']==55474 and options[0]['require_auth']=='scram-sha-256'
        assert options[0]['user']==persistent.LOGIN and 'password' not in options[0]
        assert options[0]['autocommit'] is True
        executable = re.sub(r"'(?:''|[^'])*'", "''", ' '.join(calls)).lower()
        assert not any(word in executable for word in ('drop database','delete from','truncate'))


def test_ambiguous_commit_remains_unresolved_and_is_not_retried(fixture_root,tmp_path,monkeypatch):
    path, approval, _, _=setup_approval(fixture_root,tmp_path,monkeypatch)
    @contextmanager
    def connect(*a):yield Connection()
    monkeypatch.setattr(persistent,'connect',connect)
    calls=[]
    def uncertain(*a, **kwargs):
        calls.append('index')
        raise real.CommitOutcomeUnknown(approval['release_id'])
    monkeypatch.setattr(real,'index_corpus',uncertain)
    with pytest.raises(real.CommitOutcomeUnknown):real.publish(fixture_root,path)
    evidence=json.loads((path.parent/'publication-attempt.json').read_text())
    assert evidence['status']=='commit-outcome-unknown' and evidence['reconciliation_required']
    assert evidence['release_id']==approval['release_id'] and calls==['index']
    with pytest.raises(IndexingError):real.publish(fixture_root,path)
    assert calls==['index']


def test_approved_transport_checks_payload_and_never_retries(fixture_root,tmp_path,monkeypatch):
    prepared,dry=real.review(fixture_root)
    directory=tmp_path/'private';private(directory/'voyage.key','synthetic-token\n')
    guards=[];sent=[]
    transport=real.ApprovedTransport(directory,prepared,dry['embedding'],lambda:guards.append(True))
    chunks={c['chunk_key']:c for c in prepared.artifact['chunks']}
    payload=dict(inputs=[[chunks[k]['content'] for k in g['ordered_chunk_keys']] for g in prepared.artifact['groups']],
                 model='voyage-context-4',input_type='document',output_dimension=1024,output_dtype='float',enable_auto_chunking=False)
    body=canonical_json(payload).encode()
    def post(self,raw,**limits):
        assert 'synthetic-token' not in repr(self)
        sent.append(raw)
        raise TimeoutError('PRIVATE-SENTINEL')
    monkeypatch.setattr(real.StandardHttpsTransport,'post',post)
    with pytest.raises(TimeoutError):transport.post(body,timeout=20,max_bytes=1024)
    with pytest.raises(IndexingError):transport.post(body,timeout=20,max_bytes=1024)
    assert sent==[body] and len(guards)==2 and transport.sent==1
