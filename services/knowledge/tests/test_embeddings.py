"""Synthetic HTTP boundaries only; inherited socket-denial fixture stays enabled."""
import base64
import copy
import hashlib
import json
from pathlib import Path
import subprocess
from unittest.mock import Mock

import pytest
from jsonschema import Draft202012Validator
from pydantic import ValidationError

from knowledge.chunker import chunk_sources
from knowledge.embedding_http import HttpResponse, StandardHttpsTransport, _exchange, HOST, ENDPOINT
from knowledge.embedding_models import EmbeddingConfig, EmbeddingError, EmbeddingSpace, DocumentGroup, QueryEmbedding, Usage
from knowledge.embeddings import VoyageEmbeddingProvider, embed_approved_sources, space_fingerprint
from knowledge.normalize import canonical_json
from knowledge.schema_embeddings import schemas
from knowledge.tokenizer import LocalTokenizer
from knowledge.validation import SourceError

ROOT = Path(__file__).resolve().parents[3]


class SyntheticHttp:
    def __init__(self, mutate=None, status=200):
        self.calls = []
        self.mutate = mutate
        self.status = status
        self.text_vectors = {}

    def post(self, body, **limits):
        payload = json.loads(body)
        self.calls.append((payload, limits))
        groups = []
        for gi, texts in enumerate(payload['inputs']):
            members = []
            for ci, text in enumerate(texts):
                # Distinct stable synthetic vectors make cross-chunk swaps observable.
                value = float(int(hashlib.sha256(text.encode()).hexdigest()[:8], 16) / 2**32)
                vector = [value] * 1024
                self.text_vectors[text] = vector
                members.append({'index': ci, 'embedding': vector, 'text': text})
            groups.append({'index': gi, 'data': list(reversed(members))})
        raw = {'model': 'voyage-context-4', 'data': list(reversed(groups)), 'usage': {'total_tokens': 100}}
        if self.mutate:
            self.mutate(raw)
        return HttpResponse(self.status, json.dumps(raw).encode())


@pytest.fixture(scope='module')
def tokenizer():
    return LocalTokenizer()


@pytest.fixture
def provider(tokenizer):
    return VoyageEmbeddingProvider(transport=SyntheticHttp(), tokenizer=tokenizer)


def resolved(root):
    a = chunk_sources(root)
    by_key = {c['chunk_key']: c for c in a['chunks']}
    return [DocumentGroup(group_key=g['group_key'], context_group_hash=g['context_group_hash'],
                          chunks=[by_key[k] for k in g['ordered_chunk_keys']]) for g in a['groups']]


@pytest.mark.parametrize('change', [
    {'model': 'other'}, {'dimensions': 512}, {'provider': 'other'}, {'document_mode': 'query'},
    {'query_mode': 'document'}, {'output_dtype': 'int8'}, {'enable_auto_chunking': True},
    {'max_request_tokens': 32000}, {'max_request_tokens': 0}, {'max_request_groups': 101},
    {'max_request_chunks': 65}, {'timeout_seconds': 31}, {'max_response_bytes': 8388609},
    {'dimensions': '1024'}, {'dimensions': 1024.0}, {'enable_auto_chunking': 0}, {'unknown': 'PRIVATE-SENTINEL'},
])
def test_invalid_configuration_before_transport(tokenizer, change):
    http = SyntheticHttp()
    with pytest.raises(EmbeddingError, match='^embedding: invalid_configuration$'):
        VoyageEmbeddingProvider(change, transport=http, tokenizer=tokenizer)
    assert http.calls == []


def test_shared_space_golden_cross_runtime(provider, ts_reference):
    fixture = json.loads((ROOT / 'tests/fixtures/embeddings/space-v1.json').read_text())
    space = EmbeddingSpace.model_validate(fixture['space'])
    assert space_fingerprint(space) == fixture['fingerprint']
    text = canonical_json(space.model_dump())
    result = ts_reference([{'kind': 'canonical', 'value': space.model_dump()}])[0]
    assert result == {'ok': True, 'value': text}
    assert hashlib.sha256(canonical_json({'domain': 'embedding-space-v1', 'payload': space.model_dump()}).encode()).hexdigest() == fixture['fingerprint']
    assert provider.space.document_mode == 'document' and provider.space.query_mode == 'query'
    other = VoyageEmbeddingProvider({'max_request_tokens': 1000}, transport=SyntheticHttp(), tokenizer=provider.tokenizer)
    assert provider.fingerprint == other.fingerprint
    for field in ('tokenizer_fingerprint', 'preprocessing_fingerprint'):
        changed = space.model_copy(update={field: 'c' * 64})
        assert space_fingerprint(changed) != fixture['fingerprint']


def test_new_schemas_and_result_validation(provider, fixture_root):
    _, result = embed_approved_sources(fixture_root, provider)
    query = provider.embed_query('Synthetic query', query_id='synthetic-query')
    values = {'embedding-config': provider.config.model_dump(), 'embedding-space': provider.space.model_dump(),
              'document-embeddings': result.model_dump(), 'query-embedding': query.model_dump(exclude_unset=True)}
    for name, schema in schemas():
        Draft202012Validator.check_schema(schema)
        assert json.loads((ROOT / f'contracts/{name}.schema.json').read_text()) == schema
        Draft202012Validator(schema).validate(values[name])
    for value in (True, '1', float('nan'), float('inf')):
        with pytest.raises(ValidationError):
            QueryEmbedding(query_id='test', embedding_fingerprint=provider.fingerprint,
                           vector=[value] * 1024, usage=Usage(request_count=1, total_tokens=1, local_input_tokens=1))


def test_accepted_corpus_exact_mapping_and_preservation(provider, accepted_corpus):
    before = chunk_sources(accepted_corpus)
    raw = canonical_json(before) + '\n'
    assert hashlib.sha256(raw.encode()).hexdigest() == '9427f841dc2e17b3b3b32ebf5440c389058dda3cfd7bf4a69b6aa678683fbcd8'
    artifact, result = embed_approved_sources(accepted_corpus, provider)
    assert artifact == before
    assert len(artifact['chunks']) == len(result.chunks) == 33
    assert len(artifact['groups']) == 25
    expected = {c['chunk_key']: c for c in artifact['chunks']}
    assert len({v.chunk.chunk_key for v in result.chunks}) == 33
    for item in result.chunks:
        assert item.chunk.model_dump(exclude_unset=True) == expected[item.chunk.chunk_key]
        assert item.vector == provider.transport.text_vectors[item.chunk.content]
    submitted = [texts for payload, _ in provider.transport.calls for texts in payload['inputs']]
    assert submitted == [[expected[k]['content'] for k in g['ordered_chunk_keys']] for g in artifact['groups']]
    assert result.usage.local_input_tokens == 5744
    assert result.usage.request_count == 1 and result.usage.total_tokens == 100
    assert result.provider_verification == 'not-verified'
    query = provider.embed_query('Quali argomenti offre il corso?', query_id='query-it')
    assert query.embedding_fingerprint == result.embedding_fingerprint
    payload, limits = provider.transport.calls[-1]
    assert payload == {'inputs': [['Quali argomenti offre il corso?']], 'model': 'voyage-context-4',
                       'input_type': 'query', 'output_dimension': 1024, 'output_dtype': 'float', 'enable_auto_chunking': False}
    assert limits == {'timeout': 20, 'max_bytes': 8388608}
    assert canonical_json(chunk_sources(accepted_corpus)) + '\n' == raw


def test_batching_never_splits_group(tokenizer, fixture_root):
    http = SyntheticHttp()
    provider = VoyageEmbeddingProvider({'max_request_groups': 1}, transport=http, tokenizer=tokenizer)
    artifact, result = embed_approved_sources(fixture_root, provider)
    assert len(http.calls) == len(artifact['groups'])
    assert result.usage.total_tokens == 100 * len(http.calls)
    assert all(len(p['inputs']) == 1 for p, _ in http.calls)
    assert any(len(p['inputs'][0]) > 1 for p, _ in http.calls)


@pytest.mark.parametrize('limit', ['max_request_tokens', 'max_request_chunks'])
def test_oversized_late_group_fails_before_any_request(provider, fixture_root, limit):
    groups = resolved(fixture_root)
    groups.sort(key=lambda g: sum(c.token_count for c in g.chunks))
    if limit == 'max_request_tokens':
        bound = sum(c.token_count for c in groups[-1].chunks) - 1
    else:
        bound = 1
    p = VoyageEmbeddingProvider({limit: bound}, transport=provider.transport, tokenizer=provider.tokenizer)
    with pytest.raises(EmbeddingError, match='invalid_input'):
        p.embed_document_groups(groups)
    assert provider.transport.calls == []


@pytest.mark.parametrize('field', ['group_position', 'group_key', 'context_group_hash', 'token_count', 'tokenizer_fingerprint'])
def test_invalid_group_mapping_rejected(provider, fixture_root, field):
    groups = resolved(fixture_root)
    setattr(groups[0].chunks[0], field, 999 if field in ('token_count', 'group_position') else 'wrong')
    with pytest.raises(EmbeddingError, match='invalid_input'):
        provider.embed_document_groups(groups)
    assert not provider.transport.calls


def malformed(raw, case):
    group = raw['data'][0]
    member = group['data'][0]
    if case == 'wrong_model': raw['model'] = 'other'
    elif case == 'missing_model': del raw['model']
    elif case == 'missing_group': raw['data'].pop()
    elif case == 'extra_group': raw['data'].append(copy.deepcopy(group))
    elif case == 'duplicate_group': raw['data'][1] = copy.deepcopy(group)
    elif case == 'group_index': group['index'] = 1000
    elif case == 'boolean_index': group['index'] = True
    elif case == 'missing_chunk': group['data'].pop()
    elif case == 'extra_chunk': group['data'].append(copy.deepcopy(member))
    elif case == 'duplicate_chunk': group['data'][1] = copy.deepcopy(member)
    elif case == 'chunk_index': member['index'] = -1
    elif case == 'chunk_boolean': member['index'] = False
    elif case == 'wrong_text': member['text'] = 'PRIVATE-SENTINEL'
    elif case == 'short_vector': member['embedding'].pop()
    elif case == 'long_vector': member['embedding'].append(0)
    elif case == 'nan': member['embedding'][0] = float('nan')
    elif case == 'inf': member['embedding'][0] = float('inf')
    elif case == 'bool_vector': member['embedding'][0] = True
    elif case == 'text_vector': member['embedding'][0] = 'PRIVATE-SENTINEL'
    elif case == 'dict_vector': member['embedding'] = {}
    elif case == 'missing_usage': del raw['usage']
    elif case == 'negative_usage': raw['usage']['total_tokens'] = -1
    elif case == 'zero_usage': raw['usage']['total_tokens'] = 0
    elif case == 'boolean_usage': raw['usage']['total_tokens'] = True
    elif case == 'float_usage': raw['usage']['total_tokens'] = 1.2
    elif case == 'extra_usage': raw['usage']['secret'] = 'PRIVATE-SENTINEL'
    elif case == 'huge_usage': raw['usage']['total_tokens'] = 2**60


@pytest.mark.parametrize('case', ['wrong_model', 'missing_model', 'missing_group', 'extra_group', 'duplicate_group',
    'group_index', 'boolean_index', 'missing_chunk', 'extra_chunk', 'duplicate_chunk', 'chunk_index', 'chunk_boolean',
    'wrong_text', 'short_vector', 'long_vector', 'nan', 'inf', 'bool_vector', 'text_vector', 'dict_vector',
    'missing_usage', 'negative_usage', 'zero_usage', 'boolean_usage', 'float_usage', 'extra_usage', 'huge_usage'])
def test_malformed_response_all_or_nothing(tokenizer, fixture_root, case, caplog):
    # Put a two-member group first in reversed response order for duplicate checks.
    groups = sorted(resolved(fixture_root), key=lambda g: len(g.chunks))
    http = SyntheticHttp(lambda raw: malformed(raw, case))
    p = VoyageEmbeddingProvider(transport=http, tokenizer=tokenizer)
    with pytest.raises(EmbeddingError, match='^embedding: malformed_response$') as error:
        p.embed_document_groups(groups)
    assert len(http.calls) == 1
    assert 'PRIVATE-SENTINEL' not in str(error.value) + caplog.text


@pytest.mark.parametrize('status,category', [(401,'authentication'), (403,'authorization'), (402,'quota'),
    (429,'rate_limit'), (408,'timeout'), (504,'timeout'), (500,'transport'), (302,'transport'), (400,'transport')])
def test_http_status_no_retries(provider, status, category):
    provider.transport.status = status
    with pytest.raises(EmbeddingError, match=category):
        provider.embed_query('Synthetic query', query_id='test')
    assert len(provider.transport.calls) == 1


@pytest.mark.parametrize('body', [b'not json PRIVATE-SENTINEL', b'{}', b'[]', b'null',
    b'{"model":"voyage-context-4","model":"voyage-context-4"}', b'\xff'])
def test_invalid_json(provider, body):
    provider.transport.post = Mock(return_value=HttpResponse(200, body))
    with pytest.raises(EmbeddingError, match='malformed_response'):
        provider.embed_query('Synthetic query', query_id='test')
    assert provider.transport.post.call_count == 1


@pytest.mark.parametrize('exception,category', [(TimeoutError('PRIVATE-SENTINEL'),'timeout'), (OSError('PRIVATE-SENTINEL'),'transport')])
def test_transport_failures(provider, exception, category, caplog):
    provider.transport.post = Mock(side_effect=exception)
    with pytest.raises(EmbeddingError, match=category) as error:
        provider.embed_query('Synthetic query', query_id='test')
    assert 'PRIVATE-SENTINEL' not in str(error.value) + caplog.text
    assert provider.transport.post.call_count == 1


def test_oversized_and_quota(provider):
    provider.transport.post = Mock(return_value=HttpResponse(200, b'x' * (8388608 + 1)))
    with pytest.raises(EmbeddingError, match='response_too_large'):
        provider.embed_query('Synthetic query', query_id='test')
    provider.transport.post = Mock(return_value=HttpResponse(429, b'{"detail":{"code":"insufficient_quota"}}'))
    with pytest.raises(EmbeddingError, match='quota'):
        provider.embed_query('Synthetic query', query_id='test')


@pytest.mark.parametrize('text,identity', [('', 'test'), ('x'*801, 'test'), (True, 'test'), ('Synthetic', '../secret'), ('Synthetic', 'x'*65)])
def test_query_preflight(provider, text, identity):
    with pytest.raises(EmbeddingError, match='invalid_input'):
        provider.embed_query(text, query_id=identity)
    assert not provider.transport.calls


@pytest.mark.parametrize('state', ['draft', 'revoked', 'private', 'unregistered'])
def test_unauthorized_source_not_transmitted(provider, fixture_root, state):
    path = fixture_root / 'content/sources.yaml'
    text = path.read_text()
    if state == 'unregistered': text = text[:text.index('  - id: course-synthetic')]
    elif state == 'private': text = text.replace('    visibility: public', '    visibility: private')
    else: text = text.replace('    status: approved', f'    status: {state}')
    path.write_text(text)
    artifact, result = embed_approved_sources(fixture_root, provider)
    assert not any(c['source_type'] == 'course' for c in artifact['chunks'])
    assert not any('Synthetic Course' in text for p, _ in provider.transport.calls for group in p['inputs'] for text in group)
    assert all(c.chunk.review_status == 'approved' for c in result.chunks)


def test_private_contact_rejected_before_transmission(provider, fixture_root):
    path = fixture_root / 'content/cv.md'
    path.write_text(path.read_text().replace('name:', 'phone: "+1-202-555-0199"\nname:', 1))
    with pytest.raises(SourceError):
        embed_approved_sources(fixture_root, provider)
    assert not provider.transport.calls


def test_late_batch_failure_returns_no_partial_result(tokenizer, fixture_root):
    http = SyntheticHttp()
    original = http.post
    def fail_second(body, **kwargs):
        if http.calls:
            raise TimeoutError('PRIVATE-SENTINEL')
        return original(body, **kwargs)
    http.post = fail_second
    p = VoyageEmbeddingProvider({'max_request_groups': 1}, transport=http, tokenizer=tokenizer)
    with pytest.raises(EmbeddingError, match='timeout'):
        embed_approved_sources(fixture_root, p)


def test_live_transport_disabled_even_with_key(provider, monkeypatch):
    process = Mock(side_effect=AssertionError('Must not spawn'))
    monkeypatch.setattr(subprocess, 'Popen', process)
    provider.transport = StandardHttpsTransport(api_key='SYNTHETIC-SECRET')
    with pytest.raises(EmbeddingError, match='invalid_configuration'):
        provider.embed_query('Synthetic query', query_id='test')
    assert not process.called
    assert 'SYNTHETIC-SECRET' not in repr(provider.transport)


def test_https_worker_host_tls_no_proxy_redirect_and_size(monkeypatch):
    import knowledge.embedding_http as module
    response = Mock(status=302)
    response.read.return_value = b'{}'
    connection = Mock()
    connection.getresponse.return_value = response
    factory = Mock(return_value=connection)
    context = Mock()
    monkeypatch.setattr(module.http.client, 'HTTPSConnection', factory)
    monkeypatch.setattr(module.ssl, 'create_default_context', Mock(return_value=context))
    monkeypatch.setenv('HTTPS_PROXY', 'http://unapproved.invalid')
    request = {'key': 'SYNTHETIC-SECRET', 'body': base64.b64encode(b'{}').decode(), 'timeout': 2, 'max_bytes': 1024}
    result = _exchange(request)
    factory.assert_called_once_with(HOST, timeout=2, context=context)
    assert HOST == 'api.voyageai.com' and ENDPOINT == '/v1/contextualizedembeddings'
    assert connection.request.call_args.args[:2] == ('POST', ENDPOINT)
    assert result['status'] == 302 and connection.request.call_count == 1
    response.read.assert_called_once_with(1025)
    connection.close.assert_called_once()
    response.read.return_value = b'x'*1025
    assert _exchange(request) == {'error': 'response_too_large'}


def test_transport_process_deadline_kills_worker(monkeypatch):
    process = Mock()
    process.communicate.side_effect = [subprocess.TimeoutExpired('worker', 1), (b'', None)]
    process.poll.return_value = 0
    factory = Mock(return_value=process)
    monkeypatch.setattr(subprocess, 'Popen', factory)
    transport = StandardHttpsTransport(api_key='SYNTHETIC-SECRET', allow_live=True)
    with pytest.raises(EmbeddingError, match='timeout'):
        transport.post(b'{}', timeout=1, max_bytes=1024)
    process.kill.assert_called_once()
    args = factory.call_args.args[0]
    assert 'SYNTHETIC-SECRET' not in str(args)
    assert 'VOYAGE_API_KEY' not in factory.call_args.kwargs['env']


@pytest.mark.parametrize('limit', ['max_request_tokens', 'max_request_chunks'])
def test_successful_budget_batching_preserves_all_members(provider, fixture_root, limit):
    groups = resolved(fixture_root)
    sizes = [sum(c.token_count for c in g.chunks) for g in groups]
    bound = max(sizes) if limit == 'max_request_tokens' else max(len(g.chunks) for g in groups)
    p = VoyageEmbeddingProvider({limit: bound}, transport=provider.transport, tokenizer=provider.tokenizer)
    result = p.embed_document_groups(groups)
    assert result.usage.request_count > 1
    assert [v.chunk.chunk_key for v in result.chunks] == [c.chunk_key for g in groups for c in g.chunks]
    for payload, _ in provider.transport.calls:
        assert payload['input_type'] == 'document' and payload['enable_auto_chunking'] is False
        if limit == 'max_request_tokens':
            assert sum(provider.tokenizer.count(t) for g in payload['inputs'] for t in g) <= bound
        else:
            assert sum(len(g) for g in payload['inputs']) <= bound


@pytest.mark.parametrize('kind', ['group', 'chunk'])
def test_duplicate_input_identity_rejected(provider, fixture_root, kind):
    groups = resolved(fixture_root)
    if kind == 'group':
        groups.append(groups[0])
    else:
        groups[-1].chunks.append(groups[-1].chunks[0])
    with pytest.raises(EmbeddingError, match='invalid_input'):
        provider.embed_document_groups(groups)
    assert provider.transport.calls == []


def test_unregistered_proprietary_template_never_transmitted(provider, fixture_root):
    excluded = fixture_root / 'content/courses/_template.md'
    excluded.write_text('SYNTHETIC-PROPRIETARY-SENTINEL')
    _, result = embed_approved_sources(fixture_root, provider)
    sent = [t for p, _ in provider.transport.calls for g in p['inputs'] for t in g]
    assert set(sent) == {c.chunk.content for c in result.chunks}
    assert not any('SYNTHETIC-PROPRIETARY-SENTINEL' in text for text in sent)


def test_utf8_request_limit_preflight_before_any_send(provider):
    # Bypass only token counting with a controlled fake to isolate byte framing.
    # Real tokenizer counts remain exercised in every pipeline/budget test.
    provider.tokenizer = Mock(fingerprint=provider.space.tokenizer_fingerprint)
    provider.tokenizer.count.return_value = 1
    with pytest.raises(EmbeddingError, match='invalid_input'):
        provider._request([('test', ['x' * 524288])], 'document')
    assert provider.transport.calls == []


@pytest.mark.parametrize('key', [None, '', 'SYNTHETIC\nSECRET', 'x'*4097])
def test_invalid_transport_credentials_never_spawn(key, monkeypatch):
    factory = Mock(side_effect=AssertionError('Must not spawn'))
    monkeypatch.setattr(subprocess, 'Popen', factory)
    with pytest.raises(EmbeddingError, match='invalid_configuration'):
        StandardHttpsTransport(api_key=key, allow_live=True).post(b'{}', timeout=1, max_bytes=1024)
    assert not factory.called


@pytest.mark.parametrize('status,body', [(200,b'{}'), (302,b'{}')])
def test_parent_transport_success_uses_only_child_stdin(monkeypatch, status, body):
    process = Mock(returncode=0)
    process.communicate.return_value = (json.dumps({'status':status,'body':base64.b64encode(body).decode()}).encode(), None)
    process.poll.return_value = 0
    factory = Mock(return_value=process)
    monkeypatch.setattr(subprocess, 'Popen', factory)
    result = StandardHttpsTransport(api_key='SYNTHETIC-SECRET', allow_live=True).post(b'{}', timeout=1, max_bytes=1024)
    assert result == HttpResponse(status, body)
    request = json.loads(process.communicate.call_args.args[0])
    assert request['key'] == 'SYNTHETIC-SECRET'
    assert 'SYNTHETIC-SECRET' not in str(factory.call_args)


@pytest.mark.parametrize('exception,category', [(TimeoutError('SYNTHETIC-SECRET'),'timeout'), (OSError('SYNTHETIC-SECRET'),'transport')])
def test_child_network_errors_redacted(monkeypatch, exception, category):
    import knowledge.embedding_http as module
    monkeypatch.setattr(module.http.client, 'HTTPSConnection', Mock(side_effect=exception))
    assert _exchange({'timeout':1}) == {'error':category}


def test_empty_input_no_network_and_config_frozen(provider):
    result = provider.embed_document_groups([])
    assert result.chunks == [] and result.usage.request_count == 0
    assert provider.transport.calls == []
    with pytest.raises(ValidationError):
        provider.config.model = 'other'


def test_query_canonical_normalization_precedes_count_and_send(provider):
    query = 'Cafe\u0301\r\nSynthetic question'
    normalized = 'Café\nSynthetic question'
    result = provider.embed_query(query, query_id='query-normalized')
    assert provider.transport.calls[0][0]['inputs'] == [[normalized]]
    assert result.usage.local_input_tokens == provider.tokenizer.count(normalized)


def test_provider_import_without_credentials_or_network():
    import os
    import sys
    script = '''import socket, ssl

def denied(*args, **kwargs):
    raise AssertionError("Network forbidden")
socket.socket = denied
socket.create_connection = denied
import knowledge.embeddings
from knowledge.embedding_models import EmbeddingConfig
from knowledge.embedding_http import StandardHttpsTransport
assert EmbeddingConfig().dimensions == 1024
assert "redacted" in repr(StandardHttpsTransport())
print("offline import passed")
'''
    environment = {k:v for k,v in os.environ.items() if k not in {'VOYAGE_API_KEY', 'PYTHONPATH'}}
    result = subprocess.run([sys.executable, '-I', '-B', '-c', script], capture_output=True,
                            text=True, env=environment, timeout=10)
    assert result.returncode == 0 and result.stdout == 'offline import passed\n' and not result.stderr
