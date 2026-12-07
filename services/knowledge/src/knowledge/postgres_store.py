"""Fixed PostgreSQL persistence operations on an explicitly supplied connection.

Never opens a connection, loads credentials or discovers a target. Construction of
an authorized connection belongs to a separately approved execution boundary.
"""
from contextlib import contextmanager
from functools import wraps
import json
import math
import struct
from uuid import UUID

import psycopg
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb

from .corpus_store import MemoryCorpusStore
from .models import SourceEntry
from .publication_contract import transition_arguments
from .releases import IndexingError, ReleaseManifest
from .storage_contract import StoredChunk, StoredDocument


class PersistenceError(IndexingError):
    def __init__(self, sqlstate=None):
        super().__init__()
        self.sqlstate = sqlstate if isinstance(sqlstate, str) and len(sqlstate) == 5 and sqlstate.isalnum() else None


class CommitOutcomeUnknown(PersistenceError):
    """Reconcile by release identity using separately authorized fresh access."""
    def __init__(self, release_id=None):
        super().__init__()
        self.release_id = release_id
        self.attempt_id = None


def safe(operation):
    @wraps(operation)
    def wrapped(self, *args, **kwargs):
        if self.uncertain or self.closed:
            raise PersistenceError()
        try:
            return operation(self, *args, **kwargs)
        except (CommitOutcomeUnknown, PersistenceError):
            raise
        except psycopg.Error as error:
            raise PersistenceError(error.sqlstate) from None
        except (ValueError, KeyError, TypeError, OverflowError):
            raise PersistenceError() from None
    return wrapped


def vector_text(vector):
    """Bound textual pgvector input, rounded/validated as finite IEEE float32."""
    if not isinstance(vector, list) or len(vector) != 1024:
        raise PersistenceError()
    result = []
    try:
        for value in vector:
            if type(value) not in (int, float) or not math.isfinite(value):
                raise PersistenceError()
            rounded = struct.unpack('!f', struct.pack('!f', value))[0]
            if not math.isfinite(rounded):
                raise PersistenceError()
            result.append(rounded)
    except (OverflowError, struct.error):
        raise PersistenceError() from None
    return json.dumps(result, allow_nan=False, separators=(',', ':'))


SOURCE_READ = 'select id, kind, visibility, status, source_path from public.sources order by id'
DOCUMENT_READ = '''select d.id, d.source_id, d.revision_key, d.content_hash, d.raw_source_hash,
 d.parser_fingerprint, d.source_locale, d.source_path, s.kind
 from public.documents d join public.sources s on s.id=d.source_id
 where d.source_id=%s and d.revision_key=%s'''
CHUNK_READ = '''select id, document_id, embedding_fingerprint, metadata, embedding::text as vector
 from public.document_chunks where document_id=%s and embedding_fingerprint=%s order by chunk_key'''
RELEASE_READ = 'select id, status, embedding_fingerprint, manifest from public.corpus_releases where id=%s'
LATEST_READY_READ = """select id, status, embedding_fingerprint, manifest from public.corpus_releases
 where status='ready' order by created_at desc, id desc limit 1"""
MEMBER_READ = 'select corpus_release_id, document_id, source_id from public.corpus_release_documents where corpus_release_id=%s'
DOCUMENT_INSERT = '''insert into public.documents
 (source_id,revision_key,content_hash,raw_source_hash,parser_fingerprint,source_locale,source_path,schema_version,metadata)
 values (%s,%s,%s,%s,%s,%s,%s,1,%s) returning id'''
CHUNK_INSERT = '''insert into public.document_chunks
 (document_id,source_locale,chunk_key,content_hash,context_group_hash,embedding_input_hash,
 embedding_fingerprint,content,embedding,token_count,section_id,section_title,section_position,
 group_key,group_position,evidence_kind,source_url,metadata)
 values (%s,%s,%s,%s,%s,%s,%s,%s,%s::extensions.vector,%s,%s,%s,%s,%s,%s,%s,%s,%s) returning id'''
TRANSITION = 'select public.transition_corpus_release(%s,%s,%s,%s)'
ADMISSION_LOCK = (1941754253, 20261204)


class PostgresCorpusStore:
    """One persistent restricted connection; no SQL/configuration CLI surface.

    Caller supplies an idle autocommit connection after operational authorization.
    Context exit closes it. Source sync/attempt markers commit independently;
    preparation atomically commits evidence, membership and readiness together.
    """
    def __init__(self, connection, *, authorization_check=None):
        if connection.closed or not connection.autocommit or connection.info.transaction_status != psycopg.pq.TransactionStatus.IDLE:
            raise PersistenceError()
        self.connection = connection
        self.connection.row_factory = dict_row
        self.closed = False
        self.uncertain = False
        self.active = False
        self.release = None
        self.authorization_check = authorization_check or (lambda: None)

    def __repr__(self):
        return 'PostgresCorpusStore(connection=redacted)'

    def __enter__(self):
        return self

    def __exit__(self, *args):
        self.close()

    def close(self):
        self.closed = True
        self.connection.close()

    def supports_project_evidence(self):
        rows = self._rows("""
            select count(*) = 3 as supported
            from pg_catalog.pg_constraint
            where (
              (conrelid = 'public.sources'::regclass and conname = 'sources_kind_check')
              or (conrelid = 'public.documents'::regclass and conname = 'documents_source_path_check')
              or (conrelid = 'public.document_chunks'::regclass and conname = 'document_chunks_evidence_kind_check')
            ) and position('project' in pg_catalog.pg_get_constraintdef(oid)) > 0
            """)
        return len(rows) == 1 and rows[0]['supported']

    def _rows(self, statement, parameters=()):
        self.authorization_check()
        with self.connection.cursor() as cursor:
            cursor.execute(statement, parameters)
            rows = cursor.fetchmany(10001)
            if len(rows) > 10000:
                raise PersistenceError()
            return rows

    def _write(self, statement, parameters):
        self.authorization_check()
        with self.connection.cursor() as cursor:
            cursor.execute(statement, parameters)
            return cursor.fetchone() if cursor.description else None

    @contextmanager
    def _transaction(self):
        committing = False
        try:
            with self.connection.transaction():
                yield
                self.authorization_check()
                committing = True
        except (psycopg.OperationalError, psycopg.InterfaceError):
            if committing:
                self.uncertain = True
                raise CommitOutcomeUnknown(self.release.release_id if self.release else None) from None
            raise PersistenceError() from None
        except psycopg.Error as error:
            raise PersistenceError(error.sqlstate) from None

    def _require_preparation(self):
        if not self.active or not self.release or self.uncertain or self.closed:
            raise PersistenceError()

    @safe
    def sync_sources(self, entries):
        entries = [SourceEntry.model_validate(e).model_dump(exclude_unset=True) for e in entries]
        if len({e['id'] for e in entries}) != len(entries) or len({e['path'] for e in entries}) != len(entries):
            raise PersistenceError()
        # A second session is required while evidence preparation is active. This
        # implementation never pretends a savepoint is an independent commit.
        if self.active:
            raise PersistenceError()
        with self._transaction():
            existing = {s['id']: s for s in self._rows(SOURCE_READ)}
            selected = {s['id'] for s in entries}
            for source in entries:
                old = existing.get(source['id'])
                if old and (old['kind'], old['source_path']) != (source['source_type'], source['path']):
                    raise PersistenceError()
                if old:
                    self._write('update public.sources set visibility=%s,status=%s where id=%s',
                                (source['visibility'], source['status'], source['id']))
                else:
                    self._write('insert into public.sources (id,kind,visibility,status,source_path) values (%s,%s,%s,%s,%s)',
                                (source['id'], source['source_type'], source['visibility'], source['status'], source['path']))
            for sid in set(existing) - selected:
                self._write("update public.sources set status='revoked' where id=%s", (sid,))

    @safe
    def find_document(self, source_id, revision):
        rows = self._rows(DOCUMENT_READ, (source_id, revision))
        if not rows:
            return None
        if len(rows) != 1:
            raise PersistenceError()
        row = rows[0]
        return StoredDocument(id=str(row['id']), revision=dict(source_id=row['source_id'], source_type=row['kind'],
            source_path=row['source_path'], source_locale=row['source_locale'], document_revision=row['revision_key'],
            document_content_hash=row['content_hash'], raw_source_hash=row['raw_source_hash'],
            parser_fingerprint=row['parser_fingerprint'])).model_dump(exclude_unset=True)

    @safe
    def find_chunks(self, document_id, fingerprint):
        rows = self._rows(CHUNK_READ, (UUID(document_id), fingerprint))
        return [StoredChunk(id=str(r['id']), document_id=str(r['document_id']),
            embedding_fingerprint=r['embedding_fingerprint'], chunk=r['metadata']['chunk'],
            context_group=r['metadata']['context_group'], vector=json.loads(r['vector'])).model_dump(exclude_unset=True)
            for r in rows]

    @safe
    def find_release(self, release_id):
        rows = self._rows(RELEASE_READ, (release_id,))
        if len(rows) > 1:
            raise PersistenceError()
        return rows[0] if rows else None

    @safe
    def find_latest_ready_release(self):
        return next(iter(self._rows(LATEST_READY_READ)), None)

    @safe
    def find_members(self, release_id):
        return [{**m, 'document_id': str(m['document_id'])} for m in self._rows(MEMBER_READ, (release_id,))]

    @contextmanager
    def admission_lock(self):
        if not self._rows('select pg_catalog.pg_try_advisory_lock(%s,%s) as locked', ADMISSION_LOCK)[0]['locked']:
            raise PersistenceError()
        try:
            yield
        finally:
            # Use the connection directly so expired authority cannot prevent
            # releasing the lock. A lost session releases it server-side.
            if not self.uncertain and not self.connection.closed:
                try:
                    self.connection.execute('select pg_catalog.pg_advisory_unlock(%s,%s)', ADMISSION_LOCK)
                except psycopg.Error:
                    self.close()

    def source_authority(self):
        return {s['id']: s for s in self._rows(SOURCE_READ)}

    def revision_authority(self):
        authorities = {}
        for row in self._rows('''select source_id, withdrawal_id, raw_source_hash
            from public.source_revision_authority order by sequence_number'''):
            source_id = row['source_id']
            withdrawal_id = row['withdrawal_id']
            raw_hash = row['raw_source_hash']
            if raw_hash is None:
                authorities[source_id] = dict(withdrawal_id=withdrawal_id, approved_hashes=[])
            elif source_id in authorities and authorities[source_id]['withdrawal_id'] == withdrawal_id:
                authorities[source_id]['approved_hashes'].append(raw_hash)
        return authorities

    def has_retained_source_hash(self, source_id, raw_hash):
        return bool(self._rows('''select 1 from public.documents
            where source_id=%s and raw_source_hash=%s limit 1''', (source_id, raw_hash)))

    def withdraw_revisions(self, source_id, withdrawal_id, *, check_current):
        with self._transaction():
            self._write('''insert into public.source_revision_authority (source_id,withdrawal_id)
                values (%s,%s)''', (source_id, withdrawal_id))
            check_current()

    def approve_source_revisions(self, approvals):
        self._require_preparation()
        for source_id, withdrawal_id, raw_hash in approvals:
            self._write('''insert into public.source_revision_authority (source_id,withdrawal_id,raw_source_hash)
                values (%s,%s,%s)''', (source_id, withdrawal_id, raw_hash))

    def find_attempt(self, attempt_id):
        rows = self._rows('''select id, release_id, authorization_sha256, status, read_back
            from public.corpus_admission_attempts where id=%s''', (attempt_id,))
        return rows[0] if rows else None

    def last_admitted_attempt(self):
        rows = self._rows('''select id, release_id from public.corpus_admission_attempts
            where status='ready' order by attempt_number desc limit 1''')
        return rows[0] if rows else None

    def begin_attempt(self, attempt_id, release_id, authorization_hash):
        with self._transaction():
            self._write('''insert into public.corpus_admission_attempts (id,release_id,authorization_sha256,status)
                values (%s,%s,%s,'pending')''', (attempt_id, release_id, authorization_hash))

    def finish_attempt(self, attempt_id, status):
        if not self._write('''update public.corpus_admission_attempts set status=%s
            where id=%s and status='pending' returning id''', (status, attempt_id)):
            raise PersistenceError()

    def close_unadmitted_attempt(self, attempt_id):
        with self._transaction():
            self.finish_attempt(attempt_id, 'not-admitted')

    def confirm_admission_readback(self, attempt_id):
        with self._transaction():
            if not self._write('''update public.corpus_admission_attempts set read_back=true
                where id=%s and status='ready' and not read_back returning id''', (attempt_id,)):
                raise PersistenceError()

    def revoke_sources(self, source_ids, *, check_current):
        if source_ids:
            with self._transaction():
                for source_id in source_ids:
                    if not self._write("""update public.sources set status='revoked'
                        where id=%s and visibility='public' and status='approved' returning id""", (source_id,)):
                        raise PersistenceError()
                check_current()

    @contextmanager
    def atomic_admission(self, release, *, create):
        if self.active or self.release is not None:
            raise PersistenceError()
        self.release = release
        try:
            with self.preparation():
                if create:
                    self._insert_release(release)
                yield
        finally:
            self.release = None

    def admit_sources(self, entries):
        self._require_preparation()
        existing = self.source_authority()
        for source in entries:
            old = existing.get(source.id)
            if old is None:
                self._write('''insert into public.sources (id,kind,visibility,status,source_path)
                    values (%s,%s,'public','approved',%s)''', (source.id, source.source_type, source.path))
            elif (old['kind'], old['source_path']) != (source.source_type, source.path):
                raise PersistenceError()
            elif (old['visibility'], old['status']) != ('public', 'approved'):
                self._write("""update public.sources set visibility='public',status='approved' where id=%s""", (source.id,))

    def _insert_release(self, release):
        self._write('insert into public.corpus_releases (id,status,embedding_fingerprint,manifest) values (%s,%s,%s,%s)',
                    (release.release_id, 'indexing', release.manifest.embedding_fingerprint,
                     Jsonb(release.manifest.model_dump(exclude_unset=True))))

    @safe
    def begin_release(self, release):
        if self.active:
            raise PersistenceError()
        self.release = ReleaseManifest.model_validate(release.model_dump(exclude_unset=True))
        with self._transaction():
            if self.find_release(release.release_id):
                raise PersistenceError()
            self._insert_release(release)

    @contextmanager
    def preparation(self):
        if self.active or self.closed or self.uncertain or not self.release:
            raise PersistenceError()
        self.active = True
        try:
            with self._transaction():
                yield
        finally:
            self.active = False

    @safe
    def persist_document(self, revision):
        self._require_preparation()
        existing = self.find_document(revision['source_id'], revision['document_revision'])
        if existing:
            if existing['revision'] != revision:
                raise PersistenceError()
            return existing['id']
        descriptor = StoredDocument(id='00000000-0000-4000-8000-000000000001', revision=revision).revision
        row = self._write(DOCUMENT_INSERT, (descriptor.source_id, descriptor.document_revision,
            descriptor.document_content_hash, descriptor.raw_source_hash, descriptor.parser_fingerprint,
            descriptor.source_locale, descriptor.source_path, Jsonb({'revision': revision})))
        read = self.find_document(descriptor.source_id, descriptor.document_revision)
        if not read or read['id'] != str(row['id']) or read['revision'] != revision:
            raise PersistenceError()
        return read['id']

    @safe
    def persist_chunk(self, document_id, fingerprint, chunk, group, vector):
        self._require_preparation()
        value = vector_text(vector)
        row = StoredChunk(id='00000000-0000-4000-8000-000000000001', document_id=document_id,
            embedding_fingerprint=fingerprint, chunk=chunk, context_group=group, vector=vector).model_dump(exclude_unset=True)
        existing = next((c for c in self.find_chunks(document_id, fingerprint) if c['chunk']['chunk_key'] == chunk['chunk_key']), None)
        if existing:
            if any(existing[k] != row[k] for k in ('document_id', 'embedding_fingerprint', 'chunk', 'context_group')):
                raise PersistenceError()
            return existing['id']  # Never overwrite prior vectors with a fresh response.
        result = self._write(CHUNK_INSERT, (UUID(document_id), chunk['source_locale'], chunk['chunk_key'],
            chunk['content_hash'], chunk['context_group_hash'], chunk['embedding_input_hash'], fingerprint,
            chunk['content'], value, chunk['token_count'], chunk['section_id'], chunk['section_title'],
            chunk['section_position'], chunk['group_key'], chunk['group_position'], chunk['evidence_kind'],
            chunk['attribution'].get('source_url'), Jsonb({'chunk': chunk, 'context_group': group})))
        read = next((c for c in self.find_chunks(document_id, fingerprint) if c['id'] == str(result['id'])), None)
        if not read or any(read[k] != row[k] for k in ('document_id', 'embedding_fingerprint', 'chunk', 'context_group')):
            raise PersistenceError()
        # Text output need only round back to the same float32 values.
        if vector_text(read['vector']) != value:
            raise PersistenceError()
        return read['id']

    @safe
    def add_member(self, release_id, document_id, source_id):
        self._require_preparation()
        if release_id != self.release.release_id:
            raise PersistenceError()
        self._write('insert into public.corpus_release_documents (corpus_release_id,document_id,source_id) values (%s,%s,%s)',
                    (release_id, UUID(document_id), source_id))

    def _snapshot(self, release):
        """Read actual rows; reuse Stage A's exact evidence validation unchanged."""
        snapshot = MemoryCorpusStore()
        snapshot.sources = {s['id']: dict(id=s['id'], source_type=s['kind'], path=s['source_path'],
            visibility=s['visibility'], status=s['status']) for s in self._rows(SOURCE_READ)}
        stored = self.find_release(release.release_id)
        if not stored:
            raise PersistenceError()
        snapshot.corpus_releases = {release.release_id: stored}
        snapshot.corpus_release_documents = self.find_members(release.release_id)
        for expected in release.manifest.documents:
            document = self.find_document(expected.source.id, expected.revision.document_revision)
            if not document:
                raise PersistenceError()
            snapshot.documents[document['id']] = document
            for chunk in self.find_chunks(document['id'], release.manifest.embedding_fingerprint):
                snapshot.document_chunks[chunk['id']] = chunk
        snapshot.validate_complete(release)
        return snapshot

    @safe
    def validate_complete(self, release):
        self._snapshot(release)

    @safe
    def verify_ready(self, release):
        from .publication_integration import LOOKUP

        snapshot = self._snapshot(release)
        if snapshot.corpus_releases[release.release_id]['status'] != 'ready':
            raise PersistenceError()
        chunks = snapshot.document_chunks
        sample = next(iter(chunks.values()))
        rows = self._rows(LOOKUP, (release.release_id, release.manifest.embedding_fingerprint,
                                   vector_text(sample['vector'])))
        if not rows or any(str(row['id']) not in chunks for row in rows):
            raise PersistenceError()

    @safe
    def mark_ready(self, release):
        self._require_preparation()
        if release != self.release:
            raise PersistenceError()
        snapshot = self._snapshot(release)
        arguments = transition_arguments(release, [c['chunk'] for c in snapshot.document_chunks.values()])
        self._write(TRANSITION, (arguments.release_id, arguments.manifest_identity, Jsonb(arguments.chunk_identities), 'ready'))
        if self.find_release(release.release_id)['status'] != 'ready':
            raise PersistenceError()

    @safe
    def mark_failed(self, release_id):
        if self.active or not self.release or release_id != self.release.release_id:
            raise PersistenceError()
        arguments = transition_arguments(self.release, target='failed')
        with self._transaction():
            self._write(TRANSITION, (release_id, arguments.manifest_identity, Jsonb([]), 'failed'))
            if self.find_release(release_id)['status'] != 'failed':
                raise PersistenceError()
