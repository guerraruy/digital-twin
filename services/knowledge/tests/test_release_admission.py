"""Focused editorial guard and disposable-database admission checks."""
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
import json
from unittest.mock import patch

import psycopg
import pytest

from knowledge import admission_cli as cli, local_profile as local
from knowledge.corpus_preparation import prepare_corpus
from knowledge.fake_embeddings import FakeTransport
from knowledge.normalize import content_hash
from knowledge.postgres_store import CommitOutcomeUnknown, PersistenceError, PostgresCorpusStore, vector_text
from knowledge.real_publication import StandardHttpsTransport
from knowledge.releases import IndexingError


TRANSLATIONS = dict(printTemplateVersion=4, locales=[dict(locale=locale, translationHash='b'*64,
                                                         pdfFingerprint='c'*64) for locale in cli.LOCALES])


def private(path, value):
    path.touch(mode=0o600)
    path.write_text(json.dumps(value))


def editorial(root, directory, source, *, synthetic=False):
    directory.mkdir(mode=0o700)
    manifest = root/'content/sources.yaml'
    courses = source != 'content/cv.md'
    content = dict(domain=f'{"course" if courses else "cv"}-editorial-candidate-v1',
                   canonicalJsonVersion=1, synthetic=synthetic, manifestSha256=cli.sha256(manifest.read_bytes()),
                   sourceSha256=cli.sha256((root/source).read_bytes()) if (root/source).exists() else None,
                   presentation={'presentation.txt': cli.sha256((root/'presentation.txt').read_bytes())})
    if courses:
        content.update(slug=(root/source).stem, cvPdfFingerprints={b['locale']: b['pdfFingerprint']
                                                                for b in TRANSLATIONS['locales']})
    else:
        content.update(printTemplateVersion=4, locales=[dict(locale=b['locale'], translationHash=b['translationHash'],
                                                            fallback=[]) for b in TRANSLATIONS['locales']])
    candidate_id = content_hash(content)
    private(directory/'candidate.json', dict(id=candidate_id, content=content))
    private(directory/'decision.json', dict(editorialApproval=dict(candidateId=candidate_id, evidence='Synthetic review'),
                                            releaseAuthorization=None))
    return candidate_id


def editorial_files(root):
    (root/'content/generated').mkdir()
    (root/'presentation.txt').write_text('Synthetic presentation')
    for locale in cli.LOCALES:
        (root/f'content/generated/cv.{locale}.json').write_text('{}')


def test_editorial_approval_and_material_drift(fixture_root, tmp_path, monkeypatch):
    editorial_files(fixture_root)
    monkeypatch.setattr(cli, 'translation_inputs', lambda root: TRANSLATIONS)
    directory = tmp_path/'owner'
    candidate = editorial(fixture_root, directory, 'content/cv.md')
    inputs = cli.editorial_inputs(fixture_root, directory, candidate, approved_for_release=False)
    with pytest.raises(IndexingError):
        cli.editorial_inputs(fixture_root, directory, candidate, approved_for_release=True)
    decisions = directory/'decision.json'
    value = json.loads(decisions.read_text())
    value['releaseAuthorization'] = dict(candidateId='0'*64, evidence='Different candidate')
    private(decisions, value)
    with pytest.raises(IndexingError):
        cli.editorial_inputs(fixture_root, directory, candidate, approved_for_release=True)
    with pytest.raises(IndexingError):
        inputs.check_current()
    value['releaseAuthorization']['candidateId'] = candidate
    private(decisions, value)
    inputs = cli.editorial_inputs(fixture_root, directory, candidate, approved_for_release=True)
    (fixture_root/'presentation.txt').write_text('Changed presentation')
    with pytest.raises(IndexingError):
        inputs.check_current()


def test_synthetic_candidate_cannot_be_authorized(fixture_root, tmp_path):
    editorial_files(fixture_root)
    directory = tmp_path/'owner'
    candidate = editorial(fixture_root, directory, 'content/cv.md', synthetic=True)
    with pytest.raises(IndexingError):
        cli.editorial_inputs(fixture_root, directory, candidate, approved_for_release=False)


def exercise_isolated(root, harness, workspace, initial):
    """Called by the authorized local harness after the isolated migrations."""
    editorial_files(root)
    fake = FakeTransport()
    receipt_hash = 'e'*64
    review_code = cli.admission_code_hashes()

    @contextmanager
    def connect(receipt, directory, guard, *, require_admission):
        assert require_admission
        guard()
        with local.host_indexer_connection(harness) as connection:
            yield connection

    def fields(scope):
        return dict(version=1, scope=f'M2-02-{scope}', target_receipt_sha256=receipt_hash, code_sha256=review_code,
                    expires_at=(datetime.now(timezone.utc)+timedelta(minutes=30)).isoformat())

    def authorize(label, source, attempt_id):
        directory = workspace/label
        candidate = editorial(root, directory, source)
        private(directory/'voyage.key', 'deterministic-fixture')
        private(directory/'review.json', dict(**fields('admission-review'), candidate_id=candidate))
        review = cli.run(root, directory/'review.json', 'admission-review')
        decisions = directory/'decision.json'
        value = json.loads(decisions.read_text())
        value['releaseAuthorization'] = dict(candidateId=candidate, evidence='Separate synthetic release authorization')
        private(decisions, value)
        authorization = directory/'admission.json'
        private(authorization, dict(**fields('admit'), attempt_id=attempt_id, binding=review['binding'],
                                    decision_sha256=cli.sha256(decisions.read_bytes()),
                                    max_input_tokens=review['workload']['input_tokens'],
                                    max_requests=review['workload']['requests'],
                                    max_cost_nanodollars=review['maximum_cost_nanodollars'],
                                    provider_processing_approved=True, expense_approved=True))
        return authorization, review

    def recovery(authorization):
        original = json.loads(authorization.read_text())
        access = authorization.with_name('recovery.json')
        private(access, dict(**fields('reconcile'), attempt_id=original['attempt_id'],
                             release_id=original['binding']['release_id'],
                             authorization_sha256=cli.sha256(authorization.read_bytes())))
        return access

    def retained(store, release):
        row = store.find_release(release.release_id)
        members = sorted(store.find_members(release.release_id), key=lambda member: member['source_id'])
        documents = [store.find_document(d.source.id, d.revision.document_revision) for d in release.manifest.documents]
        chunks = [store.find_chunks(d['id'], release.manifest.embedding_fingerprint) for d in documents]
        return row, members, documents, chunks

    manifest = root/'content/sources.yaml'
    course = root/'content/courses/synthetic-course.md'
    addition = root/'content/courses/second-course.md'
    addition.write_text(course.read_text().replace('course-synthetic', 'course-second').replace('synthetic-course', 'second-course'))
    original_manifest = manifest.read_text()
    complete_manifest = original_manifest + original_manifest[original_manifest.index('  - id: course-synthetic'):].replace(
        'course-synthetic', 'course-second').replace('synthetic-course', 'second-course')
    manifest.write_text(complete_manifest)

    with (patch.object(cli, 'PROJECT_ROOT', root), patch.object(cli, 'translation_inputs', return_value=TRANSLATIONS),
          patch.object(cli.hosted_database, 'read_receipt', return_value=(None, receipt_hash)),
          patch.object(cli.hosted_database, 'connect', connect), local.host_indexer_connection(harness) as observer):
        other = PostgresCorpusStore(observer)
        baseline = retained(other, initial)
        add_auth, review = authorize('addition', 'content/courses/second-course.md', '1'*64)
        release_id = review['binding']['release_id']
        request_hashes = []

        def post(self, body, **limits):
            request_hashes.append(cli.sha256(body))
            if len(request_hashes) == 1:
                assert 'course-second' not in other.source_authority()
                assert other.find_release(release_id) is None
                with pytest.raises(PersistenceError):
                    with other.admission_lock():
                        pytest.fail('A competing session entered admission')
                with pytest.raises(psycopg.errors.LockNotAvailable):
                    observer.execute("update public.sources set status='revoked' where id='course-synthetic'")
                other.verify_ready(initial)
            return fake.post(body, **limits)

        with patch.object(StandardHttpsTransport, 'post', post):
            original = json.loads(add_auth.read_text())
            altered = {**original, 'binding': {**original['binding'], 'workload_sha256': '0'*64}}
            private(add_auth, altered)
            with pytest.raises(IndexingError):
                cli.run(root, add_auth, 'admit')
            private(add_auth, original)
            assert not request_hashes and other.find_attempt('1'*64) is None

            transaction = psycopg.Connection.transaction
            finished = PostgresCorpusStore.finish_attempt
            lost = set()

            def finish(store, attempt_id, status):
                finished(store, attempt_id, status)
                if attempt_id == '1'*64 and status == 'ready':
                    lost.add(store.connection)

            @contextmanager
            def lose_acknowledgement(connection, *args, **kwargs):
                with transaction(connection, *args, **kwargs):
                    yield
                if connection in lost:
                    lost.remove(connection)
                    raise psycopg.OperationalError('Synthetic post-COMMIT disconnect')

            with (patch.object(PostgresCorpusStore, 'finish_attempt', finish),
                  patch.object(psycopg.Connection, 'transaction', lose_acknowledgement),
                  pytest.raises(CommitOutcomeUnknown) as error):
                cli.run(root, add_auth, 'admit')
            assert (error.value.attempt_id, error.value.release_id) == ('1'*64, release_id)
            assert request_hashes == review['workload']['request_sha256']
            attempt = other.find_attempt('1'*64)
            assert attempt['status'] == 'ready' and not attempt['read_back']
            reuse_auth, reuse_review = authorize('reuse', 'content/courses/second-course.md', '2'*64)
            assert reuse_review['workload']['requests'] == 0
            with pytest.raises(PersistenceError):
                cli.run(root, reuse_auth, 'admit')
            assert other.find_attempt('2'*64) is None

            access = recovery(add_auth)
            raw_access = json.loads(access.read_text())
            private(access, {**raw_access, 'authorization_sha256': '0'*64})
            with pytest.raises(IndexingError):
                cli.run(root, access, 'reconcile')
            private(access, raw_access)
            result = cli.run(root, access, 'reconcile')
            assert result == dict(status='ready', attempt_id='1'*64, **review['binding'])
            assert other.find_attempt('1'*64)['read_back']
            with pytest.raises(IndexingError):
                cli.run(root, add_auth, 'admit')
            added = prepare_corpus(root).release
            added_snapshot = retained(other, added)

            reused = cli.run(root, reuse_auth, 'admit')
            assert reused['reuse_ready'] and reused['release_id'] == release_id
            assert retained(other, added) == added_snapshot
            with pytest.raises(psycopg.errors.InsufficientPrivilege):
                observer.execute("update public.document_chunks set content='blocked' where id=%s",
                                 (baseline[3][0][0]['id'],))
            new_document = next(member['document_id'] for member in added_snapshot[1]
                                if member['source_id'] == 'course-second')
            with pytest.raises(psycopg.errors.InsufficientPrivilege):
                observer.execute('''insert into public.corpus_release_documents (corpus_release_id,document_id,source_id)
                    values (%s,%s,%s)''', (initial.release_id, new_document, 'course-second'))

            cv = root/'content/cv.md'
            original_cv = cv.read_text()
            cv.write_text(original_cv.replace('Café.', 'Synthetic correction. Café.'))
            correction, corrected_review = authorize('correction', 'content/cv.md', '3'*64)
            correction_id = corrected_review['binding']['release_id']
            corrected = prepare_corpus(root).release
            verify = PostgresCorpusStore.verify_ready

            def fail_before_commit(store, release):
                verify(store, release)
                if store.active:
                    assert other.find_release(release.release_id) is None
                    assert retained(other, added) == added_snapshot
                    other.verify_ready(added)
                    raise PersistenceError()

            with patch.object(PostgresCorpusStore, 'verify_ready', fail_before_commit), pytest.raises(PersistenceError):
                cli.run(root, correction, 'admit')
            assert other.find_release(correction_id) is None and not other.find_members(correction_id)
            assert other.find_document('canonical-cv', corrected.manifest.documents[0].revision.document_revision) is None
            stale, _ = authorize('stale-correction', 'content/cv.md', '4'*64)
            calls = len(request_hashes)
            with pytest.raises(PersistenceError):
                cli.run(root, stale, 'admit')
            assert len(request_hashes) == calls
            recovered = cli.run(root, recovery(correction), 'reconcile')
            assert recovered['status'] == 'not-admitted' and recovered['release_id'] == correction_id

            cv.write_text(original_cv)
            manifest.write_text(complete_manifest[:complete_manifest.index('  - id: course-second')])
            addition.unlink()
            withdrawal, withdrawal_review = authorize('withdrawal', 'content/courses/second-course.md', '5'*64)
            assert withdrawal_review['binding']['withdrawals'] == ['course-second']
            assert withdrawal_review['workload']['requests'] == 0

            def fail_withdrawal(store, release):
                if store.active:
                    assert other.source_authority()['course-second']['status'] == 'revoked'
                    raise PersistenceError()
                verify(store, release)

            with patch.object(PostgresCorpusStore, 'verify_ready', fail_withdrawal), pytest.raises(PersistenceError):
                cli.run(root, withdrawal, 'admit')
            assert cli.run(root, recovery(withdrawal), 'reconcile')['status'] == 'not-admitted'
            assert other.source_authority()['course-second']['status'] == 'revoked'
            retry, retry_review = authorize('withdrawal-retry', 'content/courses/second-course.md', '6'*64)
            assert retry_review['binding']['withdrawals'] == []
            ready = cli.run(root, retry, 'admit')
            assert ready['release_id'] == initial.release_id and ready['reuse_ready']
            assert other.last_admitted_attempt() == dict(id='6'*64, release_id=initial.release_id)
            with pytest.raises(psycopg.errors.CheckViolation):
                observer.execute("update public.sources set status='approved' where id='course-second'")
            cv.write_text(original_cv.replace('Café.', 'Synthetic correction. Café.'))
            addition.write_text(course.read_text().replace('course-synthetic', 'course-second').replace('synthetic-course', 'second-course'))
            manifest.write_text(complete_manifest)
            with pytest.raises(IndexingError):
                cli.run(root, stale, 'admit')
            assert len(request_hashes) == calls and retained(other, initial) == baseline and retained(other, added) == added_snapshot
            assert other.find_attempt('4'*64) is None

        fingerprint = added.manifest.embedding_fingerprint
        vec = vector_text([0.25]*1024)
        lookup = (f"select count(*) from public.retrieve_chunks('{vec}', '{release_id}', '{fingerprint}', 20, "
                  "'{\"source_id\":\"course-second\"}');")
        assert harness.sql('runtime', 'set role digital_twin_runtime; '+lookup) == '0'
        assert int(harness.sql('runtime', 'set role digital_twin_runtime; '+lookup.replace('course-second', 'course-synthetic'))) > 0
        harness.sql('runtime', 'set role digital_twin_runtime; select count(*) from public.corpus_admission_attempts;',
                    expected_state='42501')
        print(json.dumps(dict(assertions='passed', release_id=release_id, fingerprint=fingerprint,
                              added_documents=len(added_snapshot[1]), provider_requests=fake.request_count,
                              preserved_ready_snapshots=2, rolled_back_attempts=2, reconciled_commits=1,
                              zero_request_ready_reuse=True, durable_withdrawal=True)), flush=True)


def test_combined_decisions_and_pdf_bytes_are_bound(fixture_root, tmp_path, monkeypatch):
    editorial_files(fixture_root)
    monkeypatch.setattr(cli, 'translation_inputs', lambda root: TRANSLATIONS)
    paths = ('content/cv.md', 'content/courses/synthetic-course.md')
    members = []
    for index, path in enumerate(paths):
        member = tmp_path / f'member-{index}'
        editorial(fixture_root, member, path)
        members.append(cli.private_json(member / 'candidate.json')[0])
    directory = tmp_path / 'combined'
    directory.mkdir(mode=0o700)
    pdf_root = fixture_root / 'release/pdfs'
    pdf_root.mkdir(parents=True)
    pdfs = {}
    for locale in cli.LOCALES:
        name = f'cv-{locale}.pdf'
        (pdf_root / name).write_bytes(locale.encode())
        pdfs[locale] = dict(filename=name, artifactSha256=cli.sha256(locale.encode()))
    pdf = pdf_root / 'pdf-manifest.json'
    pdf.write_text(json.dumps(dict(locales=pdfs)))
    content = dict(domain='combined-editorial-candidate-v1', synthetic=False, canonicalJsonVersion=1,
                   members=members, manifestSha256=members[0]['content']['manifestSha256'],
                   cvPdfFingerprints={locale: 'c'*64 for locale in cli.LOCALES},
                   pdfManifestSha256=cli.sha256(pdf.read_bytes()))
    candidate = content_hash(content)
    private(directory / 'candidate.json', dict(id=candidate, content=content))
    decisions = dict(editorialApproval=dict(candidateId=candidate, evidence='Combined review'),
                     releaseAuthorization=dict(candidateId=members[0]['id'], evidence='Single source only'))
    private(directory / 'decision.json', decisions)
    with pytest.raises(IndexingError):
        cli.editorial_inputs(fixture_root, directory, candidate, approved_for_release=True)
    decisions['releaseAuthorization']['candidateId'] = candidate
    private(directory / 'decision.json', decisions)
    inputs = cli.editorial_inputs(fixture_root, directory, candidate, approved_for_release=True)
    assert inputs.reviewed_paths == paths
    (pdf_root / pdfs['it-IT']['filename']).write_bytes(b'different bytes')
    with pytest.raises(IndexingError):
        inputs.check_current()


def test_explicit_transition_keeps_old_release_and_restores_incremental_reuse(fixture_root, monkeypatch):
    from copy import deepcopy
    from knowledge import chunker, embeddings
    from knowledge.corpus_store import MemoryCorpusStore
    from knowledge.fake_embeddings import FakeEmbeddingProvider
    from knowledge.indexer import embed_preparation, persist_preparation, rehearse_index
    from knowledge.release_admission import plan_admission

    store = MemoryCorpusStore()
    monkeypatch.setattr(store, 'last_admitted_attempt', lambda: None, raising=False)
    monkeypatch.setattr(store, 'source_authority', lambda: {
        key: dict(source_path=value['path'], kind=value['source_type'], status=value['status'], visibility=value['visibility'])
        for key, value in store.sources.items()
    }, raising=False)
    monkeypatch.setattr(store, 'revision_authority', lambda: {}, raising=False)
    original = rehearse_index(fixture_root, store, FakeEmbeddingProvider())
    old_release = deepcopy(store.find_release(original['release_id']))
    old_members = deepcopy(store.find_members(original['release_id']))
    old_vectors = deepcopy(store.document_chunks)

    cv = fixture_root / 'content/cv.md'
    course = fixture_root / 'content/courses/synthetic-course.md'
    cv.write_text(cv.read_text().replace('Café.', 'Synthetic CV correction. Café.'))
    course.write_text(course.read_text().replace('## Syllabus', '## Revised syllabus'))
    monkeypatch.setattr(embeddings, 'preprocessing_fingerprint', lambda: 'a'*64)
    monkeypatch.setattr(chunker, 'preprocessing_fingerprint', lambda: 'a'*64)
    changed = prepare_corpus(fixture_root)
    provider = FakeEmbeddingProvider()
    paths = ('content/cv.md', 'content/courses/synthetic-course.md')
    with pytest.raises(IndexingError):
        plan_admission(changed, store, provider, candidate_id='b'*64, reviewed_paths=paths)
    with pytest.raises(IndexingError):
        plan_admission(changed, store, provider, candidate_id='b'*64, reviewed_paths=paths[:1],
                       allow_fingerprint_transition=True)
    plan = plan_admission(changed, store, provider, candidate_id='b'*64, reviewed_paths=paths,
                          allow_fingerprint_transition=True)
    assert plan.workload.summary['fingerprint_transition'] == {
        'previous': old_release['embedding_fingerprint'], 'target': provider.fingerprint,
    }
    assert plan.workload.summary['recompute_vectors'] == changed.release.manifest.counts.chunks
    assert not plan.workload.reused_vectors
    vectors, _ = embed_preparation(changed, provider, plan.workload)
    store.begin_release(changed.release)
    with store.preparation():
        persist_preparation(changed, store, vectors)
    from knowledge.releases import ReleaseManifest
    store.validate_complete(ReleaseManifest(release_id=old_release['id'], manifest=old_release['manifest']))
    assert store.find_release(original['release_id']) == old_release
    assert store.find_members(original['release_id']) == old_members
    assert all(store.document_chunks[key] == row for key, row in old_vectors.items())
    cv.write_text(cv.read_text().replace('Synthetic CV correction.', 'Second CV correction.'))
    subsequent = plan_admission(prepare_corpus(fixture_root), store, FakeEmbeddingProvider(),
                                candidate_id='c'*64, reviewed_paths=paths[:1])
    assert subsequent.workload.summary['recompute_vectors'] == 1
    assert subsequent.workload.summary['reusable_vectors'] > 0
    assert 'fingerprint_transition' not in subsequent.workload.summary


def test_paced_voyage_preserves_groups_and_checks_each_billable_reservation(monkeypatch, tmp_path):
    import hashlib
    import json
    from types import SimpleNamespace
    from knowledge import real_publication
    from knowledge.admission_cli import voyage_config
    from knowledge.embedding_http import HttpResponse
    from knowledge.embeddings import VoyageEmbeddingProvider

    default = VoyageEmbeddingProvider(voyage_config(False))
    paced = VoyageEmbeddingProvider(voyage_config(True))
    assert paced.fingerprint == default.fingerprint
    # Lower the fixture's test budget to a few words without changing the model.
    paced.config = paced.config.model_copy(update={'max_request_tokens': 8})
    groups = [('first', ['one two three', 'four five']), ('second', ['six seven eight nine'])]
    batches = paced._plan(groups)
    assert batches == [[groups[0]], [groups[1]]]
    bodies = [paced._request_body(batch, 'document') for batch in batches]

    current_time = [0]
    sent_at = []
    observed_guard = []
    monkeypatch.setattr(real_publication.time, 'monotonic', lambda: current_time[0])

    def advance(seconds):
        current_time[0] += seconds

    class Transport:
        def __init__(self, *, api_key, allow_live):
            assert allow_live is True and api_key == 'fixture'

        def post(self, body, **limits):
            sent_at.append(current_time[0])
            tokens = 5 if body == bodies[0] else 10_001
            return HttpResponse(200, json.dumps({'usage': {'total_tokens': tokens}}).encode())

    monkeypatch.setattr(real_publication.time, 'sleep', advance)
    monkeypatch.setattr(real_publication, 'StandardHttpsTransport', Transport)
    monkeypatch.setattr(real_publication.own, 'read_private', lambda path: b'fixture')
    transport = real_publication.ApprovedTransport(
        tmp_path, SimpleNamespace(check_current=lambda: None),
        dict(request_sha256=[hashlib.sha256(body).hexdigest() for body in bodies],
             voyage_pacing=dict(interval_seconds=65, billable_reservation_per_request=10_000)),
        lambda: observed_guard.append(current_time[0]),
    )

    transport.post(bodies[0])
    with pytest.raises(IndexingError):
        transport.post(bodies[1])
    with pytest.raises(IndexingError):
        transport.post(bodies[1])
    assert sent_at == [0, 65]
    assert observed_guard[:2] == sent_at


@pytest.mark.parametrize('status,delay,body,margin,expected_sends', [
    (429, 75, b'{}', 1, [0, 75]),
    (429, None, b'{}', 0, [0]),
    (429, 121, b'{}', 1, [0]),
    (429, -1, b'{}', 1, [0]),
    (429, None, b'{"detail":{"code":"quota_exceeded"}}', 1, [0]),
    (504, None, b'{}', 1, [0]),
])
def test_paced_voyage_retry_requires_a_reviewed_margin_and_rate_limit(
        monkeypatch, tmp_path, status, delay, body, margin, expected_sends):
    from hashlib import sha256
    from types import SimpleNamespace
    from knowledge import real_publication
    from knowledge.embedding_http import HttpResponse
    from knowledge.release_admission import workload_request_limits

    request = b'approved batch'
    clock = [0]
    sent = []
    guarded = []

    def advance(seconds):
        clock[0] += seconds

    class Transport:
        def __init__(self, *, api_key, allow_live):
            assert allow_live and api_key == 'fixture'

        def post(self, payload, **limits):
            assert payload == request
            sent.append(clock[0])
            return HttpResponse(status, body, delay)

    monkeypatch.setattr(real_publication.time, 'monotonic', lambda: clock[0])
    monkeypatch.setattr(real_publication.time, 'sleep', advance)
    monkeypatch.setattr(real_publication, 'StandardHttpsTransport', Transport)
    monkeypatch.setattr(real_publication.own, 'read_private', lambda path: b'fixture')
    plan = dict(requests=1, input_tokens=3, request_sha256=[sha256(request).hexdigest()],
                voyage_pacing=dict(interval_seconds=65, retry_requests=margin, batch_input_tokens=5200,
                                   billable_reservation_per_request=10000))
    assert workload_request_limits(plan) == (1 + margin, 3 + margin * 5200)
    transport = real_publication.ApprovedTransport(
        tmp_path, SimpleNamespace(check_current=lambda: None), plan, lambda: guarded.append(clock[0]))
    assert transport.post(request).status == status
    with pytest.raises(IndexingError):
        transport.post(request)
    assert sent == expected_sends
    assert guarded == [*expected_sends, expected_sends[-1]]
    assert transport.sent == len(expected_sends)
    assert transport.retried == len(expected_sends) - 1
