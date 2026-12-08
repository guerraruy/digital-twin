"""Offline tokenizer, evidence, contextual dependency and real CLI contracts."""
import copy
import hashlib
import importlib.metadata
import json
import os
from pathlib import Path
import subprocess
import sys
import tomllib
import unicodedata

import pytest
from jsonschema import Draft202012Validator

from knowledge.chunker import build_artifact, chunk_sources, semantic_units, validate_artifact
from knowledge.chunking import POLICY, PROFILE, digest, materialize, safe_boundaries, split_body
from knowledge.chunk_models import ChunkArtifact
from knowledge.manifest import normalize_sources
from knowledge.normalize import canonical_json
from knowledge.schema_chunks import schemas
from knowledge.tokenizer import ARTIFACT, BLOB, IDENTITY, LocalTokenizer, SHA256, SIZE, verify_bytes
from knowledge.validation import SourceError
from conftest import ROOT
from test_packaging import uv_command


@pytest.fixture(scope="module")
def tokenizer():
    return LocalTokenizer()


@pytest.fixture
def documents(fixture_root):
    return normalize_sources(fixture_root)


@pytest.fixture
def artifact(documents, tokenizer):
    return build_artifact(documents, tokenizer)


def test_approved_lock_and_host_selection():
    lock = tomllib.loads((ROOT / 'services/knowledge/uv.lock').read_text())
    packages = {p['name']: p for p in lock['package']}
    entry = packages['httpx2-jsfetch']
    assert entry['version'] == '1.0' and not entry.get('dependencies')
    assert {'name': 'httpx2-jsfetch', 'marker': "sys_platform == 'emscripten'"} in packages['httpx2']['dependencies']
    assert not any(d.metadata['Name'].lower().replace('_', '-') == 'httpx2-jsfetch' for d in importlib.metadata.distributions())
    assert importlib.metadata.version('tokenizers') == '0.23.3'
    assert importlib.metadata.version('packaging') == '26.3'
    assert importlib.metadata.version('typing-extensions') == '4.16.0'


def test_artifact_and_sdk_operation_equivalence(tokenizer):
    from tokenizers import Tokenizer
    raw = ARTIFACT.read_bytes()
    verify_bytes(raw)
    assert len(raw) == SIZE and hashlib.sha256(raw).hexdigest() == SHA256
    assert hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest() == BLOB
    configuration = json.loads(raw)
    assert configuration['truncation'] is configuration['padding'] is None
    # Same reviewed SDK operations, without installing/importing the Voyage SDK.
    reference = Tokenizer.from_file(str(ARTIFACT))
    reference.no_truncation()
    texts = ['Café português italiano English', 'Cafe\u0301 👩🏽\u200d💻 🇧🇷', 'a ' * 1000]
    assert [e.ids for e in reference.encode_batch(texts)] == [tokenizer.encoder.encode(t, add_special_tokens=True).ids for t in texts]
    assert tokenizer.encoder.num_special_tokens_to_add(False) == 0
    assert tokenizer.count('a ' * 1000) == 1001


@pytest.mark.parametrize('mode', ['missing', 'corrupt', 'incompatible', 'symlink'])
def test_tokenizer_fails_closed(tmp_path, mode):
    path = tmp_path / 'tokenizer.json'
    if mode in ('corrupt', 'incompatible'):
        path.write_text('PRIVATE-SENTINEL' if mode == 'corrupt' else '{}')
    elif mode == 'symlink':
        path.symlink_to(ARTIFACT)
    with pytest.raises(SourceError) as error:
        LocalTokenizer(path)
    assert 'PRIVATE-SENTINEL' not in str(error.value)
    assert str(tmp_path) not in str(error.value)


@pytest.mark.parametrize('target', [350, 600, 800])
def test_exact_token_boundaries(tokenizer, target):
    # An empty attribution object has five framing tokens for this pinned tokenizer.
    prefix = tokenizer.count(materialize({}, ''))
    body = 'a ' * (target - prefix - 1) + 'a'
    # Find the exact requested boundary from actual encoding, never an estimate.
    while tokenizer.count(materialize({}, body)) < target:
        body += ' a'
    assert tokenizer.count(materialize({}, body)) == target
    parts = split_body(body, {}, tokenizer)
    assert ''.join(parts) == body
    assert all(tokenizer.count(materialize({}, p)) <= 800 for p in parts)


@pytest.mark.parametrize('body', [
    ('Café português, italiano, English.\n\n' * 400),
    ('- item Café\n  - child italiano\n' * 200),
    ('https://example.test/' + 'path' * 1700),
    ('```python\n' + 'print("Café")\n' * 500 + '```'),
    ('abcdefghijk' * 1700),
    ('Cafe\u0301 👩🏽\u200d💻 🇧🇷 ' * 500),
    ('x\u0301\u0308 ' * 700),
])
def test_lossless_oversized_splitting(tokenizer, body):
    att = {'source': 'synthetic'}
    parts = split_body(body, att, tokenizer)
    assert len(parts) > 1 and ''.join(parts) == body
    assert all(tokenizer.count(materialize(att, p)) <= 800 for p in parts)
    end = 0
    boundaries = set(safe_boundaries(body))
    for part in parts:
        end += len(part)
        assert end in boundaries
        assert part and not unicodedata.category(part[0]).startswith('M')


def test_oversized_attribution_and_indivisible_cluster(tokenizer):
    with pytest.raises(SourceError):
        split_body('body', {'source': 'word ' * 1000}, tokenizer)
    with pytest.raises(SourceError):
        split_body('x' + '\u0301' * 2000, {}, tokenizer)


def test_real_sources_modules_and_no_projection_duplication(accepted_corpus):
    documents = normalize_sources(accepted_corpus)
    output = chunk_sources(accepted_corpus)
    assert len(output['documents']) == 2
    course = documents[1]['document']
    syllabus = [c for c in output['chunks'] if c['source_type'] == 'course' and 'module_id' in c['attribution'] and c['evidence_kind'] == 'syllabus']
    assert [c['attribution']['module_id'] for c in syllabus] == [m['id'] for m in course['modules']]
    assert len(syllabus) == 8
    assert not any(c['evidence_kind'] in ('exercise', 'course_note') for c in output['chunks'])
    for envelope in documents:
        for key, _, _, body, _, _, _ in semantic_units(envelope):
            assert ''.join(c['body'] for c in output['chunks'] if c['unit_key'] == key) == body
    employers = [c for c in output['chunks'] if c['evidence_kind'] == 'employment']
    assert [c['section_id'] for c in employers] == [e['id'] for e in documents[0]['document']['experiences']]
    assert all(c['citation']['anchor'] == c['section_id'] for c in employers)
    assert max(c['token_count'] for c in output['chunks']) <= 800


def test_existing_normalization_bytes(accepted_corpus):
    raw = canonical_json(normalize_sources(accepted_corpus)) + '\n'
    assert hashlib.sha256(raw.encode()).hexdigest() == '7db665fd3e127ecf4f8e37eed5bff3250aaf154164b7993f916ecdcbe36f5e4c'
    chunk_sources(accepted_corpus)
    assert canonical_json(normalize_sources(accepted_corpus)) + '\n' == raw


def test_schema_and_cross_runtime(artifact, documents, tokenizer, ts_reference):
    assert validate_artifact(artifact, documents, tokenizer) == artifact
    mapping = dict(schemas())
    for name, schema in mapping.items():
        Draft202012Validator.check_schema(schema)
        assert json.loads((ROOT / f'contracts/{name}.schema.json').read_text()) == schema
    Draft202012Validator(mapping['chunk-artifact']).validate(artifact)
    for c in artifact['chunks']:
        Draft202012Validator(mapping['chunk']).validate(c)
    for g in artifact['groups']:
        Draft202012Validator(mapping['context-group']).validate(g)
    # Synthetic fixture output only; production TS serializer remains unchanged.
    result = ts_reference([{'kind': 'canonical', 'value': artifact}])[0]
    assert result['ok'] and result['value'] == canonical_json(artifact)
    assert hashlib.sha256(result['value'].encode()).hexdigest() == hashlib.sha256(canonical_json(artifact).encode()).hexdigest()
    assert digest('known-answer-v1', {'z': [None, True, 1], 'é': 'Cafe\u0301\r\n'}) == 'c43bf0485102443ed4aca6c961218ccced31b0710ba5bb57946558c0eb1cf3c1'


@pytest.mark.parametrize('field', ['content', 'body', 'content_hash', 'embedding_input_hash', 'context_group_hash',
                                 'token_count', 'citation', 'document_revision', 'provenance', 'attribution', 'chunk_key', 'unknown'])
def test_chunk_tampering_rejected(artifact, documents, tokenizer, field):
    changed = copy.deepcopy(artifact)
    c = changed['chunks'][0]
    if field == 'token_count': c[field] += 1
    elif field == 'citation': c[field]['anchor'] = 'missing-anchor'
    elif field == 'provenance': c[field]['normalized_refs'] = ['/wrong']
    elif field == 'attribution': c[field]['section_title'] = 'wrong'
    else: c[field] = 'tampered'
    with pytest.raises(SourceError): validate_artifact(changed, documents, tokenizer)


@pytest.mark.parametrize('mutation', ['insert', 'delete', 'reorder', 'member', 'attribution', 'tokenizer', 'preprocessing'])
def test_context_group_invalidation(monkeypatch, documents, tokenizer, mutation):
    from knowledge import chunker
    original_units = list(semantic_units(documents[1]))
    module_group = next(u[1] for u in original_units if '/module/' in u[1])
    before = build_artifact(documents, tokenizer)
    units = [list(u) for u in original_units]
    positions = [i for i,u in enumerate(units) if u[1] == module_group]
    first, second = positions[:2]
    if mutation == 'insert':
        extra = copy.deepcopy(units[first]);extra[0] += '/extra';extra[3] += '\nExtra synthetic topic.';units.insert(second, extra)
    elif mutation == 'delete': del units[first]
    elif mutation == 'reorder': units[first],units[second] = units[second],units[first]
    elif mutation == 'member': units[first][3] += '\nChanged synthetic topic.'
    elif mutation == 'attribution':
        units[first][4] = dict(units[first][4], module_title='Changed synthetic title')
    elif mutation == 'tokenizer': monkeypatch.setattr(tokenizer, 'fingerprint', 'a' * 64)
    elif mutation == 'preprocessing': monkeypatch.setattr(chunker, 'preprocessing_fingerprint', lambda: 'b' * 64)
    real = chunker.semantic_units
    monkeypatch.setattr(chunker, 'semantic_units', lambda d: iter(units) if d['source']['source_type']=='course' else real(d))
    after = build_artifact(documents, tokenizer)
    a = {c['chunk_key']: c for c in before['chunks']};b = {c['chunk_key']: c for c in after['chunks']}
    for key in a.keys() & b.keys():
        changed = a[key]['embedding_input_hash'] != b[key]['embedding_input_hash']
        assert changed == (mutation in ('tokenizer','preprocessing') or a[key]['group_key'] == module_group)


def test_semantic_keys_and_local_repartitioning(documents, tokenizer):
    before = build_artifact(documents, tokenizer)
    original = documents[0]['document']
    original['sections'][0]['markdown'] += '\nordinary edit'
    original['sections'][0]['plainText'] += '\nordinary edit'
    from knowledge.normalize import content_hash
    payload = {k:v for k,v in original.items() if k!='contentHash'}
    original['contentHash'] = documents[0]['contentHash'] = content_hash(payload)
    after = build_artifact(documents, tokenizer)
    assert [c['chunk_key'] for c in before['chunks']] == [c['chunk_key'] for c in after['chunks']]
    assert before['documents'][0]['document_revision'] != after['documents'][0]['document_revision']
    a,b = before['chunks'],after['chunks']
    assert all(x['embedding_input_hash']==y['embedding_input_hash'] for x,y in zip(a[1:],b[1:]))
    text = 'word ' * 2500
    parts = split_body(text, {}, tokenizer)
    changed = split_body('inserted ' * 1000 + text, {}, tokenizer)
    assert len(changed)>len(parts)
    assert ''.join(changed)=='inserted ' * 1000 + text


@pytest.mark.parametrize('mutation', ['duplicate', 'missing', 'order', 'source', 'group_hash', 'profile'])
def test_group_and_artifact_tampering(artifact, documents, tokenizer, mutation):
    x=copy.deepcopy(artifact)
    if mutation=='duplicate': x['chunks'].append(x['chunks'][0])
    elif mutation=='missing': x['chunks'].pop()
    elif mutation=='order': x['groups'][0]['ordered_chunk_keys'].reverse();x['groups'][0]['ordered_chunk_keys'].append('missing')
    elif mutation=='source': x['groups'][0]['source_id']='wrong'
    elif mutation=='group_hash': x['groups'][0]['context_group_hash']='a'*64
    else: x['requested_embedding_profile']['dimensions']=512
    with pytest.raises(SourceError):validate_artifact(x, documents, tokenizer)


@pytest.mark.parametrize('field,value', [('status','draft'),('status','revoked'),('visibility','private')])
def test_chunk_publication_filter(fixture_root, field, value):
    path=fixture_root/'content/sources.yaml';original='approved' if field=='status' else 'public'
    path.write_text(path.read_text().replace(f'{field}: {original}', f'{field}: {value}',1))
    x=chunk_sources(fixture_root)
    assert [d['source_id'] for d in x['documents']]==['course-synthetic']
    assert all(c['source_id']=='course-synthetic' for c in x['chunks'])


def test_cli_and_offline():
    first=uv_command('-m','knowledge.cli','chunk');second=uv_command('-m','knowledge.cli','chunk')
    assert first.returncode==second.returncode==0
    assert first.stdout==second.stdout and first.stdout.endswith('\n') and not first.stderr
    deny=uv_command('-I','-c',"""
import runpy,sys
sys.addaudithook(lambda event,args: (_ for _ in ()).throw(RuntimeError('NETWORK')) if event.startswith('socket.') else None)
sys.argv=['knowledge.cli','chunk']
runpy.run_module('knowledge.cli',run_name='__main__')
""")
    assert deny.returncode==0 and deny.stdout==first.stdout


def test_cli_later_failure_has_no_partial_output(fixture_root):
    path=fixture_root/'content/courses/synthetic-course.md'
    path.write_text(path.read_text().replace('title: Synthetic course fixture','phone: PRIVATE-CHUNK-SENTINEL'))
    result=uv_command('-m','knowledge.cli','chunk','--root',str(fixture_root))
    assert result.returncode==1 and result.stdout==''
    assert 'PRIVATE-CHUNK-SENTINEL' not in result.stderr and 'Traceback' not in result.stderr


def test_cli_tokenizer_missing(monkeypatch, capsys):
    from knowledge import chunker,cli
    monkeypatch.setattr(chunker, 'LocalTokenizer', lambda: LocalTokenizer(Path('/nonexistent/tokenizer.json')))
    assert cli.main(['chunk'])==1
    captured=capsys.readouterr()
    assert captured.out=='' and 'tokenizer' in captured.err and '/nonexistent' not in captured.err


def test_genuine_exercises_remain_distinct_and_citable(fixture_root):
    path = fixture_root / 'content/courses/synthetic-course.md'
    text = path.read_text().replace('learningStatus: planned', 'learningStatus: in_progress').replace('status: not_started', 'status: in_progress')
    text = text.replace('[]', '- id: synthetic-exercise\n  moduleId: module-example\n  description: Independently completed synthetic exercise\n  completionConfirmed: true\n  completedAt: 2026-10-18\n  evidenceUrl: https://example.test/evidence')
    path.write_text(text)
    x = chunk_sources(fixture_root)
    members = [c for c in x['chunks'] if c['group_key'] == 'course-synthetic/module/module-example']
    assert [c['evidence_kind'] for c in members] == ['syllabus', 'learning_progress', 'exercise']
    exercise = members[-1]
    assert exercise['citation'] == {'kind': 'course', 'anchor': 'exercises', 'course_slug': 'synthetic-course'}
    assert exercise['attribution']['exercise']['evidenceUrl'] == 'https://example.test/evidence'
    assert exercise['attribution']['module_status'] == 'in_progress'
    assert all(c['evidence_kind'] != 'employment' for c in members)


def test_oversized_real_adapter_to_artifact(fixture_root):
    path = fixture_root / 'content/cv.md'
    body = 'Café is a synthetic topic.\n\n' * 600
    path.write_text(path.read_text().replace('This is a synthetic fixture, not an owner biography. Café.', body))
    documents = normalize_sources(fixture_root)
    expected = documents[0]['document']['sections'][0]['markdown']
    x = chunk_sources(fixture_root)
    chunks = [c for c in x['chunks'] if c['section_id'] == 'summary']
    assert len(chunks) > 1
    assert ''.join(c['body'] for c in chunks) == expected
    assert all(c['token_count'] <= 800 for c in chunks)


@pytest.mark.parametrize('case', ['missing', 'traversal', 'symlink', 'duplicate'])
def test_chunk_manifest_failures(fixture_root, case):
    manifest = fixture_root / 'content/sources.yaml'
    path = fixture_root / 'content/courses/synthetic-course.md'
    if case == 'missing': path.unlink()
    elif case == 'traversal': manifest.write_text(manifest.read_text().replace('content/cv.md', '../private.md'))
    elif case == 'symlink':
        target = fixture_root / 'actual.md';path.rename(target);path.symlink_to(target)
    else: manifest.write_text(manifest.read_text().replace('id: course-synthetic', 'id: canonical-cv'))
    result = uv_command('-m', 'knowledge.cli', 'chunk', '--root', str(fixture_root))
    assert result.returncode == 1 and result.stdout == ''
    assert 'Traceback' not in result.stderr


def test_template_and_unregistered_never_read(fixture_root):
    for name in ('_template.md', 'unregistered.md'):
        (fixture_root / 'content/courses' / name).write_text('PRIVATE-UNREGISTERED-SENTINEL')
    output = chunk_sources(fixture_root)
    assert 'PRIVATE-UNREGISTERED-SENTINEL' not in canonical_json(output)


def test_citations_match_real_rendering_contract():
    documents = {e['source']['id']: e['document'] for e in normalize_sources(ROOT)}
    x = chunk_sources(ROOT)
    anchors = {}
    for source_id, document in documents.items():
        if 'experiences' in document:
            anchors[source_id] = (
                {'summary', 'skills', 'experience', 'education', 'languages'}
                | {entry['id'] for entry in document['experiences'] + document['skills']}
                | {section['id'] for section in document['sections'] if section['id'].startswith('education-')}
            )
        elif 'modules' in document:
            routes = {'overview', 'syllabus', 'progress'} | {module['id'] for module in document['modules']}
            if document['exercises']:
                routes.add('exercises')
            if any(section['id'] == 'notes' and section['markdown'].strip() for section in document['sections']):
                routes.add('notes')
            anchors[source_id] = routes
        else:
            anchors[source_id] = {section['id'] for section in document['sections']
                                  if section['id'] in document['meta']['claims']}
    for c in x['chunks']:
        assert c['citation']['anchor'] in anchors[c['source_id']]
    # Assert known renderers still establish these IDs without adding React work.
    assert 'id={item.id}' in (ROOT/'components/cv/Experience.tsx').read_text()
    assert 'id={module.id}' in (ROOT/'components/courses/CoursePages.tsx').read_text()
    assert 'id={section.id}' in (ROOT/'components/projects/Projects.tsx').read_text()


def test_group_budget_fails_visible(monkeypatch, documents, tokenizer):
    monkeypatch.setitem(POLICY, 'max_group_text_tokens', 1)
    with pytest.raises(SourceError, match='planned input budget'):
        build_artifact(documents, tokenizer)


@pytest.mark.parametrize('cluster', ['e\u0301', '👩🏽\u200d💻', '🇧🇷', 'क्\u200dष', 'क्ष', '\u1100\u1161\u11a8'])
def test_conservative_cluster_boundaries(cluster):
    assert not (set(safe_boundaries(cluster)) & set(range(1,len(cluster))))


def test_split_whitespace_tail(tokenizer):
    body = 'x ' * 2000 + ' \n\n'
    pieces = split_body(body, {}, tokenizer)
    assert ''.join(pieces) == body
    assert all(p.strip() for p in pieces)


def test_explicit_employment_subsection_is_not_duplicated(fixture_root):
    path=fixture_root/'content/cv.md'
    path.write_text(path.read_text().replace('#### Example achievements','#### Example achievements {#experience-example-achievements}'))
    x=chunk_sources(fixture_root)
    employment=[c for c in x['chunks'] if c['evidence_kind']=='employment']
    assert len(employment)==1 and 'experience-example-achievements' in employment[0]['body']
    assert not any(c['section_id']=='experience-example-achievements' for c in x['chunks'])
    assert employment[0]['citation']['anchor']=='experience-example'


def test_nonrendered_cv_subsection_cannot_borrow_unrelated_anchor(fixture_root):
    path=fixture_root/'content/cv.md'
    path.write_text(path.read_text().replace('Synthetic skill A, synthetic skill B.', 'Synthetic skill A.\n\n#### Detail {#skills-example-detail}\n\nUnrendered synthetic detail.'))
    with pytest.raises(SourceError, match='rendered citation anchor'):
        chunk_sources(fixture_root)


@pytest.fixture
def b01_root(fixture_root):
    path = fixture_root / 'content/cv.md'
    source = path.read_text().replace('role: Synthetic Role', 'role: ' + 'word ' * 620)
    old = 'Synthetic employment description for testing only.\n\n#### Example achievements\n\n- Synthetic example, not a real achievement.'
    assert old in source
    path.write_text(source.replace(old, 'z' * 1200))
    return fixture_root


def test_b01_long_attribution_lossless_partition(b01_root, tokenizer):
    documents = normalize_sources(b01_root)
    unit = next(u for u in semantic_units(documents[0]) if u[4]['evidence_kind'] == 'employment')
    body, attribution = unit[3], unit[4]
    assert tokenizer.count(materialize(attribution, '')) == 682
    assert tokenizer.count(materialize(attribution, body[:100])) == 732
    # A necessary 601–800 fragment is accepted without altering attribution.
    assert split_body(body[:100], attribution, tokenizer) == [body[:100]]
    pieces = split_body(body, attribution, tokenizer)
    assert ''.join(pieces) == body
    assert all(600 < tokenizer.count(materialize(attribution, piece)) <= 800 for piece in pieces)
    output = chunk_sources(b01_root)
    chunks = [c for c in output['chunks'] if c['evidence_kind'] == 'employment']
    assert ''.join(c['body'] for c in chunks) == body
    assert all(c['attribution'] == attribution and c['token_count'] <= 800 for c in chunks)
    result = uv_command('-m', 'knowledge.cli', 'chunk', '--root', str(b01_root))
    assert result.returncode == 0 and not result.stderr
    assert json.loads(result.stdout) == output


@pytest.mark.parametrize('target', [599, 600, 601, 799, 800, 801])
def test_b01_hard_and_soft_boundaries(tokenizer, target):
    # Repeated z has a known exact count here; confirm rather than estimate it.
    body = 'z' * (2 * target - 4)
    while tokenizer.count(materialize({}, body)) < target:
        body += 'z'
    while tokenizer.count(materialize({}, body)) > target:
        body = body[:-1]
    assert tokenizer.count(materialize({}, body)) == target
    pieces = split_body(body, {}, tokenizer)
    assert ''.join(pieces) == body
    assert all(tokenizer.count(materialize({}, p)) <= 800 for p in pieces)
    if target <= 800:
        assert pieces == [body]
    else:
        assert len(pieces) > 1
        assert all(tokenizer.count(materialize({}, p)) <= 600 for p in pieces)


def test_b01_prefers_soft_target_when_feasible(tokenizer):
    attribution = {'source': 'synthetic'}
    body = 'word ' * 2000
    pieces = split_body(body, attribution, tokenizer)
    assert len(pieces) > 1 and ''.join(pieces) == body
    assert all(tokenizer.count(materialize(attribution, p)) <= 600 for p in pieces)


@pytest.mark.parametrize("empty_count", [10, 900])
def test_b01_nonmonotonic_search_checks_beyond_offset_hint(tokenizer, empty_count):
    # Controlled nonmonotonic counter tests search correctness, not model parity.
    # Real encoder offsets provide only a hint; the sole fitting prefix lies later.
    class NonmonotonicCounter:
        encoder = tokenizer.encoder
        def count(self, value):
            body = value.split('\n\n', 1)[1]
            return {'': empty_count, 'z' * 1000: 700, 'y' * 400: 100}.get(body, 900)
    counter = NonmonotonicCounter()
    body = 'z' * 1000 + 'y' * 400
    assert counter.encoder.encode(body).offsets[400][1] < 1000
    pieces = split_body(body, {}, counter)
    assert pieces == ['z' * 1000, 'y' * 400]
    assert all(counter.count(materialize({}, p)) <= 800 for p in pieces)


def test_b01_soft_failure_does_not_split_combining_sequence(tokenizer):
    from knowledge.chunk_models import CvAttribution
    attribution = {'source_id': 'synthetic-cv', 'source_type': 'cv', 'source_locale': 'en-US',
                   'section_title': 'Synthetic employment', 'evidence_kind': 'employment',
                   'employment': {'company': 'Synthetic Company', 'role': 'word ' * 620, 'start': '2024-02', 'end': 'Present'}}
    CvAttribution.model_validate(attribution)
    body = 'z\u0301/' * 150
    pieces = split_body(body, attribution, tokenizer)
    assert ''.join(pieces) == body
    assert all(not unicodedata.category(p[0]).startswith('M') for p in pieces)
    assert all(tokenizer.count(materialize(attribution, p)) <= 800 for p in pieces)
