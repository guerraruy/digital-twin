"""Stage A contracts and simulated lifecycle; never PostgreSQL or provider evidence."""
from copy import deepcopy
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys

import pytest
from jsonschema import Draft202012Validator

from knowledge.chunker import chunk_sources
from knowledge.corpus_preparation import plan_embeddings, prepare_corpus, validate_citations
from knowledge.corpus_store import MemoryCorpusStore
from knowledge.embedding_http import HttpResponse, StandardHttpsTransport
from knowledge.embeddings import VoyageEmbeddingProvider
from knowledge.fake_embeddings import FakeEmbeddingProvider
from knowledge.indexer import rehearse_index
from knowledge.manifest import normalize_sources
from knowledge.normalize import canonical_json
from knowledge.releases import IndexingError, ReleaseManifest, manifest_from_artifact, release_schema

ROOT = Path(__file__).resolve().parents[3]
FINGERPRINT = '9a10a31115f56a6ec98ab3a178327c64ab15f56e2d897bc576281f3290cf4e4d'


def dump(prepared):
    return prepared.release.model_dump(exclude_unset=True)


def change_cv(root):
    path = root / 'content/cv.md'
    path.write_text(path.read_text().replace('Café.', 'Changed synthetic revision. Café.'))


def run(root, store=None, provider=None, budget=None):
    return rehearse_index(root, store or MemoryCorpusStore(), provider or FakeEmbeddingProvider(), budget)


def test_manifest_known_answer_schema_and_canonical_identity(fixture_root):
    first, second = prepare_corpus(fixture_root), prepare_corpus(fixture_root)
    value = dump(first)
    assert value == dump(second)
    assert value == json.loads((ROOT / 'tests/fixtures/releases/manifest-v1.json').read_text())
    schema = release_schema()
    assert schema == json.loads((ROOT / 'contracts/corpus-release.schema.json').read_text())
    Draft202012Validator.check_schema(schema)
    Draft202012Validator(schema).validate(value)
    # Independent known-answer hash construction, not the production digest helper.
    assert first.release.release_id == hashlib.sha256(canonical_json({
        'domain': 'corpus-manifest-v1', 'payload': value['manifest']}).encode()).hexdigest()
    assert first.release.manifest.embedding_fingerprint == FINGERPRINT


def test_order_is_canonical_and_unrelated_files_are_ignored(fixture_root):
    first = prepare_corpus(fixture_root)
    manifest = fixture_root / 'content/sources.yaml'
    original = manifest.read_text()
    blocks = original.split('  - id:')[1:]
    manifest.write_text('sources:\n' + ''.join('  - id:' + b for b in reversed(blocks)))
    (fixture_root / 'content/unregistered.md').write_text('PRIVATE-SENTINEL')
    (fixture_root / 'content/courses/_template.md').write_text('PRIVATE-SENTINEL')
    assert dump(first) == dump(prepare_corpus(fixture_root))
    # Snapshot notices a manifest byte change even when release membership agrees.
    with pytest.raises(IndexingError):
        first.check_current()


@pytest.mark.parametrize('change', ['content', 'membership'])
def test_relevant_changes_alter_release_identity(fixture_root, change):
    before = prepare_corpus(fixture_root)
    if change == 'content':
        change_cv(fixture_root)
    else:
        path = fixture_root / 'content/sources.yaml'
        path.write_text(path.read_text().replace('status: approved', 'status: revoked', 1))
    assert before.release.release_id != prepare_corpus(fixture_root).release.release_id


@pytest.mark.parametrize('mutation', ['fingerprint', 'extra', 'timestamp', 'uuid', 'counts', 'revision', 'group', 'citation', 'duplicate'])
def test_strict_release_manifest_rejects_inconsistency(fixture_root, mutation):
    value = dump(prepare_corpus(fixture_root))
    m = value['manifest']
    d = m['documents'][0]
    if mutation == 'fingerprint':
        m['embedding_fingerprint'] = '0' * 64
    elif mutation in ('extra', 'timestamp', 'uuid'):
        m[mutation] = 'PRIVATE-SENTINEL'
    elif mutation == 'counts':
        m['counts']['chunks'] += 1
    elif mutation == 'revision':
        d['revision']['document_revision'] = '0' * 64
    elif mutation == 'group':
        d['groups'][0]['ordered_chunk_keys'].append(d['chunks'][0]['chunk_key'])
    elif mutation == 'citation':
        d['chunks'][0]['citation']['anchor'] = None
    else:
        m['documents'].append(deepcopy(d))
    with pytest.raises(ValueError):
        ReleaseManifest.model_validate(value)


@pytest.mark.parametrize('state', ['private', 'draft', 'revoked'])
def test_only_current_approved_sources_selected(fixture_root, state):
    path = fixture_root / 'content/sources.yaml'
    old, new = ('visibility: public', 'visibility: private') if state == 'private' else ('status: approved', 'status: ' + state)
    path.write_text(path.read_text().replace(old, new, 1))
    prepared = prepare_corpus(fixture_root)
    assert [d.source.id for d in prepared.release.manifest.documents] == ['course-synthetic']
    assert all(c['source_id'] == 'course-synthetic' for c in prepared.artifact['chunks'])


@pytest.mark.parametrize('defect', ['missing', 'malformed', 'conflict', 'unregistered', 'template', 'symlink', 'private-field'])
def test_invalid_registered_inputs_fail_without_content_diagnostics(fixture_root, defect):
    path = fixture_root / 'content/sources.yaml'
    if defect == 'missing':
        (fixture_root / 'content/cv.md').unlink()
    elif defect == 'malformed':
        path.write_text('sources: [PRIVATE-SENTINEL')
    elif defect == 'conflict':
        path.write_text(path.read_text().replace('course-synthetic', 'canonical-cv'))
    elif defect == 'unregistered':
        path.write_text(path.read_text().replace('content/cv.md', 'docs/PRIVATE-SENTINEL.md'))
    elif defect == 'template':
        path.write_text(path.read_text().replace('synthetic-course.md', '_template.md'))
    elif defect == 'symlink':
        original = fixture_root / 'content/cv.md'
        target = fixture_root / 'outside.md'
        original.rename(target)
        original.symlink_to(target)
    else:
        source = fixture_root / 'content/cv.md'
        source.write_text(source.read_text().replace('schemaVersion: 1', 'schemaVersion: 1\nphone: PRIVATE-SENTINEL'))
    with pytest.raises(IndexingError, match='^indexing: offline validation or rehearsal failed$'):
        prepare_corpus(fixture_root)


def test_original_artifact_provenance_and_real_corpus_parity(fixture_root, accepted_corpus):
    prepared = prepare_corpus(fixture_root)
    assert prepared.artifact == chunk_sources(fixture_root)
    normalized = normalize_sources(fixture_root)
    for defect in ('anchor', 'pointer'):
        artifact = deepcopy(prepared.artifact)
        if defect == 'anchor':
            artifact['chunks'][0]['citation']['anchor'] = 'missing-anchor'
        else:
            artifact['chunks'][0]['provenance']['normalized_refs'] = ['/document/missing']
        with pytest.raises((IndexingError, KeyError)):
            validate_citations(artifact, normalized)
    real = prepare_corpus(accepted_corpus)
    assert real.release.manifest.counts.model_dump() == dict(sources=2, documents=2, chunks=33, groups=25)
    assert hashlib.sha256((canonical_json(real.artifact) + '\n').encode()).hexdigest() == '673fc84b9a6ef1d810c0ede1d7fc44f0bb279635459af14c20f1f11180e913f7'
    checkout = prepare_corpus(ROOT)
    current = checkout.release
    active = ReleaseManifest.model_validate_json((ROOT / 'content/generated/corpus-release.json').read_bytes())
    retained = ReleaseManifest.model_validate_json(subprocess.check_output(
        ['git', 'show', 'af1acee5222864591892443631f230b7ef4ee2f5:content/generated/corpus-release.json'],
        cwd=ROOT,
    ))
    # Older pinned releases remain valid even though the M3 parser and
    # preprocessing code produce a new fingerprint for future admission.
    Draft202012Validator(release_schema()).validate(retained.model_dump(exclude_unset=True))
    def source_inputs(release):
        return [(doc.source, doc.revision.raw_source_hash, doc.revision.document_content_hash)
                for doc in release.manifest.documents]

    assert source_inputs(current) == source_inputs(active)
    if current.manifest.embedding_fingerprint == active.manifest.embedding_fingerprint:
        # A parser-only PR precedes publication of the new document revisions.
        # Rebuild the pinned descriptors from today's complete chunks, allowing
        # only parser provenance and its derived identities to differ.
        if current != active:
            revisions = {d.source.id: d.revision for d in active.manifest.documents}
            artifact = deepcopy(checkout.artifact)
            for doc in artifact['documents']:
                pinned = revisions[doc['source_id']]
                doc.update(parser_fingerprint=pinned.parser_fingerprint, document_revision=pinned.document_revision)
            for chunk in artifact['chunks']:
                chunk['document_revision'] = revisions[chunk['source_id']].document_revision
            current = manifest_from_artifact(artifact, {d.source.id: d.source for d in current.manifest.documents},
                                             current.manifest.embedding_fingerprint)
        assert current == active


def test_reversed_provider_mapping_and_idempotent_ready_evidence(fixture_root):
    store, provider = MemoryCorpusStore(), FakeEmbeddingProvider()
    first = run(fixture_root, store, provider)
    before = deepcopy(store.__dict__)
    second_provider = FakeEmbeddingProvider()
    second = run(fixture_root, store, second_provider)
    assert first['release_id'] == second['release_id']
    assert first['published'] is False and first['simulated_status'] == 'ready'
    assert second['reused_ready'] and second_provider.transport.request_count == 0
    assert store.__dict__ == before
    assert len({c['id'] for c in store.document_chunks.values()}) == len(store.document_chunks)


@pytest.mark.parametrize('defect', ['missing', 'duplicate', 'dimension', 'nan', 'bool', 'group-index', 'chunk-index', 'group-mapping', 'partial', 'json', 'timeout', 'error'])
def test_provider_failures_never_prepare_ready_release(fixture_root, defect):
    provider, store = FakeEmbeddingProvider(), MemoryCorpusStore()
    original = provider.transport.post
    def post(body, **limits):
        if defect == 'timeout':
            raise TimeoutError('PRIVATE-SENTINEL')
        if defect == 'error':
            return HttpResponse(401, b'PRIVATE-SENTINEL')
        response = original(body, **limits)
        raw = json.loads(response.body)
        group = raw['data'][0]
        member = group['data'][0]
        if defect == 'missing':
            group['data'].pop()
        elif defect == 'duplicate':
            group['data'].append(deepcopy(member))
        elif defect == 'dimension':
            member['embedding'].pop()
        elif defect in ('nan', 'bool'):
            member['embedding'][0] = float('nan') if defect == 'nan' else True
        elif defect == 'group-index':
            group['index'] = 999
        elif defect == 'chunk-index':
            member['index'] = -1
        elif defect == 'group-mapping':
            member['text'] = 'PRIVATE-SENTINEL'
        elif defect == 'partial':
            raw['data'].pop()
        else:
            return HttpResponse(200, b'PRIVATE-SENTINEL')
        return HttpResponse(200, json.dumps(raw).encode())
    provider.transport.post = post
    with pytest.raises(IndexingError):
        run(fixture_root, store, provider)
    assert not store.corpus_releases and not store.documents


@pytest.mark.parametrize('defect', ['missing', 'duplicate', 'reordered', 'fingerprint', 'mapping'])
def test_orchestrator_revalidates_provider_result(fixture_root, defect):
    provider, store = FakeEmbeddingProvider(), MemoryCorpusStore()
    original = provider.embed_document_groups
    def embed(groups):
        result = original(groups)
        if defect == 'missing':
            result.chunks.pop()
        elif defect == 'duplicate':
            result.chunks.append(result.chunks[0])
        elif defect == 'reordered':
            result.chunks.reverse()
        elif defect == 'fingerprint':
            result.embedding_fingerprint = '0' * 64
        else:
            result.chunks[0].chunk.group_position = 99
        return result
    provider.embed_document_groups = embed
    if defect == 'reordered':
        assert run(fixture_root, store, provider)['simulated_status'] == 'ready'
    else:
        with pytest.raises(IndexingError):
            run(fixture_root, store, provider)
        assert not store.corpus_releases


@pytest.mark.parametrize('budget', [dict(max_input_tokens=0), dict(max_requests=0), dict(max_requests=True)])
def test_budget_denies_before_fake_transport(fixture_root, budget):
    provider = FakeEmbeddingProvider()
    with pytest.raises(IndexingError):
        run(fixture_root, provider=provider, budget=budget)
    assert provider.transport.request_count == 0


def test_no_live_provider_or_alternate_space_accepted(fixture_root):
    with pytest.raises(IndexingError):
        run(fixture_root, provider=VoyageEmbeddingProvider())
    provider = FakeEmbeddingProvider()
    provider.fingerprint = '0' * 64
    with pytest.raises(IndexingError):
        run(fixture_root, provider=provider)
    assert provider.transport.request_count == 0
    provider = FakeEmbeddingProvider()
    provider.transport = StandardHttpsTransport(api_key='PRIVATE-SENTINEL', allow_live=True)
    with pytest.raises(IndexingError):
        run(fixture_root, provider=provider)


@pytest.mark.parametrize('phase', ['before-provider', 'after-provider', 'before-ready'])
@pytest.mark.parametrize('change', ['bytes', 'revocation', 'removal'])
def test_snapshot_changes_fail_closed_and_revocations_survive(fixture_root, phase, change):
    store, provider = MemoryCorpusStore(), FakeEmbeddingProvider()
    run(fixture_root, store)
    old_ready = deepcopy(store.corpus_releases)
    change_cv(fixture_root)
    changed = False
    def mutate():
        nonlocal changed
        if changed:
            return
        changed = True
        if change == 'bytes':
            path = fixture_root / 'content/cv.md'
            path.write_text(path.read_text() + '\nAdditional synthetic content.\n')
        else:
            path = fixture_root / 'content/sources.yaml'
            text = path.read_text()
            if change == 'revocation':
                text = text.replace('status: approved', 'status: revoked', 1)
            else:
                text = 'sources:\n  - id:' + text.split('  - id:')[2]
            path.write_text(text)
    if phase == 'before-provider':
        original = provider._plan
        def plan(groups):
            result = original(groups)
            mutate()
            return result
        provider._plan = plan
    elif phase == 'after-provider':
        original = provider.embed_document_groups
        def embed(groups):
            result = original(groups)
            mutate()
            return result
        provider.embed_document_groups = embed
    else:
        original = store.validate_complete
        def validate(release):
            original(release)
            mutate()
        store.validate_complete = validate
    with pytest.raises(IndexingError):
        run(fixture_root, store, provider)
    for key, row in old_ready.items():
        assert store.corpus_releases[key] == row
    assert not any(r['status'] == 'ready' for k, r in store.corpus_releases.items() if k not in old_ready)
    if change != 'bytes':
        assert store.sources['canonical-cv']['status'] == 'revoked'
    if phase == 'before-provider':
        assert provider.transport.request_count == 0


@pytest.mark.parametrize('phase', ['persist', 'ready'])
def test_failure_rolls_back_evidence_and_preserves_previous_ready(fixture_root, phase):
    store = MemoryCorpusStore()
    run(fixture_root, store)
    old_documents = deepcopy(store.documents)
    old_chunks = deepcopy(store.document_chunks)
    old_releases = deepcopy(store.corpus_releases)
    change_cv(fixture_root)
    def fail(*args):
        raise RuntimeError('PRIVATE-SENTINEL')
    if phase == 'persist':
        store.persist_chunk = fail
    else:
        store.mark_ready = fail
    with pytest.raises(IndexingError):
        run(fixture_root, store)
    assert store.documents == old_documents and store.document_chunks == old_chunks
    assert all(store.corpus_releases[k] == v for k, v in old_releases.items())
    failed = [r for k, r in store.corpus_releases.items() if k not in old_releases]
    assert len(failed) == 1 and failed[0]['status'] == 'failed'
    with pytest.raises(IndexingError):
        run(fixture_root, store)  # No implicit recovery/retry of a failed release.


@pytest.mark.parametrize('defect', ['missing-member', 'extra-member', 'wrong-source', 'wrong-revision', 'missing-chunk', 'group-order', 'fingerprint', 'vector'])
def test_stored_release_completeness_rejects_tampering(fixture_root, defect):
    store = MemoryCorpusStore()
    run(fixture_root, store)
    release = prepare_corpus(fixture_root).release
    if defect == 'missing-member':
        store.corpus_release_documents.pop()
    elif defect == 'extra-member':
        store.corpus_release_documents.append(deepcopy(store.corpus_release_documents[0]))
    elif defect == 'wrong-source':
        store.corpus_release_documents[0]['source_id'] = 'unknown'
    elif defect == 'wrong-revision':
        next(iter(store.documents.values()))['revision']['document_revision'] = '0' * 64
    elif defect == 'missing-chunk':
        store.document_chunks.pop(next(iter(store.document_chunks)))
    elif defect == 'group-order':
        next(iter(store.document_chunks.values()))['context_group']['ordered_chunk_keys'].append('unknown/key')
    elif defect == 'fingerprint':
        next(iter(store.document_chunks.values()))['embedding_fingerprint'] = '0' * 64
    else:
        next(iter(store.document_chunks.values()))['vector'] = [1.0]
    with pytest.raises(IndexingError):
        run(fixture_root, store)


def test_revision_coexistence_keeps_published_vectors_and_citation_ids(fixture_root):
    store = MemoryCorpusStore()
    run(fixture_root, store)
    old_chunks = deepcopy(store.document_chunks)
    change_cv(fixture_root)
    provider = FakeEmbeddingProvider()
    original = provider.transport.post
    def different_vectors(body, **limits):
        response = original(body, **limits)
        raw = json.loads(response.body)
        for group in raw['data']:
            for member in group['data']:
                member['embedding'] = [0.999] * 1024
        return HttpResponse(200, json.dumps(raw).encode())
    provider.transport.post = different_vectors
    result = run(fixture_root, store, provider)
    assert result['workload']['recompute_groups'] == {'canonical-cv/cv-section/summary': 'ordered-context-changed'}
    assert len([d for d in store.documents.values() if d['revision']['source_id'] == 'canonical-cv']) == 2
    assert all(store.document_chunks[k] == v for k, v in old_chunks.items())
    old_by_key = {row['chunk']['chunk_key']: row for row in old_chunks.values()}
    inserted = [row for key, row in store.document_chunks.items() if key not in old_chunks]
    for row in inserted:
        old = old_by_key[row['chunk']['chunk_key']]
        assert row['document_id'] != old['document_id']
        assert row['chunk']['document_revision'] != old['chunk']['document_revision']
        if row['chunk']['group_key'] in result['workload']['recompute_groups']:
            assert row['vector'] == [0.999] * 1024
        else:
            assert row['vector'] == old['vector']


def test_changed_group_member_recomputes_unchanged_member_vector(fixture_root):
    store = MemoryCorpusStore()
    run(fixture_root, store)
    course = fixture_root / 'content/courses/synthetic-course.md'
    course.write_text(course.read_text().replace('short factual syllabus topics', 'synthetic replacement topics'))
    provider = FakeEmbeddingProvider()
    plan = plan_embeddings(prepare_corpus(fixture_root), provider, store)
    assert provider.transport.request_count == 0
    assert plan.summary['recompute_groups'] == {'course-synthetic/module/module-example': 'ordered-context-changed'}
    new_group, = plan.groups_to_embed
    assert [c.evidence_kind for c in new_group.chunks] == ['syllabus', 'learning_progress']
    unchanged = new_group.chunks[1]
    old = next(row for row in store.document_chunks.values() if row['chunk']['chunk_key'] == unchanged.chunk_key)
    assert old['chunk']['content_hash'] == unchanged.content_hash
    assert old['chunk']['embedding_input_hash'] != unchanged.embedding_input_hash
    result = run(fixture_root, store, provider)
    assert result['workload'] == plan.summary
    assert result['requests'] == provider.transport.request_count == 1
    assert result['provider_usage']['total_tokens'] == 1
    assert result['provider_usage']['local_input_tokens'] == plan.summary['input_tokens']
    revision = store.find_document(unchanged.source_id, unchanged.document_revision)
    rows = store.find_chunks(revision['id'], provider.fingerprint)
    new = next(row for row in rows if row['chunk']['chunk_key'] == unchanged.chunk_key)
    assert new['vector'] != old['vector']


def test_sql_uuid_allocation_is_not_release_identity(fixture_root):
    first, second = MemoryCorpusStore(), MemoryCorpusStore()
    a, b = run(fixture_root, first), run(fixture_root, second)
    assert a['release_id'] == b['release_id']
    assert set(first.documents).isdisjoint(second.documents)
    assert set(first.document_chunks).isdisjoint(second.document_chunks)


@pytest.mark.parametrize('mutation', ['chunk', 'document', 'status', 'approval'])
def test_simulated_store_denies_immutable_or_unapproved_writes(fixture_root, mutation):
    store = MemoryCorpusStore()
    result = run(fixture_root, store)
    row = deepcopy(next(iter(store.document_chunks.values())))
    with pytest.raises((IndexingError, ValueError)):
        if mutation == 'chunk':
            row['chunk']['content'] += 'PRIVATE-SENTINEL'
            store.persist_chunk(row['document_id'], row['embedding_fingerprint'], row['chunk'], row['context_group'], row['vector'])
        elif mutation == 'document':
            revision = deepcopy(store.documents[row['document_id']]['revision'])
            revision['raw_source_hash'] = '0' * 64
            store.persist_document(revision)
        elif mutation == 'status':
            store.mark_failed(result['release_id'])
        else:
            source = store.sources[row['chunk']['source_id']]
            source['status'] = 'revoked'
            store.persist_chunk(row['document_id'], row['embedding_fingerprint'], row['chunk'], row['context_group'], row['vector'])


def test_new_embedding_space_has_distinct_manifest_identity(fixture_root):
    from knowledge.chunking import digest
    value = dump(prepare_corpus(fixture_root))
    original = value['release_id']
    value['manifest']['embedding_fingerprint'] = '0' * 64
    value['release_id'] = digest('corpus-manifest-v1', value['manifest'])
    assert ReleaseManifest.model_validate(value).release_id != original


@pytest.mark.parametrize('field', ['schema_version', 'canonical_json_version', 'publication_policy'])
def test_manifest_versions_and_policy_cannot_be_implicit(field):
    from knowledge.chunking import digest
    value = json.loads((ROOT / 'tests/fixtures/releases/manifest-v1.json').read_text())
    value['manifest'].pop(field)
    value['release_id'] = digest('corpus-manifest-v1', value['manifest'])
    with pytest.raises(ValueError):
        ReleaseManifest.model_validate(value)


@pytest.mark.parametrize('field,value', [('visibility', 'private'), ('status', 'draft'), ('status', 'revoked')])
def test_release_json_schema_requires_public_approval(field, value):
    payload = json.loads((ROOT / 'tests/fixtures/releases/manifest-v1.json').read_text())
    payload['manifest']['documents'][0]['source'][field] = value
    assert not Draft202012Validator(release_schema()).is_valid(payload)


@pytest.mark.parametrize('args', [[], ['--mode', 'rehearse'], ['--mode', 'live'], ['--publish'], ['--database-url', 'PRIVATE-SENTINEL']])
def test_cli_offline_success_live_refusal_and_redaction(fixture_root, args):
    environment = {k: v for k, v in os.environ.items() if k in ('PATH', 'SYSTEMROOT')}
    environment.update(VOYAGE_API_KEY='PRIVATE-SENTINEL', DATABASE_URL='PRIVATE-SENTINEL',
                       M1_05_STAGE_D_AUTHORIZATION='explicit-owner-approved')
    result = subprocess.run([sys.executable, '-I', '-B', '-m', 'knowledge.index_cli',
                             '--root', str(fixture_root), *args], env=environment, capture_output=True, timeout=30)
    assert b'PRIVATE-SENTINEL' not in result.stdout + result.stderr
    if not args or args == ['--mode', 'rehearse']:
        assert result.returncode == 0
        assert json.loads(result.stdout)['published'] is False
    else:
        assert result.returncode == 2 and not result.stdout


def test_cli_import_and_rehearsal_deny_sockets_and_subprocesses(fixture_root):
    code = '''
import sys
def deny(event, args):
    if event.startswith(('socket.', 'subprocess.', 'os.system')):
        raise AssertionError('External operation attempted')
sys.addaudithook(deny)
from knowledge.index_cli import main
raise SystemExit(main(['--root', sys.argv[1], '--mode', 'rehearse']))
'''
    result = subprocess.run([sys.executable, '-I', '-B', '-c', code, str(fixture_root)],
                             capture_output=True, timeout=30)
    assert result.returncode == 0
    assert json.loads(result.stdout)['published'] is False
