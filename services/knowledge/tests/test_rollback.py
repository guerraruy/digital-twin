"""One synthetic withdrawal and recovery scenario for the isolated SQL harness."""
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
import gzip
import io
import json
import tarfile
from unittest.mock import patch

import psycopg
import pytest

from knowledge import admission_cli as cli, local_profile as local
from knowledge.corpus_preparation import prepare_corpus
from knowledge.fake_embeddings import FakeTransport
from knowledge.postgres_store import PostgresCorpusStore, vector_text
from knowledge.real_publication import StandardHttpsTransport
from knowledge.releases import IndexingError
from test_release_admission import TRANSLATIONS, editorial, editorial_files, private


SOURCE_ID = 'course-synthetic'
SOURCE_PATH = 'content/courses/synthetic-course.md'


def artifact(directory, release, revision, html):
    directory.mkdir(mode=0o700)
    corpus = release.model_dump_json(exclude_unset=True).encode()
    pdfs = {}
    archive_path = directory/'prebuilt.tar.gz'
    with (gzip.GzipFile(archive_path, 'wb', mtime=0) as compressed,
          tarfile.open(fileobj=compressed, mode='w') as archive):
        def write(path, data):
            member = tarfile.TarInfo('.vercel/output/' + path)
            member.size = len(data)
            archive.addfile(member, io.BytesIO(data))

        write('functions/chat.func/content/generated/corpus-release.json', corpus)
        write('static/en-US/courses/synthetic-course.html', html.encode())
        for locale in cli.LOCALES:
            data = f'%PDF synthetic artifact bytes {locale}'.encode()
            name = f'ruy-guerra-cv-{locale}-{"a"*16}.pdf'
            write(f'static/cv/{name}', data)
            pdfs[locale] = dict(locale=locale, filename=name, url=f'/cv/{name}',
                                artifactSha256=cli.sha256(data), byteLength=len(data))
    archive_path.chmod(0o600)
    manifest = directory/'pdf-manifest.json'
    private(manifest, dict(locales=pdfs))
    receipt = directory/'release.json'
    private(receipt, dict(revision=revision, release_id=release.release_id, pdfs=pdfs,
                          embedding_fingerprint=release.manifest.embedding_fingerprint,
                          corpus_manifest_sha256=cli.sha256(corpus), pdf_manifest_sha256=cli.sha256(manifest.read_bytes()),
                          site_url='https://portfolio.example', supabase_url='https://fixture.supabase.co',
                          vercel_org_id='team_Fixture', vercel_project_id='prj_Fixture'))
    receipt_hash = cli.sha256(receipt.read_bytes())
    archive_hash = cli.sha256(archive_path.read_bytes())
    routes = ['', '/cv', '/cv/print', '/courses']
    if any(doc.source.id == SOURCE_ID for doc in release.manifest.documents):
        routes.append('/courses/synthetic-course')
    return dict(version=1, revision=revision, receipt_sha256=receipt_hash, artifact_sha256=archive_hash,
                html_routes=[f'/{locale}{route}' for locale in cli.LOCALES for route in routes],
                surfaces_reviewed=True, deployment_id=f'dpl_Fixture{revision[0]}',
                deployment_url='https://fixture-one.vercel.app', deployment_receipt_sha256=receipt_hash,
                deployment_artifact_sha256=archive_hash, vercel_org_id='team_Fixture', vercel_project_id='prj_Fixture',
                target='production', status='READY', action='promote', assigned_aliases=[],
                protected_hosts=['fixture-one.vercel.app', 'fixture.vercel.app'],
                deployment_verified=True, chat={'status': 'disabled', 'verified': True})


def exercise_isolated(root, harness, workspace, initial):
    editorial_files(root)
    fake = FakeTransport()
    code = cli.admission_code_hashes()
    receipt_hash = 'e'*64
    course = root/SOURCE_PATH
    original = course.read_text()
    clean = original.replace('Write an original concise overview.', 'Synthetic clean replacement.')

    @contextmanager
    def connect(receipt, directory, guard, *, require_admission):
        assert require_admission
        guard()
        with local.host_indexer_connection(harness) as connection:
            yield connection

    def fields(scope):
        return dict(version=1, scope=scope, code_sha256=code, target_receipt_sha256=receipt_hash,
                    expires_at=(datetime.now(timezone.utc)+timedelta(minutes=30)).isoformat())

    def authorize(label, attempt):
        directory = workspace/label
        candidate = editorial(root, directory, SOURCE_PATH)
        review_file = directory/'review.json'
        private(review_file, dict(**fields('M2-02-admission-review'), candidate_id=candidate))
        review = cli.run(root, review_file, 'admission-review')
        decisions = directory/'decision.json'
        value = json.loads(decisions.read_text())
        value['releaseAuthorization'] = dict(candidateId=candidate, evidence='Synthetic exact release authorization')
        private(decisions, value)
        authorization = directory/'admission.json'
        private(directory/'voyage.key', 'deterministic-fixture')
        private(authorization, dict(**fields('M2-02-admit'), attempt_id=attempt, binding=review['binding'],
                                    decision_sha256=cli.sha256(decisions.read_bytes()),
                                    max_input_tokens=review['workload']['input_tokens'],
                                    max_requests=review['workload']['requests'],
                                    max_cost_nanodollars=review['maximum_cost_nanodollars'],
                                    provider_processing_approved=True, expense_approved=True))
        return authorization

    def rollback(directory, inventory=None, **changes):
        evidence = directory/'rollback-inventory.json'
        if inventory is not None:
            private(evidence, {**inventory, **changes, 'observed_at': datetime.now(timezone.utc).isoformat()})
        access = directory/'rollback-access.json'
        private(access, dict(**fields('M2-03-rollback-check'),
                             inventory_sha256=cli.sha256(evidence.read_bytes()) if inventory else None))
        return cli.run(root, access, 'rollback-check')

    def withdraw(directory, kind, expected, nonce):
        path = directory/'withdraw.json'
        private(path, dict(**fields('M2-03-withdraw'), kind=kind, source_id=SOURCE_ID,
                           expected_withdrawal_id=expected, withdrawal_id=nonce, withdrawal_approved=True))
        return cli.run(root, path, 'withdraw')

    def retrieve(release, source_id):
        query = vector_text([0.25]*1024)
        request = (f"select count(*) from public.retrieve_chunks('{query}', '{release.release_id}', "
                   f"'{release.manifest.embedding_fingerprint}', 20, '{json.dumps({'source_id': source_id})}');")
        return int(harness.sql('runtime', 'set role digital_twin_runtime; '+request))

    def retained(store, release):
        return (store.find_members(release.release_id), store.find_release(release.release_id), [
            (row, store.find_chunks(row['id'], release.manifest.embedding_fingerprint))
            for doc in release.manifest.documents
            if (row := store.find_document(doc.source.id, doc.revision.document_revision))
        ])

    def post(self, body, **limits):
        return fake.post(body, **limits)

    with (patch.object(cli, 'PROJECT_ROOT', root), patch.object(cli, 'translation_inputs', return_value=TRANSLATIONS),
          patch.object(cli.hosted_database, 'read_receipt', return_value=(None, receipt_hash)),
          patch.object(cli.hosted_database, 'connect', connect), patch.object(StandardHttpsTransport, 'post', post),
          local.host_indexer_connection(harness) as observer):
        store = PostgresCorpusStore(observer)
        original_artifact = workspace/'old-artifact'
        old = artifact(original_artifact, initial, 'a'*40, 'Write an original concise overview.')
        old.update(action='keep-current', assigned_aliases=['portfolio.example'])
        initial_authority = rollback(original_artifact)['authority_sha256']
        old['authority_sha256'] = initial_authority
        baseline = retained(store, initial)
        assert retrieve(initial, SOURCE_ID) > 0
        assert rollback(original_artifact, old)['status'] == 'eligible'

        course.write_text(clean)
        ordinary = authorize('ordinary', '1'*64)
        replacement = prepare_corpus(root).release
        verify = PostgresCorpusStore.verify_ready

        def fail_preparation(store, release):
            verify(store, release)
            if store.active:
                raise IndexingError()

        with patch.object(PostgresCorpusStore, 'verify_ready', fail_preparation), pytest.raises(IndexingError):
            cli.run(root, ordinary, 'admit')
        assert store.find_release(replacement.release_id) is None
        assert retrieve(initial, SOURCE_ID) > 0 and retained(store, initial) == baseline
        assert rollback(original_artifact, old)['status'] == 'eligible'
        stale = authorize('stale', '2'*64)

        # A disclosure withdrawal does not wait for a failed attempt to reconcile.
        withdrawal = withdraw(original_artifact, 'revision', None, '3'*64)
        assert withdrawal['authority_sha256'] != initial_authority
        assert retrieve(initial, SOURCE_ID) == 0 and retrieve(initial, 'canonical-cv') > 0
        harness.sql('runtime', 'set role digital_twin_runtime; select count(*) from public.source_revision_authority;',
                    expected_state='42501')
        with pytest.raises(IndexingError):
            rollback(original_artifact, old)
        with pytest.raises(IndexingError):
            rollback(original_artifact, old, authority_sha256=withdrawal['authority_sha256'])

        recovery = ordinary.with_name('recovery.json')
        private(recovery, dict(**fields('M2-02-reconcile'), release_id=replacement.release_id, attempt_id='1'*64,
                               authorization_sha256=cli.sha256(ordinary.read_bytes())))
        assert cli.run(root, recovery, 'reconcile')['status'] == 'not-admitted'
        with pytest.raises(IndexingError):
            cli.run(root, stale, 'admit')
        assert store.find_attempt('2'*64) is None and fake.request_count == 1

        approved = authorize('replacement', '4'*64)
        assert cli.run(root, approved, 'admit')['release_id'] == replacement.release_id
        assert retrieve(initial, SOURCE_ID) == 0 and retrieve(replacement, SOURCE_ID) > 0
        assert retained(store, initial) == baseline
        course.write_text(original)
        with pytest.raises(IndexingError):
            authorize('historical-reapproval', '5'*64)
        with pytest.raises(psycopg.errors.InsufficientPrivilege):
            observer.execute('''insert into public.source_revision_authority (source_id,withdrawal_id,raw_source_hash)
                values (%s,%s,%s)''', (SOURCE_ID, '3'*64, cli.sha256(course.read_bytes())))

        new_dir = workspace/'clean-artifact'
        new = artifact(new_dir, replacement, 'b'*40, 'Synthetic clean replacement.')
        new['authority_sha256'] = rollback(new_dir)['authority_sha256']
        assert rollback(new_dir, new)['release_id'] == replacement.release_id
        ready_chat = dict(status='ready', verified=True, release_id=replacement.release_id,
                          embedding_fingerprint=replacement.manifest.embedding_fingerprint,
                          supabase_url='https://fixture.supabase.co',
                          usable_until=(datetime.now(timezone.utc)+timedelta(minutes=30)).isoformat())
        assert rollback(new_dir, new, chat=ready_chat)['status'] == 'eligible'
        with pytest.raises(IndexingError):
            rollback(original_artifact, old, authority_sha256=new['authority_sha256'])
        for inconsistent in (dict(deployment_artifact_sha256='0'*64), dict(html_routes=[]), dict(protected_hosts=[]),
                             dict(assigned_aliases=['unexpected.example']), dict(surfaces_reviewed=False),
                             dict(chat={**ready_chat, 'embedding_fingerprint': '0'*64}),
                             dict(chat={**ready_chat, 'usable_until': '2000-01-01T00:00:00+00:00'})):
            with pytest.raises(ValueError):
                rollback(new_dir, new, **inconsistent)
        archive = new_dir/'prebuilt.tar.gz'
        archive.rename(new_dir/'retained-copy.tar.gz')
        with pytest.raises(FileNotFoundError):
            rollback(new_dir, new)
        (new_dir/'retained-copy.tar.gz').rename(archive)

        clean_snapshot = retained(store, replacement)
        final = withdraw(new_dir, 'source', '3'*64, '6'*64)
        assert retrieve(initial, SOURCE_ID) == retrieve(replacement, SOURCE_ID) == 0
        with pytest.raises(psycopg.errors.CheckViolation):
            observer.execute("update public.sources set status='approved' where id=%s", (SOURCE_ID,))
        with pytest.raises(IndexingError):
            rollback(new_dir, new, authority_sha256=final['authority_sha256'])
        assert retained(store, initial) == baseline and retained(store, replacement) == clean_snapshot
        print(json.dumps(dict(assertions='passed', retained_release=initial.release_id,
                              clean_release=replacement.release_id, provider_requests=fake.request_count,
                              preserved_ready_snapshots=2, partial_and_whole_withdrawal=True)), flush=True)
