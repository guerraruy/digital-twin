"""M1-08 real SQL acceptance suite; no connection or execution on import.

verify() requires an authorized isolated harness with all four migrations already
applied and an empty database. Never run against the retained real corpus.
Offline tests check construction only, never simulate retrieval/RLS results.
"""
from functools import cache
import copy
import importlib.util
from pathlib import Path

from knowledge.database_target import IsolationError
from knowledge.publication_contract import transition_arguments
from knowledge.publication_harness import MIGRATIONS as PREVIOUS_MIGRATIONS

MIGRATION = '20261023000100_secure_retrieval.sql'
MIGRATIONS = (*PREVIOUS_MIGRATIONS, MIGRATION)
FUNCTION = 'public.retrieve_chunks(extensions.vector,text,text,integer,jsonb)'


@cache
def publication():
    spec = importlib.util.spec_from_file_location('retrieval_publication_cases',
        Path(__file__).with_name('publication_cases.py'))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


@cache
def fixture():
    return publication().fixture()


def rpc(**overrides):
    rows, releases = fixture()
    literal = publication().previous_cases().literal
    args = dict(query_embedding=literal(rows['document_chunks'][0]['embedding']) + '::extensions.vector',
        corpus_release_id=literal(releases[0][0].release_id),
        embedding_fingerprint=literal(releases[0][0].manifest.embedding_fingerprint),
        match_count='20', filters="'{}'::jsonb")
    if not overrides.keys() <= args.keys():
        raise ValueError('Unknown synthetic RPC argument')
    args.update(overrides)
    return 'public.retrieve_chunks(' + ','.join(k + ' => ' + v for k, v in args.items()) + ')'


def expected_rows(release_index=0):
    """Expected identities from fixture membership, not a mock SQL retriever."""
    rows, releases = fixture()
    selected_ids = {d['id'] for d in releases[release_index][2]}
    return sorted((c for c in rows['document_chunks'] if c['document_id'] in selected_ids),
        key=lambda c: (c['metadata']['chunk']['source_id'], c['chunk_key'], c['id']))


def identity_query(call):
    # WITH ORDINALITY observes the function's actual emission order.
    return "select string_agg(chunk_version_id::text, ',' order by ordinality) from " + call + ' with ordinality;'


def acceptance_cases():
    pub = publication()
    previous = pub.previous_cases()
    literal = previous.literal
    rows, releases = fixture()
    first, second = (r[0] for r in releases)
    expected = expected_rows()
    ids = ','.join(c['id'] for c in expected[:20])
    cases = [pub.Case('approved-ready-exact-order', 'runtime',
        'set role digital_twin_runtime;' + identity_query(rpc()), expected_output=ids),
        pub.Case('repeat-order-under-hostile-search-path', 'runtime',
            'set role digital_twin_runtime; set search_path=retrieval_shadow,pg_temp,public;' + identity_query(rpc()), expected_output=ids),
        pub.Case('second-ready-release-isolated', 'runtime',
            'set role digital_twin_runtime;' + identity_query(rpc(corpus_release_id=literal(second.release_id))),
            expected_output=','.join(c['id'] for c in expected_rows(1)[:20])),
        pub.Case('bounded-one', 'runtime', 'set role digital_twin_runtime;' + identity_query(rpc(match_count='1')),
            expected_output=expected[0]['id']),
        pub.Case('missing-source-filter', 'runtime', 'set role digital_twin_runtime; select count(*) from '
            + rpc(filters=literal({'source_id': 'absent-synthetic'}) + '::jsonb') + ';', expected_output='0')]
    cases.append(pub.Case('l2-distance-one', 'runtime',
        'set role digital_twin_runtime; select count(*)>0 and bool_and(distance=1) from '
        + rpc(query_embedding=literal([2.0] + [0.0] * 1023) + '::extensions.vector') + ';', expected_output='t'))
    cases.append(pub.Case('default-empty-filters', 'runtime',
        'set role digital_twin_runtime;' + identity_query(rpc().replace(",filters => '{}'::jsonb", '')), expected_output=ids))
    cases.append(pub.Case('zero-vector-valid-for-l2', 'runtime',
        'set role digital_twin_runtime; select count(*)>0 and bool_and(distance=1) from '
        + rpc(query_embedding=literal([0.0] * 1024) + '::extensions.vector') + ';', expected_output='t'))
    # Same member document/key in a different vector space must never leak.
    incompatible = copy.deepcopy(expected[0])
    incompatible.update(id='00000000-0000-4000-8000-00000000ffff', embedding_fingerprint='0' * 64)
    cases.append(pub.Case('exclude-wrong-space-stored-row', 'runtime',
        'set role digital_twin_runtime;' + identity_query(rpc()), expected_output=ids,
        before_admin=previous.insert('document_chunks', incompatible),
        after_admin="delete from public.document_chunks where id='00000000-0000-4000-8000-00000000ffff';"))
    # Unequal distances rank ahead of the stable tie-break keys.
    moved = expected[0]
    cases.append(pub.Case('distance-precedes-tie-break', 'runtime',
        'set role digital_twin_runtime;' + identity_query(rpc()),
        expected_output=','.join(c['id'] for c in (expected[1:] + [moved])[:20]),
        before_admin='update public.document_chunks set embedding='
            + literal([0.0, 1.0] + [0.0] * 1022) + "::extensions.vector where id='" + moved['id'] + "';",
        after_admin='update public.document_chunks set embedding='
            + literal(moved['embedding']) + "::extensions.vector where id='" + moved['id'] + "';"))
    # Exact equality, including IDs, revision, fingerprint, category, anchors,
    # provenance, attribution, context groups and normalized references.
    checks = []
    for c in expected[:20]:
        d = next(d for d in rows['documents'] if d['id'] == c['document_id'])
        s = next(s for s in rows['sources'] if s['id'] == d['source_id'])
        checks.append('(r.chunk_version_id=' + literal(c['id']) + '::uuid and '
            + ' and '.join('r.' + k + ' is not distinct from ' + literal(v) for k, v in dict(
                document_id=d['id'], source_id=s['id'], release_id=first.release_id,
                fingerprint=first.manifest.embedding_fingerprint, document_revision=d['revision_key'],
                chunk_key=c['chunk_key'], content=c['content'], source_locale=c['source_locale'],
                source_path=d['source_path'], source_type=s['kind'], section_id=c['section_id'],
                evidence_kind=c['evidence_kind']).items())
            + ' and r.metadata=' + literal(c['metadata']) + '::jsonb and r.distance=0)')
    cases.append(pub.Case('exact-citation-provenance-and-distance', 'runtime',
        'set role digital_twin_runtime; select count(*)=' + str(len(expected[:20]))
        + ' and bool_and(' + ' or '.join(checks) + ') from ' + rpc() + ' r;', expected_output='t'))
    for key, value in [('source_id', 'course-synthetic'), ('evidence_kind', expected[0]['evidence_kind'])]:
        matches = [c for c in expected if (c['metadata']['chunk']['source_id'] if key == 'source_id'
                   else c['evidence_kind']) == value]
        cases.append(pub.Case('filter-' + key, 'runtime', 'set role digital_twin_runtime;'
            + identity_query(rpc(filters=literal({key: value}) + '::jsonb')),
            expected_output=','.join(c['id'] for c in matches[:20])))
    for status in ('indexing', 'failed'):
        cases.append(pub.Case('reject-' + status, 'runtime', 'set role digital_twin_runtime; select * from ' + rpc() + ';',
            '55000', before_admin=f"update public.corpus_releases set status='{status}' where id='{first.release_id}';",
            after_admin=f"update public.corpus_releases set status='ready' where id='{first.release_id}';"))
    for index, (column, value) in enumerate([('status', 'revoked'), ('status', 'draft'), ('visibility', 'private')]):
        for ri, release in enumerate((first, second)):
            cases.append(pub.Case(f'current-approval-{index}-retained-{ri}', 'runtime',
                'set role digital_twin_runtime; select count(*) from '
                + rpc(corpus_release_id=literal(release.release_id), filters=literal({'source_id': 'canonical-cv'}) + '::jsonb') + ';',
                expected_output='0', before_admin=f"update public.sources set {column}='{value}' where id='canonical-cv';",
                after_admin=f"update public.sources set {column}='{'public' if column == 'visibility' else 'approved'}' where id='canonical-cv';"))
    # Valid source row with no corresponding current approved document path.
    cases.append(pub.Case('current-path-mismatch', 'runtime',
        'set role digital_twin_runtime; select count(*) from ' + rpc(filters=literal({'source_id': 'course-synthetic'}) + '::jsonb') + ';',
        expected_output='0', before_admin="update public.sources set source_path='content/courses/changed-synthetic.md' where id='course-synthetic';",
        after_admin="update public.sources set source_path='content/courses/synthetic-course.md' where id='course-synthetic';"))
    for key in ('corpus_release_id', 'embedding_fingerprint'):
        for value, state in [(literal('0' * 64), '55000'), (literal('bad'), '22023'), ('null', '22023')]:
            cases.append(pub.Case(key + '-' + value, 'runtime',
                'set role digital_twin_runtime; select * from ' + rpc(**{key: value}) + ';', state))
    for value in ('null', '0', '-1', '21', '2147483647'):
        cases.append(pub.Case('invalid-limit-' + value, 'runtime',
            'set role digital_twin_runtime; select * from ' + rpc(match_count=value) + ';', '22023'))
    for value in ('null', "'[1,0]'::extensions.vector", "'[]'::extensions.vector", "'[NaN]'::extensions.vector", "'[Infinity]'::extensions.vector"):
        cases.append(pub.Case('invalid-vector-' + value, 'runtime',
            'set role digital_twin_runtime; select * from ' + rpc(query_embedding=value) + ';',
            '22023' if value == 'null' or value.startswith("'[1,0]") else '22000'))
    for dimensions in (1023, 1025):
        cases.append(pub.Case('invalid-dimensions-' + str(dimensions), 'runtime',
            'set role digital_twin_runtime; select * from '
            + rpc(query_embedding=literal([1.0] + [0.0] * (dimensions - 1)) + '::extensions.vector') + ';', '22023'))
    for value in ('null', '[]', '1', '"scalar"', '{"source_id":null}', '{"source_id":1}',
                  '{"source_id":"bad/path"}', '{"evidence_kind":"private"}', '{"evidence_kind":[]}',
                  '{"locale":"en-US"}', '{"status":"revoked"}', '{"corpus_release_id":"override"}'):
        cases.append(pub.Case('invalid-filter-' + value, 'runtime',
            'set role digital_twin_runtime; select * from ' + rpc(filters=literal(value) + '::jsonb') + ';', '22023'))
    for identity in ('anonymous', 'authenticated', 'indexer', 'migration'):
        cases.append(pub.Case('denied-rpc-' + identity, identity,
            previous.actor(identity, 'select * from ' + rpc() + ';'), '42501'))
    for table in previous.TABLES:
        for operation in ('select * from', 'delete from', 'truncate'):
            cases.append(pub.Case('runtime-' + operation + '-' + table, 'runtime',
                previous.actor('runtime', operation + ' public.' + table + ';'), '42501'))
        cases.append(pub.Case('runtime-insert-' + table, 'runtime',
            previous.actor('runtime', previous.insert(table, rows[table][0])), '42501'))
        column = next(iter(rows[table][0]))
        cases.append(pub.Case('runtime-update-' + table, 'runtime',
            previous.actor('runtime', f'update public.{table} set {column}={column};'), '42501'))
    for role in ('digital_twin_owner', 'digital_twin_indexer', 'digital_twin_publisher'):
        cases.append(pub.Case('runtime-cannot-set-' + role, 'runtime', 'set role ' + role + ';', '42501'))
    cases.append(pub.Case('runtime-cannot-publish', 'runtime',
        'set role digital_twin_runtime; select public.transition_corpus_release('
        + literal(first.release_id) + ",'{}','[]'::jsonb,'ready');", '42501'))
    catalog = {
        'owner-and-stable-definer': f"select p.prosecdef and p.provolatile='s' and not p.proleakproof and r.rolname='digital_twin_publisher' from pg_proc p join pg_roles r on r.oid=p.proowner where p.oid='{FUNCTION}'::regprocedure;",
        'pinned-settings': f"select proconfig @> array['search_path=pg_catalog, pg_temp','row_security=on'] from pg_proc where oid='{FUNCTION}'::regprocedure;",
        'no-public-execute': f"select not exists(select 1 from pg_proc p cross join lateral aclexplode(p.proacl) a where p.oid='{FUNCTION}'::regprocedure and a.grantee=0 and a.privilege_type='EXECUTE');",
        'runtime-only-execute': f"select has_function_privilege('digital_twin_runtime','{FUNCTION}','EXECUTE') and not has_function_privilege('anon','{FUNCTION}','EXECUTE') and not has_function_privilege('authenticated','{FUNCTION}','EXECUTE') and not has_function_privilege('digital_twin_indexer','{FUNCTION}','EXECUTE');",
        'force-rls': "select count(*)=5 and bool_and(relrowsecurity and relforcerowsecurity) from pg_class where oid in (" + ','.join(literal('public.' + t) + '::regclass' for t in previous.TABLES) + ');',
        'no-definer-create': "select not has_schema_privilege('digital_twin_publisher','public','CREATE');",
        'publisher-membership-revoked': "select not pg_has_role('digital_twin_test_migrator','digital_twin_publisher','MEMBER');",
    }
    cases += [pub.Case(name, 'admin', sql, expected_output='t') for name, sql in catalog.items()]
    return cases


def verify(harness):
    """Only for a separately approved disposable target; no lifecycle operations."""
    previous = publication().previous_cases()
    if harness.receipts != list(MIGRATIONS):
        raise IsolationError()
    for table in previous.TABLES:
        previous.require(harness.sql('admin', 'select count(*) from public.' + table + ';'), '0')
    rows, releases = fixture()
    seed_sql = [previous.insert(t, r) for t in ('sources', 'documents', 'document_chunks') for r in rows[t]]
    harness.sql('indexer', 'begin; set local role digital_twin_indexer;' + '\n'.join(seed_sql) + 'commit;')
    for release, chunks, selected in releases:
        harness.sql('indexer', 'begin; set local role digital_twin_indexer;'
            + publication().setup(release, selected)
            + publication().call(transition_arguments(release, chunks)) + 'commit;')
    # Empty shadow relations would hide valid results if the function trusted
    # caller search_path. The fake distance function detects operator lookup.
    harness.sql('admin', '''create schema retrieval_shadow;
create table retrieval_shadow.sources (like public.sources);
create table retrieval_shadow.documents (like public.documents);
create table retrieval_shadow.document_chunks (like public.document_chunks);
create table retrieval_shadow.corpus_releases (like public.corpus_releases);
create table retrieval_shadow.corpus_release_documents (like public.corpus_release_documents);
create function retrieval_shadow.fake_distance(extensions.vector, extensions.vector)
returns double precision language sql immutable as 'select -999::double precision';
create operator retrieval_shadow.<-> (leftarg=extensions.vector, rightarg=extensions.vector,
  function=retrieval_shadow.fake_distance);
grant usage on schema retrieval_shadow to digital_twin_runtime;''')
    for case in acceptance_cases():
        if case.before_admin:
            harness.sql('admin', case.before_admin)
        try:
            output = harness.sql(case.identity, case.sql, expected_state=case.expected_state)
            if case.expected_output is not None:
                previous.require(output, case.expected_output)
        finally:
            if case.after_admin:
                harness.sql('admin', case.after_admin)
