"""Fixed synthetic SQL acceptance definitions. Construction is not execution proof."""
import copy
from dataclasses import dataclass
from functools import cache
import importlib.util
import json
from pathlib import Path

from knowledge.normalize import canonical_json
from knowledge.publication_contract import transition_arguments
from knowledge.releases import manifest_from_artifact
from knowledge.publication_harness import MIGRATION

FUNCTION = 'public.transition_corpus_release(text,text,jsonb,text)'
ROOT = Path(__file__).resolve().parents[2]


@cache
def previous_cases():
    spec = importlib.util.spec_from_file_location('database_cases', Path(__file__).with_name('database_cases.py'))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


@cache
def fixture():
    """Reuse only synthetic seed files and existing versioned row identities."""
    previous = previous_cases()
    data = previous.seed_module().synthetic_fixture()
    rows = previous.seed_module().rows(data)
    releases = []
    for selected in ([data['documents'][0], data['documents'][1]],
                     [data['documents'][2], data['documents'][1]]):
        ids = {d['id'] for d in selected}
        stored = [c for c in data['document_chunks'] if c['document_id'] in ids]
        groups = {c['context_group']['group_key']: c['context_group'] for c in stored}
        artifact = dict(documents=[d['revision'] for d in selected], chunks=[c['chunk'] for c in stored],
            groups=list(groups.values()), tokenizer_fingerprint=data['space']['tokenizer_fingerprint'],
            preprocessing_fingerprint=data['space']['preprocessing_fingerprint'])
        release = manifest_from_artifact(artifact, {s['id']: s for s in data['sources']},
                                        data['document_chunks'][0]['embedding_fingerprint'])
        releases.append((release, artifact['chunks'], selected))
    return rows, releases


def call(arguments):
    literal = previous_cases().literal
    return ('select public.transition_corpus_release(' + ','.join([
        literal(arguments.release_id), literal(arguments.manifest_identity),
        literal(arguments.chunk_identities) + '::jsonb', literal(arguments.target)]) + ');')


def raw_call(release_id, identity, chunks, target):
    from knowledge.publication_contract import TransitionArguments
    return call(TransitionArguments(release_id, identity, chunks, target))


def setup(release, selected, *, membership=True):
    previous = previous_cases()
    statements = [previous.insert('corpus_releases', dict(id=release.release_id, status='indexing',
        embedding_fingerprint=release.manifest.embedding_fingerprint,
        manifest=release.manifest.model_dump(exclude_unset=True)))]
    if membership:
        statements += [previous.insert('corpus_release_documents', dict(corpus_release_id=release.release_id,
            document_id=d['id'], source_id=d['revision']['source_id'])) for d in selected]
    return '\n'.join(statements)


def state(release_id):
    return f"select status from public.corpus_releases where id='{release_id}';"


@dataclass(frozen=True)
class Case:
    name: str
    identity: str
    sql: str
    expected_state: str | None = None
    expected_output: str | None = None
    before_admin: str | None = None
    after_admin: str | None = None


def acceptance_cases():
    rows, releases = fixture()
    release, chunks, selected = releases[1]
    ready = transition_arguments(release, chunks)
    failed = transition_arguments(release, target='failed')
    prefix = 'begin; set local role digital_twin_indexer;\n'
    complete = prefix + setup(release, selected) + '\n'
    empty = prefix + setup(release, selected, membership=False) + '\n'
    cases = [
        Case('ready-complete', 'indexer', complete + call(ready) + state(release.release_id) + 'rollback;', expected_output='ready'),
        Case('failed-empty-preparation', 'indexer', empty + call(failed) + state(release.release_id) + 'rollback;', expected_output='failed'),
        Case('failed-complete-preparation', 'indexer', complete + call(failed) + state(release.release_id) + 'rollback;', expected_output='failed'),
        Case('ready-missing-membership', 'indexer', empty + call(ready), '23514'),
        Case('repeat-ready', 'indexer', complete + call(ready) + call(ready), '55000'),
        Case('ready-to-failed', 'indexer', complete + call(ready) + call(failed), '55000'),
        Case('failed-to-ready', 'indexer', complete + call(failed) + call(ready), '55000'),
        Case('duplicate-failed', 'indexer', complete + call(failed) + call(failed), '55000'),
        Case('invalid-target', 'indexer', complete + raw_call(ready.release_id, ready.manifest_identity, [], 'indexing'), '22023'),
        Case('unknown-release', 'indexer', 'set role digital_twin_indexer;' + call(ready), '55000'),
        Case('wrong-id', 'indexer', complete + raw_call('0' * 64, ready.manifest_identity, ready.chunk_identities, 'ready'), '22023'),
        Case('malformed-identity', 'indexer', complete + raw_call(ready.release_id, 'PRIVATE-SENTINEL', [], 'ready'), '22P02'),
        Case('missing-descriptor', 'indexer', complete + raw_call(ready.release_id, ready.manifest_identity, ready.chunk_identities[:-1], 'ready'), '23514'),
        Case('extra-descriptor', 'indexer', complete + raw_call(ready.release_id, ready.manifest_identity, ready.chunk_identities + [ready.chunk_identities[0]], 'ready'), '23514'),
        Case('reordered-descriptors', 'indexer', complete + raw_call(ready.release_id, ready.manifest_identity, list(reversed(ready.chunk_identities)), 'ready'), '23514'),
        Case('failed-descriptors-denied', 'indexer', complete + raw_call(ready.release_id, ready.manifest_identity, ready.chunk_identities, 'failed'), '22023'),
        Case('direct-indexer-status', 'indexer', complete + "update public.corpus_releases set status='ready';", '42501'),
        Case('wrong-document-revision', 'indexer', prefix + setup(release, [releases[0][2][0], selected[1]]) + call(ready), '23514'),
        Case('revoke-before-ready', 'indexer', complete + "update public.sources set status='revoked' where id='canonical-cv';" + call(ready), '23514'),
        Case('draft-before-ready', 'indexer', complete + "update public.sources set status='draft' where id='canonical-cv';" + call(ready), '23514'),
        Case('private-before-ready', 'indexer', complete + "update public.sources set visibility='private' where id='canonical-cv';" + call(ready), '23514'),
        Case('published-vector-update-denied', 'indexer', 'set role digital_twin_indexer; update public.document_chunks set embedding=embedding;', '42501'),
        Case('published-document-update-denied', 'indexer', 'set role digital_twin_indexer; update public.documents set metadata=metadata;', '42501'),
        Case('published-delete-denied', 'indexer', 'set role digital_twin_indexer; delete from public.corpus_releases;', '42501'),
        Case('publisher-escalation-denied', 'indexer', 'set role digital_twin_indexer; set role digital_twin_publisher;', '42501'),
        Case('function-replacement-denied', 'indexer', f'set role digital_twin_indexer; alter function {FUNCTION} security invoker;', '42501'),
        Case('publisher-create-denied', 'indexer', 'set role digital_twin_indexer; create schema publication_escape;', '42501'),
        Case('owner-force-rls-after-migration', 'migration', 'set role digital_twin_owner; select count(*) from public.sources;', expected_output='0'),
        Case('direct-ready-insert-denied', 'indexer', 'set role digital_twin_indexer;' + previous_cases().insert(
             'corpus_releases', dict(id=release.release_id, status='ready',
             embedding_fingerprint=release.manifest.embedding_fingerprint,
             manifest=release.manifest.model_dump(exclude_unset=True))), '42501'),
        Case('missing-document-policy', 'indexer', empty + previous_cases().insert('corpus_release_documents',
             dict(corpus_release_id=release.release_id, document_id='00000000-0000-4000-8000-00000001869f',
                  source_id='canonical-cv')), '42501'),
    ]
    # Perturb a committed expected manifest and recompute ONLY its envelope hash.
    # These are deliberately inconsistent inputs, not Python-approved releases.
    for defect in ('extra-membership', 'wrong-count', 'group-order', 'chunk-expectation', 'fingerprint'):
        manifest = copy.deepcopy(release.manifest.model_dump(exclude_unset=True))
        if defect == 'extra-membership':
            manifest['documents'] = [manifest['documents'][0]]
        elif defect == 'wrong-count':
            manifest['counts']['chunks'] += 1
        elif defect == 'group-order':
            manifest['documents'][0]['groups'][0]['ordered_chunk_keys'].append('unexpected/key')
        elif defect == 'chunk-expectation':
            manifest['documents'][0]['chunks'][0]['content_hash'] = '0' * 64
        else:
            manifest['embedding_fingerprint'] = 'f' * 64
        identity = canonical_json({'domain': 'corpus-manifest-v1', 'payload': manifest})
        import hashlib
        rid = hashlib.sha256(identity.encode()).hexdigest()
        row = dict(id=rid, status='indexing', embedding_fingerprint=release.manifest.embedding_fingerprint, manifest=manifest)
        sql = prefix + previous_cases().insert('corpus_releases', row)
        sql += ''.join(previous_cases().insert('corpus_release_documents', dict(corpus_release_id=rid,
            document_id=d['id'], source_id=d['revision']['source_id'])) for d in selected)
        cases.append(Case(defect, 'indexer', sql + raw_call(rid, identity, ready.chunk_identities, 'ready'), '23514'))
    # Only the unpublished second CV revision is damaged; old ready evidence is untouched.
    new_doc_id = selected[0]['id']
    row = next(c for c in rows['document_chunks'] if c['document_id'] == new_doc_id)
    cid = row['id']
    cases.extend([
        Case('missing-unpublished-chunk', 'indexer', complete + call(ready), '23514',
             before_admin=f"delete from public.document_chunks where id='{cid}';",
             after_admin=previous_cases().insert('document_chunks', row)),
        Case('wrong-vector-space', 'indexer', complete + call(ready), '23514',
             before_admin=f"update public.document_chunks set embedding_fingerprint='{'f' * 64}' where id='{cid}';",
             after_admin=f"update public.document_chunks set embedding_fingerprint='{row['embedding_fingerprint']}' where id='{cid}';"),
        Case('caller-search-path-ignored', 'indexer', complete + 'set local search_path=publication_shadow,pg_temp,public;'
             + call(ready) + state(release.release_id) + 'rollback;', expected_output='ready'),
    ])
    for identity in ('anonymous', 'authenticated', 'runtime'):
        group = previous_cases().GROUPS[identity]
        cases.append(Case(identity + '-execute-denied', identity, f'set role {group};' + call(ready), '42501'))
        cases.append(Case(identity + '-table-read-denied', identity,
                          f'set role {group}; select count(*) from public.corpus_releases;', '42501'))
        cases.append(Case(identity + '-status-write-denied', identity,
                          f"set role {group}; update public.corpus_releases set status='ready';", '42501'))
    for identity in ('indexer', 'runtime', 'anonymous', 'authenticated'):
        role = previous_cases().GROUPS[identity]
        allowed = 't' if identity == 'indexer' else 'f'
        cases.append(Case(identity + '-function-grant', 'admin',
            f"select has_function_privilege('{role}', '{FUNCTION}', 'EXECUTE');", expected_output=allowed))
    catalog = {
        'owner-security-definer': "select r.rolname='digital_twin_publisher' and p.prosecdef and not p.proleakproof from pg_proc p join pg_roles r on r.oid=p.proowner where p.oid='" + FUNCTION + "'::regprocedure;",
        'fixed-search-path': "select proconfig @> array['search_path=pg_catalog, pg_temp','row_security=on','lock_timeout=3s'] from pg_proc where oid='" + FUNCTION + "'::regprocedure;",
        'no-public-execute': "select not exists (select 1 from pg_proc p cross join lateral aclexplode(p.proacl) a where p.oid='" + FUNCTION + "'::regprocedure and a.grantee=0 and a.privilege_type='EXECUTE');",
        'publisher-restricted': "select not (rolcanlogin or rolsuper or rolbypassrls or rolcreatedb or rolcreaterole or rolreplication or rolinherit) from pg_roles where rolname='digital_twin_publisher';",
        'publisher-no-create': "select not has_schema_privilege('digital_twin_publisher','public','CREATE');",
        'migration-membership-revoked': "select not pg_has_role('digital_twin_test_migrator','digital_twin_publisher','MEMBER');",
        'publisher-status-only': "select has_column_privilege('digital_twin_publisher','public.corpus_releases','status','UPDATE') and not has_column_privilege('digital_twin_publisher','public.corpus_releases','manifest','UPDATE') and not has_column_privilege('digital_twin_publisher','public.sources','status','UPDATE');",
        'force-rls-preserved': "select count(*)=5 and bool_and(relrowsecurity and relforcerowsecurity) from pg_class where oid in ('public.sources'::regclass,'public.documents'::regclass,'public.document_chunks'::regclass,'public.corpus_releases'::regclass,'public.corpus_release_documents'::regclass);",
        'publisher-no-table-ownership': "select not exists(select 1 from pg_class c join pg_roles r on r.oid=c.relowner where r.rolname='digital_twin_publisher');",
    }
    cases += [Case(name, 'admin', sql, expected_output='t') for name, sql in catalog.items()]
    return cases


def verify_role_context(harness, identity):
    """Attest the restricted caller in a fresh, non-inheriting login session."""
    previous = previous_cases()
    role = previous.GROUPS[identity]
    login = previous.IDENTITIES[identity]
    allowed = 'true' if identity == 'indexer' else 'false'
    previous.require(harness.sql(identity, f'''set role {role};
select current_user = '{role}' and session_user = '{login}'
 and not r.rolsuper and not r.rolbypassrls
 and has_function_privilege(current_user, '{FUNCTION}', 'EXECUTE') = {allowed}
 from pg_catalog.pg_roles r where r.rolname = current_user;'''), 't')


def verify(harness):
    previous = previous_cases()
    previous.verify(harness)  # Existing 208 cases, still against the accepted two migrations.
    # Expected failure receives its own exception-safe grant/revoke scope.
    with harness.publisher_membership():
        harness.sql('migration', previous.failure_injection(harness._migrations[MIGRATION].decode()), expected_state='P0001')
        previous.require(harness.sql('admin', f"select to_regprocedure('{FUNCTION}') is null;"), 't')
        previous.require(harness.sql('admin', "select count(*) from pg_policies where policyname like '%publisher%';"), '0')
    harness.apply_migration(MIGRATION)
    harness.sql('admin', '''create schema publication_shadow;
create table publication_shadow.corpus_releases (id text, status text);
create function publication_shadow.sha256(bytea) returns bytea language sql as 'select decode(''00'',''hex'')';
grant usage on schema publication_shadow to digital_twin_indexer;''')
    # Every sql() invocation opens a new connection: SET ROLE cannot leak between
    # cases. These independent probes attest the same fixed login/role boundary.
    for identity in ('indexer', 'migration', 'anonymous', 'authenticated', 'runtime'):
        verify_role_context(harness, identity)
    harness.sql('indexer', "set role digital_twin_indexer; update public.sources set status='approved' where id='canonical-cv';")
    _, releases = fixture()
    old, chunks, selected = releases[0]
    harness.sql('indexer', 'begin; set local role digital_twin_indexer;' + setup(old, selected)
                + call(transition_arguments(old, chunks)) + 'commit;')
    for case in acceptance_cases():
        if case.before_admin:
            harness.sql('admin', case.before_admin)
        output = harness.sql(case.identity, case.sql, expected_state=case.expected_state)
        if case.expected_output is not None:
            previous.require(output, case.expected_output)
        if case.after_admin:
            harness.sql('admin', case.after_admin)
        previous.require(harness.sql('indexer', 'set role digital_twin_indexer;' + state(old.release_id)), 'ready')
        previous.require(harness.sql('admin', f"select count(*) from public.corpus_releases where id='{releases[1][0].release_id}';"), '0')
    # Commit revocation before a failed promotion: failure cannot roll it back.
    new, chunks, selected = releases[1]
    harness.sql('indexer', 'begin; set local role digital_twin_indexer;' + setup(new, selected) + 'commit;')
    harness.sql('indexer', "set role digital_twin_indexer; update public.sources set status='revoked' where id='canonical-cv';")
    harness.sql('indexer', 'set role digital_twin_indexer;' + call(transition_arguments(new, chunks)), expected_state='23514')
    harness.sql('indexer', 'set role digital_twin_indexer;' + call(transition_arguments(new, target='failed')))
    previous.require(harness.sql('indexer', "set role digital_twin_indexer; select status from public.sources where id='canonical-cv';"), 'revoked')
    previous.require(harness.sql('indexer', 'set role digital_twin_indexer;' + state(new.release_id)), 'failed')
    previous.require(harness.sql('indexer', 'set role digital_twin_indexer;' + state(old.release_id)), 'ready')
