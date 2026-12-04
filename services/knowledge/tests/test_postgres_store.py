"""Psycopg adapter tests with deterministic fake connections; no SQL is executed."""
from contextlib import contextmanager
from copy import deepcopy
import json
from uuid import uuid4

import psycopg
import pytest

from knowledge import postgres_store as pg
from knowledge.corpus_preparation import prepare_corpus
from knowledge.fake_embeddings import FakeEmbeddingProvider
from knowledge.indexer import index_corpus
from knowledge.releases import IndexingError
from knowledge.database_target import IsolationError


class Connection:
    """Five-table fake; deliberately makes no claim about real SQL/RLS semantics."""
    autocommit = True
    closed = False
    class info:
        transaction_status = psycopg.pq.TransactionStatus.IDLE

    def __init__(self):
        self.sources, self.documents, self.chunks, self.releases, self.members = {}, {}, {}, {}, []
        self.calls, self.events = [], []
        self.fail_statement = None
        self.commit_loss = False
        self.fail_ready = False

    def close(self):
        self.closed = True

    @contextmanager
    def transaction(self):
        self.events.append('begin')
        names = ('sources', 'documents', 'chunks', 'releases', 'members')
        before = {name: deepcopy(getattr(self, name)) for name in names}
        try:
            yield
        except BaseException:
            for name, value in before.items():
                setattr(self, name, value)
            self.events.append('rollback')
            raise
        else:
            self.events.append('commit')
            if self.commit_loss:
                raise psycopg.OperationalError('PRIVATE-CREDENTIAL-SENTINEL')

    def cursor(self):
        return Cursor(self)


class Cursor:
    def __init__(self, connection):
        self.connection = connection
        self.description = None
        self.rows = []

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def fetchmany(self, count):
        return deepcopy(self.rows[:count])

    def fetchone(self):
        return deepcopy(self.rows[0]) if self.rows else None

    def fetchall(self):
        return deepcopy(self.rows)

    def execute(self, sql, parameters):
        c = self.connection
        c.calls.append((sql, parameters))
        p = tuple(x.obj if isinstance(x, pg.Jsonb) else x for x in parameters)
        if c.fail_statement and c.fail_statement in sql:
            raise psycopg.IntegrityError('PRIVATE-CREDENTIAL-SENTINEL')
        rows = []
        if sql == pg.SOURCE_READ:
            rows = list(c.sources.values())
        elif sql == pg.DOCUMENT_READ:
            rows = [{**d, 'kind': c.sources[d['source_id']]['kind']} for d in c.documents.values()
                    if (d['source_id'], d['revision_key']) == p]
        elif sql == pg.CHUNK_READ:
            rows = [d for d in c.chunks.values() if (d['document_id'], d['embedding_fingerprint']) == p]
        elif sql == pg.RELEASE_READ:
            rows = [c.releases[p[0]]] if p[0] in c.releases else []
        elif sql == pg.LATEST_READY_READ:
            rows = [r for r in reversed(c.releases.values()) if r['status'] == 'ready'][:1]
        elif sql == pg.MEMBER_READ:
            rows = [m for m in c.members if m['corpus_release_id'] == p[0]]
        elif sql.startswith('insert into public.sources'):
            c.sources[p[0]] = dict(zip(('id', 'kind', 'visibility', 'status', 'source_path'), p))
        elif sql.startswith('update public.sources set visibility='):
            c.sources[p[2]].update(visibility=p[0], status=p[1])
        elif sql.startswith('update public.sources set status='):
            c.sources[p[0]]['status'] = 'revoked'
        elif sql == pg.DOCUMENT_INSERT:
            uid = uuid4()
            c.documents[uid] = dict(id=uid, **dict(zip(('source_id', 'revision_key', 'content_hash',
                'raw_source_hash', 'parser_fingerprint', 'source_locale', 'source_path', 'metadata'), p)))
            rows = [dict(id=uid)]
        elif sql == pg.CHUNK_INSERT:
            uid = uuid4()
            c.chunks[uid] = dict(id=uid, document_id=p[0], embedding_fingerprint=p[6], vector=p[8], metadata=deepcopy(p[17]))
            rows = [dict(id=uid)]
        elif sql.startswith('insert into public.corpus_releases'):
            c.releases[p[0]] = dict(zip(('id', 'status', 'embedding_fingerprint', 'manifest'), deepcopy(p)))
        elif sql.startswith('insert into public.corpus_release_documents'):
            c.members.append(dict(zip(('corpus_release_id', 'document_id', 'source_id'), p)))
        elif sql == pg.TRANSITION:
            if c.fail_ready and p[3] == 'ready':
                raise psycopg.IntegrityError('PRIVATE-CREDENTIAL-SENTINEL')
            if c.releases[p[0]]['status'] != 'indexing':
                raise psycopg.IntegrityError('PRIVATE-CREDENTIAL-SENTINEL')
            c.releases[p[0]]['status'] = p[3]
            rows = [dict(transition_corpus_release=None)]
        elif sql.startswith('select c.id from public.document_chunks c'):
            members = {m['document_id'] for m in c.members if m['corpus_release_id'] == p[0]}
            rows = [dict(id=cid) for cid, chunk in c.chunks.items()
                    if chunk['document_id'] in members and chunk['embedding_fingerprint'] == p[1]][:3]
        else:
            raise AssertionError('Unexpected adapter statement')
        self.description = bool(sql.startswith('select') or 'returning' in sql)
        self.rows = deepcopy(rows)


@pytest.mark.parametrize('bad', [[], [0.0] * 1023, [0.0] * 1025, [True] * 1024,
    [float('nan')] * 1024, [float('inf')] * 1024, [1e100] * 1024, ['0'] * 1024])
def test_vector_rejects_invalid_values(bad):
    with pytest.raises(pg.PersistenceError):
        pg.vector_text(bad)


def test_float32_semantics_and_json_null():
    value = json.loads(pg.vector_text([0.1] * 1024))[0]
    assert value == 0.10000000149011612
    assert pg.Jsonb(None).obj is None  # JSON null wrapper differs from SQL NULL parameter.
    assert pg.vector_text([value] * 1024) == pg.vector_text([0.1] * 1024)


def test_fixed_queries_bind_injection_values_and_hide_credentials():
    connection = Connection()
    store = pg.PostgresCorpusStore(connection)
    sentinel = "x'; drop table sources; --\n\\! echo secret"
    assert store.find_document(sentinel, sentinel) is None
    assert connection.calls[-1] == (pg.DOCUMENT_READ, (sentinel, sentinel))
    assert sentinel not in pg.DOCUMENT_READ
    with pytest.raises(pg.PersistenceError):
        store.find_document('x', 'y', table=sentinel)
    connection.fail_statement = 'select'
    with pytest.raises(pg.PersistenceError) as error:
        store.find_release(sentinel)
    assert 'PRIVATE' not in str(error.value) + repr(store)
    assert not hasattr(store, 'execute')
    store.close()
    assert connection.closed


def test_full_shared_orchestration_and_idempotency(fixture_root):
    connection = Connection()
    store = pg.PostgresCorpusStore(connection)
    provider = FakeEmbeddingProvider()
    first = index_corpus(fixture_root, store, provider)
    before = deepcopy((connection.documents, connection.chunks, connection.releases, connection.members))
    second = index_corpus(fixture_root, store, provider)
    assert first['release_id'] == second['release_id'] and second['reused_ready']
    assert second['requests'] == 0
    assert before == (connection.documents, connection.chunks, connection.releases, connection.members)
    assert connection.releases[first['release_id']]['status'] == 'ready'
    assert connection.events.count('begin') == connection.events.count('commit')
    for sql, parameters in connection.calls:
        assert isinstance(parameters, tuple)
        if sql == pg.CHUNK_INSERT:
            assert '::extensions.vector' in sql and len(json.loads(parameters[8])) == 1024
            assert isinstance(parameters[-1], pg.Jsonb)
            assert parameters[-1].obj['chunk']['group_key'] == parameters[-1].obj['context_group']['group_key']


@pytest.mark.parametrize('failure', ['persist', 'ready', 'snapshot'])
def test_failure_preserves_previous_ready_and_revocation(fixture_root, failure):
    connection = Connection()
    store = pg.PostgresCorpusStore(connection)
    old = index_corpus(fixture_root, store, FakeEmbeddingProvider())
    before = deepcopy((connection.documents, connection.chunks, connection.members))
    path = fixture_root / 'content/cv.md'
    path.write_text(path.read_text().replace('Café.', 'Changed revision. Café.'))
    if failure == 'persist':
        connection.fail_statement = 'insert into public.documents'
    elif failure == 'ready':
        connection.fail_ready = True
    else:
        original = store.validate_complete
        def revoke(release):
            manifest = fixture_root / 'content/sources.yaml'
            manifest.write_text(manifest.read_text().replace('status: approved', 'status: revoked', 1))
            original(release)
        store.validate_complete = revoke
    with pytest.raises(IndexingError):
        index_corpus(fixture_root, store, FakeEmbeddingProvider())
    assert connection.releases[old['release_id']]['status'] == 'ready'
    assert before == (connection.documents, connection.chunks, connection.members)
    assert 'rollback' in connection.events
    assert any(r['status'] == 'failed' for r in connection.releases.values())
    if failure == 'snapshot':
        assert connection.sources['canonical-cv']['status'] == 'revoked'


def test_changed_revision_retains_ready_evidence(fixture_root):
    connection = Connection()
    store = pg.PostgresCorpusStore(connection)
    first = index_corpus(fixture_root, store, FakeEmbeddingProvider())
    ids = set(connection.chunks)
    path = fixture_root / 'content/cv.md'
    path.write_text(path.read_text().replace('Café.', 'Second revision. Café.'))
    second = index_corpus(fixture_root, store, FakeEmbeddingProvider())
    assert first['release_id'] != second['release_id']
    assert all(r['status'] == 'ready' for r in connection.releases.values())
    assert ids <= set(connection.chunks)


def test_commit_loss_never_marks_failed_or_retries(fixture_root):
    connection = Connection()
    store = pg.PostgresCorpusStore(connection)
    prepared = prepare_corpus(fixture_root)
    store.sync_sources([d.source.model_dump() for d in prepared.release.manifest.documents])
    store.begin_release(prepared.release)
    connection.commit_loss = True
    with pytest.raises(pg.CommitOutcomeUnknown) as error:
        with store.preparation():
            pass
    assert error.value.release_id == prepared.release.release_id
    count = len(connection.calls)
    with pytest.raises(pg.PersistenceError):
        store.mark_failed(prepared.release.release_id)
    assert len(connection.calls) == count and store.uncertain


def test_orchestration_preserves_uncertain_identity_without_followup(fixture_root):
    connection = Connection()
    store = pg.PostgresCorpusStore(connection)
    original = store.preparation
    @contextmanager
    def uncertain():
        with original():
            yield
            connection.commit_loss = True
    store.preparation = uncertain
    with pytest.raises(pg.CommitOutcomeUnknown) as error:
        index_corpus(fixture_root, store, FakeEmbeddingProvider())
    assert connection.releases[error.value.release_id]['status'] == 'ready'  # Fake committed, acknowledgement lost.
    assert connection.calls[-1][0] == pg.RELEASE_READ
    assert store.uncertain


@pytest.mark.parametrize('damage', ['revision', 'fingerprint', 'membership', 'group'])
def test_actual_readback_rejects_conflicting_evidence(fixture_root, damage):
    connection = Connection()
    store = pg.PostgresCorpusStore(connection)
    index_corpus(fixture_root, store, FakeEmbeddingProvider())
    release = prepare_corpus(fixture_root).release
    if damage == 'revision':
        next(iter(connection.documents.values()))['raw_source_hash'] = 'f' * 64
    elif damage == 'fingerprint':
        next(iter(connection.chunks.values()))['embedding_fingerprint'] = 'f' * 64
    elif damage == 'membership':
        connection.members.pop()
    else:
        next(iter(connection.chunks.values()))['metadata']['context_group']['ordered_chunk_keys'].append('unexpected')
    with pytest.raises(IndexingError):
        store.validate_complete(release)


def test_no_mutation_without_preparation(fixture_root):
    store = pg.PostgresCorpusStore(Connection())
    revision = prepare_corpus(fixture_root).artifact['documents'][0]
    with pytest.raises(pg.PersistenceError):
        store.persist_document(revision)


def test_prepared_synthetic_entry_exercises_same_adapter(fixture_root):
    from knowledge.publication_integration import exercise_synthetic_indexer
    result = exercise_synthetic_indexer(fixture_root, Connection())
    assert result['synthetic'] and not result['real_corpus_published']
    assert result['injected_failures'] == 3 and result['repeated']


def test_test_only_vector_lookup_qualifies_the_l2_operator():
    from knowledge.publication_integration import LOOKUP, VECTOR_SMOKE
    assert 'order by c.embedding OPERATOR(extensions.<->) %s::extensions.vector, c.id limit 3' in LOOKUP
    assert LOOKUP.count('%s') == 3
    assert 'current_user=' in VECTOR_SMOKE and 'session_user=' in VECTOR_SMOKE
    assert "current_schemas(false)=array['public']::name[]" in VECTOR_SMOKE
    assert 'extensions.<->(extensions.vector,extensions.vector)' in VECTOR_SMOKE
    assert 'extensions.l2_distance(extensions.vector,extensions.vector)' in VECTOR_SMOKE
    assert "'[0,0,0]'::extensions.vector OPERATOR(extensions.<->) '[3,4,0]'::extensions.vector)=5" in VECTOR_SMOKE
    assert VECTOR_SMOKE.startswith('begin;') and VECTOR_SMOKE.endswith('rollback;')
    assert 'search_path' not in LOOKUP + VECTOR_SMOKE
    assert 'grant ' not in VECTOR_SMOKE and 'insert ' not in VECTOR_SMOKE


def test_authorization_revocation_before_commit_rolls_back():
    connection = Connection()
    active = True
    def guard():
        if not active:
            raise IndexingError()
    store = pg.PostgresCorpusStore(connection, authorization_check=guard)
    with pytest.raises(IndexingError):
        with store._transaction():
            active = False
    assert connection.events == ['begin', 'rollback']


def test_current_runtime_refuses_before_credentials_or_connection(monkeypatch):
    from knowledge import database_connection as gate
    monkeypatch.setattr(gate.psycopg, 'connect', lambda **kw: pytest.fail('Connection forbidden'))
    monkeypatch.setattr(gate, 'read_private', lambda *a: pytest.fail('Credential read forbidden'))
    with pytest.raises(IsolationError):
        with gate.container_indexer_connection():
            pass


def test_sqlstate_survives_without_native_diagnostics():
    connection = Connection()
    store = pg.PostgresCorpusStore(connection)
    def reject(sql, parameters=()):
        raise psycopg.errors.CheckViolation('PRIVATE-CREDENTIAL-SENTINEL')
    store._rows = reject
    with pytest.raises(pg.PersistenceError) as error:
        store.find_release('0' * 64)
    assert error.value.sqlstate == '23514' and 'PRIVATE' not in str(error.value)


def test_connection_factory_fixed_arguments_and_uncertain_error_preservation(monkeypatch):
    from knowledge import database_connection as gate
    calls = []
    class CursorProbe:
        def __enter__(self):
            return self
        def __exit__(self, *args):
            pass
        def execute(self, *args):
            calls.append(args)
        def fetchone(self):
            return (True,)
    class ConnectionProbe:
        closed = False
        def cursor(self):
            return CursorProbe()
        def close(self):
            self.closed = True
    connection = ConnectionProbe()
    settings = {}
    monkeypatch.setattr(gate, 'container_authorization', lambda: dict(database='digital_twin_test_'+'a'*24, nonce='b'*64))
    def connect(**kwargs):
        settings.update(kwargs)
        return connection
    monkeypatch.setattr(gate.psycopg, 'connect', connect)
    with pytest.raises(pg.CommitOutcomeUnknown) as error:
        with gate.container_indexer_connection():
            raise pg.CommitOutcomeUnknown('c'*64)
    assert error.value.release_id == 'c'*64 and connection.closed
    assert settings['host'] == '127.0.0.1' and settings['port'] == 5432
    assert settings['user'] == 'digital_twin_test_indexer' and 'password' not in settings
    assert settings['passfile'] == gate.PASSFILE and settings['autocommit']
    assert calls[0] == (gate.IDENTITY, ('digital_twin_test_'+'a'*24, 'b'*64))
    assert calls[1] == ('set role digital_twin_indexer',)


def test_provider_failure_cannot_restore_revoked_source(fixture_root):
    connection = Connection()
    store = pg.PostgresCorpusStore(connection)
    first = index_corpus(fixture_root, store, FakeEmbeddingProvider())
    manifest = fixture_root / 'content/sources.yaml'
    manifest.write_text(manifest.read_text().replace('status: approved', 'status: revoked', 1))
    course = fixture_root / 'content/courses/synthetic-course.md'
    course.write_text(course.read_text() + '\nChanged synthetic notes.\n')
    provider = FakeEmbeddingProvider()
    def fail(*args):
        raise RuntimeError('PRIVATE-SENTINEL')
    provider.embed_document_groups = fail
    with pytest.raises(IndexingError):
        index_corpus(fixture_root, store, provider)
    assert connection.sources['canonical-cv']['status'] == 'revoked'
    assert connection.releases[first['release_id']]['status'] == 'ready'


def test_immutable_comparison_never_updates_existing_rows(fixture_root):
    connection = Connection()
    store = pg.PostgresCorpusStore(connection)
    index_corpus(fixture_root, store, FakeEmbeddingProvider())
    prepared = prepare_corpus(fixture_root)
    store.release = prepared.release
    revision = deepcopy(prepared.artifact['documents'][0])
    revision['raw_source_hash'] = 'f' * 64
    with pytest.raises(pg.PersistenceError):
        with store.preparation():
            store.persist_document(revision)
    assert not any(sql.startswith('update public.documents') or sql.startswith('update public.document_chunks')
                   for sql, _ in connection.calls)
