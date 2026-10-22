"""Deterministic synthetic seed generator. Prints SQL; never connects or executes.

Run explicitly with the installed knowledge Python after reviewing the guide.
Only test fixtures are read, never content/cv.md or content/sources.yaml.
"""
import copy
import json
from pathlib import Path
import tempfile
from uuid import UUID

from knowledge.chunker import build_artifact
from knowledge.embeddings import embedding_space, space_fingerprint
from knowledge.manifest import normalize_sources
from knowledge.storage_contract import validate_storage_fixture
from knowledge.tokenizer import LocalTokenizer

ROOT = Path(__file__).resolve().parents[2]


def synthetic_fixture():
    tokenizer = LocalTokenizer()
    space = embedding_space(tokenizer)
    fingerprint = space_fingerprint(space)
    with tempfile.TemporaryDirectory(prefix='digital-twin-synthetic-seed-') as directory:
        root = Path(directory)
        (root / 'content/courses').mkdir(parents=True)
        cv = (ROOT / 'tests/fixtures/cv/valid.md').read_text()
        (root / 'content/cv.md').write_text(cv)
        (root / 'content/courses/synthetic-course.md').write_text(
            (ROOT / 'tests/fixtures/courses/valid.md').read_text())
        (root / 'content/sources.yaml').write_text('''sources:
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
''')
        first = normalize_sources(root)
        (root / 'content/cv.md').write_text(cv.replace('Café.', 'Second synthetic revision. Café.'))
        second = normalize_sources(root)
    # Include the course once, and the same source CV in two revisions.
    artifacts = [build_artifact(first, tokenizer), build_artifact([second[0]], tokenizer)]
    result = {'space': space.model_dump(), 'sources': [d['source'] for d in first],
              'documents': [], 'document_chunks': [], 'corpus_releases': [],
              'corpus_release_documents': []}
    chunk_number = 100
    for ai, artifact in enumerate(artifacts):
        # Synthetic manifest IDs are labels, NOT a production corpus hash formula.
        release_id = ('a' if ai == 0 else 'b') * 64
        result['corpus_releases'].append({'id': release_id, 'embedding_fingerprint': fingerprint,
                                         'status': 'indexing', 'manifest': {'synthetic': True}})
        for descriptor in artifact['documents']:
            doc_id = str(UUID(int=len(result['documents']) + 1, version=4))
            result['documents'].append({'id': doc_id, 'revision': descriptor})
            result['corpus_release_documents'].append({'corpus_release_id': release_id,
                'document_id': doc_id, 'source_id': descriptor['source_id']})
            groups = {g['group_key']: g for g in artifact['groups']}
            for chunk in artifact['chunks']:
                if chunk['source_id'] != descriptor['source_id']:
                    continue
                chunk_number += 1
                result['document_chunks'].append({'id': str(UUID(int=chunk_number, version=4)),
                    'document_id': doc_id, 'embedding_fingerprint': fingerprint,
                    'chunk': chunk, 'context_group': groups[chunk['group_key']],
                    'vector': [1.0] + [0.0] * 1023})
    return validate_storage_fixture(result).model_dump(mode='json', exclude_unset=True)


def rows(fixture):
    """Explicit fixture-to-five-table mapping, not a general corpus indexer."""
    fixture = validate_storage_fixture(fixture).model_dump(mode='json', exclude_unset=True)
    tables = {name: [] for name in ('sources', 'documents', 'document_chunks',
                                   'corpus_releases', 'corpus_release_documents')}
    for source in fixture['sources']:
        tables['sources'].append({'id': source['id'], 'kind': source['source_type'],
            'visibility': source['visibility'], 'status': source['status'],
            'source_path': source['path'], 'config': {'synthetic': True}})
    for document in fixture['documents']:
        r = document['revision']
        tables['documents'].append({'id': document['id'], 'source_id': r['source_id'],
            'revision_key': r['document_revision'], 'content_hash': r['document_content_hash'],
            'raw_source_hash': r['raw_source_hash'], 'parser_fingerprint': r['parser_fingerprint'],
            'source_locale': r['source_locale'], 'source_path': r['source_path'],
            'schema_version': 1, 'metadata': {'synthetic': True}})
    for stored in fixture['document_chunks']:
        c = stored['chunk']
        row = {k: c[k] for k in ('chunk_key', 'source_locale', 'content_hash', 'context_group_hash',
            'embedding_input_hash', 'content', 'token_count', 'section_id', 'section_title',
            'section_position', 'group_key', 'group_position', 'evidence_kind')}
        row.update(id=stored['id'], document_id=stored['document_id'],
            embedding_fingerprint=stored['embedding_fingerprint'], embedding=stored['vector'],
            metadata={'chunk': c, 'context_group': stored['context_group']})
        # Missing optional values remain omitted, not fabricated as empty strings.
        if 'source_url' in c['attribution']:
            row['source_url'] = c['attribution']['source_url']
        tables['document_chunks'].append(row)
    tables['corpus_releases'] = copy.deepcopy(fixture['corpus_releases'])
    tables['corpus_release_documents'] = copy.deepcopy(fixture['corpus_release_documents'])
    return tables


def sql_seed(fixture):
    tables = rows(fixture)
    lines = ['-- Synthetic only. NOT executed by generation. Requires verified disposable target.',
             'begin;', 'set local standard_conforming_strings = on;',
             'set local role digital_twin_indexer;']
    def literal(value):
        if isinstance(value, (dict, list)):
            value = json.dumps(value, ensure_ascii=True, allow_nan=False, separators=(',', ':'))
        if type(value) is int:
            return str(value)
        return "'" + str(value).replace("'", "''") + "'"
    for table, records in tables.items():
        for record in records:
            values = [literal(value) + ('::extensions.vector' if key == 'embedding' else '')
                      for key, value in record.items()]
            lines.append(f"insert into public.{table} ({', '.join(record)}) values ({', '.join(values)});")
    lines.append('rollback; -- Default rehearsal leaves no seeded state. Review before any change.')
    return '\n'.join(lines) + '\n'


if __name__ == '__main__':
    print(sql_seed(synthetic_fixture()), end='')
