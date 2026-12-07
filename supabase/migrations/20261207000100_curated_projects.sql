begin;

set local role digital_twin_owner;

alter table public.sources
  drop constraint sources_kind_check,
  drop constraint sources_check,
  add constraint sources_kind_check check (kind in ('cv', 'course', 'project')),
  add constraint sources_check check (
    (kind = 'cv' and source_path = 'content/cv.md') or
    (kind = 'course' and source_path ~ '^content/courses/[a-z][a-z0-9]*(-[a-z0-9]+)*\.md$') or
    (kind = 'project' and source_path ~ '^content/projects/[a-z][a-z0-9]*(-[a-z0-9]+)*\.md$')
  );

alter table public.documents
  drop constraint documents_source_path_check,
  add constraint documents_source_path_check
    check (source_path ~ '^content/(cv\.md|(courses|projects)/[a-z][a-z0-9]*(-[a-z0-9]+)*\.md)$');

alter table public.document_chunks
  drop constraint document_chunks_evidence_kind_check,
  add constraint document_chunks_evidence_kind_check check (evidence_kind in
    ('employment', 'cv_section', 'syllabus', 'learning_progress', 'exercise', 'course_overview', 'course_note', 'project_technical'));

reset role;

-- Preserve the existing function owner, grants, search path, row security and evidence eligibility.
create or replace function public.retrieve_chunks(
  query_embedding extensions.vector,
  corpus_release_id text,
  embedding_fingerprint text,
  match_count integer,
  filters jsonb default '{}'::jsonb
) returns table (
  chunk_version_id uuid, document_id uuid, source_id text,
  release_id text, fingerprint text, document_revision text,
  chunk_key text, content text, source_locale text, source_path text,
  source_type text, section_id text, evidence_kind text,
  metadata jsonb, distance double precision
)
language plpgsql security definer stable parallel unsafe
set search_path = pg_catalog, pg_temp
set row_security = on
as $retrieval$
begin
  -- A vector argument's typmod is not a dimension boundary in PostgreSQL.
  -- pgvector rejects non-finite elements while parsing; norm also guards callers
  -- constructing vectors through other supported conversion paths.
  if query_embedding is null or extensions.vector_dims(query_embedding) <> 1024
      or not (extensions.vector_norm(query_embedding) < 'Infinity'::double precision)
      or corpus_release_id is null or corpus_release_id !~ '^[a-f0-9]{64}$'
      or embedding_fingerprint is null or embedding_fingerprint !~ '^[a-f0-9]{64}$'
      or match_count is null or match_count not between 1 and 20
      or pg_catalog.jsonb_typeof(filters) is distinct from 'object' then
    raise exception using errcode = '22023', message = 'retrieval rejected: input';
  end if;
  -- Closed, server-controlled filter vocabulary. No arbitrary JSON containment,
  -- locale restriction, publication override, dynamic identifiers or SQL.
  if exists (select 1 from pg_catalog.jsonb_object_keys(filters) k(key)
      where k.key not in ('source_id', 'evidence_kind'))
      or (filters ? 'source_id' and (
        pg_catalog.jsonb_typeof(filters->'source_id') is distinct from 'string'
        or filters->>'source_id' !~ '^[a-z][a-z0-9]*(-[a-z0-9]+)*$'
        or pg_catalog.length(filters->>'source_id') > 128))
      or (filters ? 'evidence_kind' and (
        pg_catalog.jsonb_typeof(filters->'evidence_kind') is distinct from 'string'
        or filters->>'evidence_kind' not in ('employment', 'cv_section', 'syllabus',
          'learning_progress', 'exercise', 'course_overview', 'course_note', 'project_technical'))) then
    raise exception using errcode = '22023', message = 'retrieval rejected: input';
  end if;

  -- Same safe error for missing, not-ready and incompatible releases.
  if not exists (select 1 from public.corpus_releases r
      where r.id = retrieve_chunks.corpus_release_id and r.status = 'ready'
        and r.embedding_fingerprint = retrieve_chunks.embedding_fingerprint) then
    raise exception using errcode = '55000', message = 'retrieval rejected: release';
  end if;

  return query
  select c.id, d.id, s.id, r.id, c.embedding_fingerprint, d.revision_key,
    c.chunk_key, c.content, c.source_locale, d.source_path, s.kind,
    c.section_id, c.evidence_kind, c.metadata,
    c.embedding OPERATOR(extensions.<->) query_embedding as distance
  from public.corpus_releases r
  join public.corpus_release_documents m on m.corpus_release_id = r.id
  join public.documents d on d.id = m.document_id and d.source_id = m.source_id
  join public.sources s on s.id = d.source_id and s.source_path = d.source_path
  join public.document_chunks c on c.document_id = d.id
    and c.embedding_fingerprint = r.embedding_fingerprint
  where r.id = retrieve_chunks.corpus_release_id and r.status = 'ready'
    and r.embedding_fingerprint = retrieve_chunks.embedding_fingerprint
    and s.visibility = 'public' and s.status = 'approved'
    and c.metadata->'chunk'->>'visibility' = 'public'
    and c.metadata->'chunk'->>'review_status' = 'approved'
    and (not (filters ? 'source_id') or s.id = filters->>'source_id')
    and (not (filters ? 'evidence_kind') or c.evidence_kind = filters->>'evidence_kind')
  -- Exact search; deterministic ties do not depend on insertion order/locale.
  order by c.embedding OPERATOR(extensions.<->) query_embedding,
    s.id collate "C", c.chunk_key collate "C", c.id
  limit match_count;
end
$retrieval$;

commit;
