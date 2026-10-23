"""Fixed synthetic integration entry; default-denied until runtime artifact approval."""
from pathlib import Path
import sys
import tempfile

from .corpus_preparation import prepare_corpus
from .database_connection import container_indexer_connection, container_authorization, runtime_plan
from .fake_embeddings import FakeEmbeddingProvider
from .indexer import index_corpus
from .postgres_store import PostgresCorpusStore, vector_text
from .releases import IndexingError

FIXTURES = Path('/opt/digital-twin/fixtures')
LOOKUP = '''select c.id from public.document_chunks c
 join public.documents d on d.id=c.document_id join public.sources s on s.id=d.source_id
 join public.corpus_release_documents m on m.document_id=d.id
 join public.corpus_releases r on r.id=m.corpus_release_id
 where r.id=%s and r.status='ready' and r.embedding_fingerprint=%s
 and c.embedding_fingerprint=r.embedding_fingerprint and s.visibility='public' and s.status='approved'
 order by c.embedding OPERATOR(extensions.<->) %s::extensions.vector, c.id limit 3'''
VECTOR_SMOKE = '''begin;
set local role digital_twin_indexer;
select current_user='digital_twin_indexer' and session_user='digital_twin_test_indexer'
 and current_schemas(false)=array['public']::name[]
 and exists(select 1 from pg_catalog.pg_extension e
   join pg_catalog.pg_namespace n on n.oid=e.extnamespace
   where e.extname='vector' and e.extversion='0.8.7' and n.nspname='extensions')
 and exists(select 1 from pg_catalog.pg_operator o
   where o.oid='extensions.<->(extensions.vector,extensions.vector)'::regoperator
   and o.oprleft='extensions.vector'::regtype and o.oprright='extensions.vector'::regtype
   and o.oprresult='double precision'::regtype
   and o.oprcode='extensions.l2_distance(extensions.vector,extensions.vector)'::regprocedure)
 and ('[0,0,0]'::extensions.vector OPERATOR(extensions.<->) '[3,4,0]'::extensions.vector)=5;
rollback;'''
MANIFEST = '''sources:
  - id: canonical-cv
    source_type: cv
    path: content/cv.md
    visibility: public
    status: approved
  - id: course-synthetic
    source_type: course
    path: content/courses/synthetic-course.md
    visibility: public
    status: approved
'''


def exercise_synthetic_indexer(root, connection, *, authorization_check=None):
    """Called only with synthetic workspace and an already authorized connection."""
    store = PostgresCorpusStore(connection, authorization_check=authorization_check)
    # The SQL acceptance suite has already used the base fixture revision. Prove
    # actual first-run adapter writes rather than resolving its existing ready row.
    path = root / 'content/cv.md'
    path.write_text(path.read_text().replace('Café.', 'Stage C initial revision. Café.'))
    prepared = prepare_corpus(root)
    if {d.source.id for d in prepared.release.manifest.documents} != {'canonical-cv', 'course-synthetic'}:
        raise IndexingError()
    first = index_corpus(root, store, FakeEmbeddingProvider())
    if first['reused_ready']:
        raise IndexingError()
    ids = {c['id'] for d in prepared.release.manifest.documents
           for c in store.find_chunks(store.find_document(d.source.id, d.revision.document_revision)['id'],
                                      prepared.release.manifest.embedding_fingerprint)}
    repeated = index_corpus(root, store, FakeEmbeddingProvider())
    if not repeated['reused_ready'] or repeated['requests'] != 0 or repeated['release_id'] != first['release_id']:
        raise IndexingError()
    with connection.cursor() as cursor:
        cursor.execute(LOOKUP, (first['release_id'], prepared.release.manifest.embedding_fingerprint,
                               vector_text([1.0] * 1024)))
        results = cursor.fetchall()
    if not results or any(str(r['id']) not in ids for r in results):
        raise IndexingError()
    for rid, fingerprint in ((first['release_id'], '0' * 64), ('0' * 64, prepared.release.manifest.embedding_fingerprint)):
        with connection.cursor() as cursor:
            cursor.execute(LOOKUP, (rid, fingerprint, vector_text([1.0] * 1024)))
            if cursor.fetchall():
                raise IndexingError()
    path.write_text(path.read_text().replace('Café.', 'Stage C changed revision. Café.'))
    second = index_corpus(root, store, FakeEmbeddingProvider())
    store.validate_complete(prepared.release)
    if first['release_id'] == second['release_id']:
        raise IndexingError()
    for phase in ('persist_chunk', 'mark_ready', 'validate_complete'):
        path.write_text(path.read_text().replace('Café.', phase + '. Café.'))
        attempt = prepare_corpus(root).release
        original = getattr(store, phase)
        def failure(*args, **kwargs):
            if phase == 'validate_complete':
                original(*args, **kwargs)
                manifest = root / 'content/sources.yaml'
                manifest.write_text(manifest.read_text().replace('status: approved', 'status: revoked', 1))
                return
            if phase == 'persist_chunk':
                original(*args, **kwargs)  # Force a genuine write before the injected exception.
            raise IndexingError()
        setattr(store, phase, failure)
        try:
            try:
                index_corpus(root, store, FakeEmbeddingProvider())
            except IndexingError:
                pass
            else:
                raise IndexingError()
        finally:
            setattr(store, phase, original)
        if store.find_release(attempt.release_id)['status'] != 'failed':
            raise IndexingError()
        for document in attempt.manifest.documents:
            if document.source.id == 'canonical-cv' and store.find_document(document.source.id, document.revision.document_revision):
                raise IndexingError()  # New revision must have rolled back.
        if store.find_release(first['release_id'])['status'] != 'ready' or store.find_release(second['release_id'])['status'] != 'ready':
            raise IndexingError()
    return dict(synthetic=True, real_corpus_published=False, release_id=first['release_id'],
                changed_release_id=second['release_id'], repeated=True, injected_failures=3,
                citation_ids=sorted(ids))


def main():
    try:
        if len(sys.argv) != 1:
            raise IndexingError()
        runtime_plan()  # Refuse before reading inputs or credentials while artifacts are unapproved.
        with tempfile.TemporaryDirectory(prefix='digital-twin-stage-c-') as temporary:
            root = Path(temporary)
            (root / 'content/courses').mkdir(parents=True)
            (root / 'content/cv.md').write_bytes((FIXTURES / 'cv/valid.md').read_bytes())
            (root / 'content/courses/synthetic-course.md').write_bytes((FIXTURES / 'courses/valid.md').read_bytes())
            (root / 'content/sources.yaml').write_text(MANIFEST)
            with container_indexer_connection() as connection:
                exercise_synthetic_indexer(root, connection, authorization_check=container_authorization)
        print('publication integration: synthetic indexer passed; no real corpus publication')
        return 0
    except Exception:
        print('publication integration: blocked or failed; reconciliation may be required')
        return 2


if __name__ == '__main__':
    raise SystemExit(main())
