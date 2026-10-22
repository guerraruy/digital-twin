-- Stage A: authored offline, NOT executed. Requires an owned disposable DB.
-- Provision vector in extensions and the three NOLOGIN roles before applying.
-- The migration login must be able to SET ROLE digital_twin_owner.
begin;
set local standard_conforming_strings = on;
set local lock_timeout = '3s';
set local statement_timeout = '30s';
set local search_path = pg_catalog;

do $prerequisites$
declare
  role_name text;
begin
  if not exists (
    select 1 from pg_catalog.pg_extension e
    join pg_catalog.pg_namespace n on n.oid = e.extnamespace
    where e.extname = 'vector' and n.nspname = 'extensions'
  ) then
    raise exception 'Required vector extension in extensions is unavailable';
  end if;
  foreach role_name in array array['digital_twin_owner', 'digital_twin_indexer', 'digital_twin_runtime'] loop
    if not exists (
      select 1 from pg_catalog.pg_roles
      where rolname = role_name and not rolcanlogin and not rolsuper
        and not rolbypassrls and not rolcreatedb and not rolcreaterole
        and not rolreplication and not rolinherit
    ) then
      raise exception 'Required restricted application role is unavailable';
    end if;
  end loop;
  if not exists (select 1 from pg_catalog.pg_roles where rolname = 'anon')
      or not exists (select 1 from pg_catalog.pg_roles where rolname = 'authenticated') then
    raise exception 'Required Supabase visitor roles are unavailable';
  end if;
  if exists (
    select 1 from pg_catalog.pg_roles v
    where v.rolname in ('anon', 'authenticated') and (
      v.rolsuper or v.rolbypassrls or
      pg_catalog.pg_has_role(v.oid, 'digital_twin_owner', 'MEMBER') or
      pg_catalog.pg_has_role(v.oid, 'digital_twin_indexer', 'MEMBER') or
      pg_catalog.pg_has_role(v.oid, 'digital_twin_runtime', 'MEMBER')
    )
  ) then
    raise exception 'Visitor role elevation is not permitted';
  end if;
  -- Application group roles must not themselves be members of another role.
  if exists (
    select 1 from pg_catalog.pg_auth_members m
    join pg_catalog.pg_roles r on r.oid = m.member
    where r.rolname in ('digital_twin_owner', 'digital_twin_indexer', 'digital_twin_runtime')
  ) then
    raise exception 'Application role inheritance is not permitted';
  end if;
end
$prerequisites$;

-- The migration authority controls this fresh schema; group roles cannot create objects.
revoke create on schema public from public, anon, authenticated, digital_twin_indexer, digital_twin_runtime;
set local role digital_twin_owner;

create table public.sources (
  id text primary key check (id ~ '^[a-z][a-z0-9]*(-[a-z0-9]+)*$'),
  kind text not null check (kind in ('cv', 'course')),
  visibility text not null check (visibility in ('public', 'private')),
  status text not null check (status in ('draft', 'approved', 'revoked')),
  source_path text not null unique,
  config jsonb not null default '{}'::jsonb check (jsonb_typeof(config) = 'object'),
  check ((kind = 'cv' and source_path = 'content/cv.md') or
    (kind = 'course' and source_path ~ '^content/courses/[a-z][a-z0-9]*(-[a-z0-9]+)*\.md$'))
);
comment on table public.sources is
  'Synchronized publication state only; content/sources.yaml is the sole authority. No browser approvals.';

create table public.documents (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  source_id text not null references public.sources(id) on delete restrict,
  revision_key text not null check (revision_key ~ '^[a-f0-9]{64}$'),
  content_hash text not null check (content_hash ~ '^[a-f0-9]{64}$'),
  raw_source_hash text not null check (raw_source_hash ~ '^[a-f0-9]{64}$'),
  parser_fingerprint text not null check (parser_fingerprint ~ '^[a-f0-9]{64}$'),
  source_locale text not null check (source_locale in ('pt-BR', 'it-IT', 'en-US')),
  source_path text not null check (source_path ~ '^content/(cv\.md|courses/[a-z][a-z0-9]*(-[a-z0-9]+)*\.md)$'),
  source_url text,
  schema_version integer not null check (schema_version = 1),
  metadata jsonb not null check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default pg_catalog.now(),
  unique (source_id, revision_key),
  unique (id, source_id),
  unique (id, source_locale)
);
comment on column public.documents.revision_key is
  'Existing document-revision-v1 digest, never a new SQL hash convention.';

create table public.document_chunks (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete restrict,
  source_locale text not null check (source_locale in ('pt-BR', 'it-IT', 'en-US')),
  chunk_key text not null check (chunk_key ~ '^[a-z][a-z0-9/-]*$'),
  content_hash text not null check (content_hash ~ '^[a-f0-9]{64}$'),
  context_group_hash text not null check (context_group_hash ~ '^[a-f0-9]{64}$'),
  embedding_input_hash text not null check (embedding_input_hash ~ '^[a-f0-9]{64}$'),
  embedding_fingerprint text not null check (embedding_fingerprint ~ '^[a-f0-9]{64}$'),
  content text not null check (length(btrim(content)) > 0),
  embedding extensions.vector(1024) not null,
  token_count integer not null check (token_count between 1 and 800),
  section_id text not null check (section_id ~ '^[a-z][a-z0-9]*(-[a-z0-9]+)*$'),
  section_title text not null check (length(btrim(section_title)) > 0),
  section_position bigint not null check (section_position between 0 and 9007199254740991),
  group_key text not null check (group_key ~ '^[a-z][a-z0-9/-]*$'),
  group_position bigint not null check (group_position between 0 and 9007199254740991),
  evidence_kind text not null check (evidence_kind in
    ('employment', 'cv_section', 'syllabus', 'learning_progress', 'exercise', 'course_overview', 'course_note')),
  source_url text,
  -- Exact existing v1 Chunk and ContextGroup objects, with optional fields omitted.
  metadata jsonb not null,
  created_at timestamptz not null default pg_catalog.now(),
  unique (document_id, chunk_key, embedding_fingerprint),
  unique (document_id, group_key, group_position, embedding_fingerprint),
  foreign key (document_id, source_locale) references public.documents(id, source_locale) on delete restrict,
  constraint chunk_metadata_required check ((
    jsonb_typeof(metadata) = 'object' and
    jsonb_typeof(metadata->'chunk') = 'object' and
    jsonb_typeof(metadata->'context_group') = 'object' and
    jsonb_typeof(metadata->'chunk'->'provenance') = 'object' and
    -- CASE guards partial functions; AND evaluation order is not guaranteed.
    case when jsonb_typeof(metadata->'chunk'->'provenance'->'normalized_refs') = 'array' then
      jsonb_array_length(metadata->'chunk'->'provenance'->'normalized_refs') > 0 and
      not jsonb_path_exists(metadata->'chunk'->'provenance'->'normalized_refs',
        'strict $[*] ? (@.type() != "string")') and
      not jsonb_path_exists(metadata->'chunk'->'provenance'->'normalized_refs',
        'strict $[*] ? (@ like_regex "^[ \t\u000b\f\r\n\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]*$")', '{}'::jsonb, true)
    else false end and
    jsonb_typeof(metadata->'chunk'->'attribution') = 'object' and
    jsonb_typeof(metadata->'chunk'->'citation') = 'object' and
    (metadata->'chunk'->'citation') ? 'anchor' and
    metadata->'chunk'->'schema_version' = '1'::jsonb and
    metadata->'context_group'->'schema_version' = '1'::jsonb and
    metadata->'chunk'->'citation'->>'kind' = metadata->'chunk'->>'source_type' and
    (metadata->'chunk'->'citation'->'anchor' = 'null'::jsonb or
      metadata->'chunk'->'citation'->>'anchor' ~ '^[a-z][a-z0-9]*(-[a-z0-9]+)*$') and
    metadata->'chunk'->'attribution'->>'source_id' = metadata->'chunk'->>'source_id' and
    metadata->'chunk'->'attribution'->>'source_type' = metadata->'chunk'->>'source_type' and
    metadata->'chunk'->'attribution'->>'source_locale' = source_locale and
    metadata->'chunk'->'attribution'->>'evidence_kind' = evidence_kind and
    metadata->'chunk'->>'visibility' = 'public' and
    metadata->'chunk'->>'review_status' = 'approved' and
    metadata->'chunk'->>'source_locale' = source_locale and
    metadata->'chunk'->>'chunk_key' = chunk_key and
    metadata->'chunk'->>'content_hash' = content_hash and
    metadata->'chunk'->>'context_group_hash' = context_group_hash and
    metadata->'chunk'->>'embedding_input_hash' = embedding_input_hash and
    metadata->'chunk'->>'content' = content and
    metadata->'chunk'->'token_count' = to_jsonb(token_count) and
    metadata->'chunk'->>'section_id' = section_id and
    metadata->'chunk'->>'section_title' = section_title and
    metadata->'chunk'->'section_position' = to_jsonb(section_position) and
    metadata->'chunk'->>'group_key' = group_key and
    metadata->'chunk'->'group_position' = to_jsonb(group_position) and
    metadata->'chunk'->>'evidence_kind' = evidence_kind and
    metadata->'context_group'->>'group_key' = group_key and
    metadata->'context_group'->>'source_id' = metadata->'chunk'->>'source_id' and
    metadata->'context_group'->>'tokenizer_fingerprint' = metadata->'chunk'->>'tokenizer_fingerprint' and
    metadata->'context_group'->>'context_group_hash' = context_group_hash and
    jsonb_typeof(metadata->'context_group'->'unit_key') = 'string' and
    metadata->'context_group'->>'unit_key' = group_key and
    metadata->'context_group'->>'grouping_policy_version' = 'semantic-unit-v1' and
    jsonb_typeof(metadata->'context_group'->'grouping_policy_version') = 'string' and
    jsonb_typeof(metadata->'context_group'->'preprocessing_fingerprint') = 'string' and
    metadata->'context_group'->>'preprocessing_fingerprint' ~ '^[a-f0-9]{64}$' and
    jsonb_typeof(metadata->'context_group'->'tokenizer_fingerprint') = 'string' and
    metadata->'context_group'->>'tokenizer_fingerprint' ~ '^[a-f0-9]{64}$' and
    case when jsonb_typeof(metadata->'context_group'->'ordered_chunk_keys') = 'array' then
      not jsonb_path_exists(metadata->'context_group'->'ordered_chunk_keys',
        'strict $[*] ? (@.type() != "string")') and
      not jsonb_path_exists(metadata->'context_group'->'ordered_chunk_keys',
        'strict $[*] ? (!(@ like_regex "^[a-z][a-z0-9/-]*$"))', '{}'::jsonb, true) and
      case when group_position >= 0 and
          group_position < jsonb_array_length(metadata->'context_group'->'ordered_chunk_keys') then
        -- jsonb_array_length returns integer: only this branch can narrow bigint.
        (metadata->'context_group'->'ordered_chunk_keys'->>group_position::integer) = chunk_key
      else false end
    else false end
  ) is true)
);
comment on column public.document_chunks.id is
  'Version-specific database citation UUID; chunk_key remains stable across document revisions.';
comment on column public.document_chunks.metadata is
  'Preserves Chunk and ContextGroup v1. Local checks do not prove canonical hashes or complete groups.';

create table public.corpus_releases (
  id text primary key check (id ~ '^[a-f0-9]{64}$'),
  embedding_fingerprint text not null check (embedding_fingerprint ~ '^[a-f0-9]{64}$'),
  status text not null check (status in ('indexing', 'ready', 'failed')),
  manifest jsonb not null check (jsonb_typeof(manifest) = 'object'),
  created_at timestamptz not null default pg_catalog.now()
);
comment on table public.corpus_releases is
  'ID is corpus_manifest_hash. Readiness validation/promotion is M1-07, not a migration side effect.';

create table public.corpus_release_documents (
  corpus_release_id text not null references public.corpus_releases(id) on delete restrict,
  document_id uuid not null,
  source_id text not null,
  primary key (corpus_release_id, document_id),
  foreign key (document_id, source_id) references public.documents(id, source_id) on delete restrict,
  unique (corpus_release_id, source_id)
);
comment on column public.corpus_release_documents.source_id is
  'Constrained source identity prevents two revisions of one source in the same release.';

create index document_chunks_document_idx on public.document_chunks(document_id);
create index document_chunks_space_idx on public.document_chunks(document_id, embedding_fingerprint);
create index corpus_release_documents_document_idx on public.corpus_release_documents(document_id);

alter table public.sources enable row level security;
alter table public.sources force row level security;
alter table public.documents enable row level security;
alter table public.documents force row level security;
alter table public.document_chunks enable row level security;
alter table public.document_chunks force row level security;
alter table public.corpus_releases enable row level security;
alter table public.corpus_releases force row level security;
alter table public.corpus_release_documents enable row level security;
alter table public.corpus_release_documents force row level security;

revoke all on public.sources, public.documents, public.document_chunks,
  public.corpus_releases, public.corpus_release_documents
  from public, anon, authenticated, digital_twin_indexer, digital_twin_runtime;
alter default privileges for role digital_twin_owner in schema public
  revoke all on tables from public, anon, authenticated, digital_twin_indexer, digital_twin_runtime;
-- Function EXECUTE defaults are global; a per-schema REVOKE cannot remove them.
alter default privileges for role digital_twin_owner
  revoke execute on functions from public, anon, authenticated, digital_twin_indexer, digital_twin_runtime;
commit;
