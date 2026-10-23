-- M1-07 Stage B: authored offline, NOT executed. Controlled offline callers only.
-- Bootstrap supplies the restricted publisher and temporary SET-only migrator
-- membership. No role creation, password, service-role bypass or runtime RPC.
begin;
set local standard_conforming_strings = on;
set local lock_timeout = '3s';
set local statement_timeout = '30s';
set local search_path = pg_catalog;

do $prerequisites$
begin
  if not exists (
    select 1 from pg_catalog.pg_roles where rolname = 'digital_twin_publisher'
      and not rolcanlogin and not rolsuper and not rolbypassrls and not rolcreatedb
      and not rolcreaterole and not rolreplication and not rolinherit
  ) or exists (
    select 1 from pg_catalog.pg_auth_members m join pg_catalog.pg_roles r on r.oid = m.member
    where r.rolname = 'digital_twin_publisher'
  ) then
    raise exception 'Restricted publisher prerequisite is unavailable';
  end if;
  if exists (
    select 1 from pg_catalog.pg_roles r
    where r.rolname in ('digital_twin_indexer', 'digital_twin_runtime', 'anon', 'authenticated')
      and pg_catalog.pg_has_role(r.oid, 'digital_twin_publisher', 'MEMBER')
  ) or exists (
    select 1 from pg_catalog.pg_class c join pg_catalog.pg_roles r on r.oid = c.relowner
    where r.rolname = 'digital_twin_publisher'
  ) or exists (
    select 1 from pg_catalog.pg_proc p join pg_catalog.pg_roles r on r.oid = p.proowner
    where r.rolname = 'digital_twin_publisher'
  ) or pg_catalog.has_schema_privilege('digital_twin_publisher', 'public', 'CREATE') then
    raise exception 'Publisher isolation prerequisite is unavailable';
  end if;
end
$prerequisites$;

grant usage on schema public, extensions to digital_twin_publisher;
grant usage on type extensions.vector to digital_twin_publisher;
set local role digital_twin_owner;
grant select on public.sources, public.documents, public.document_chunks,
  public.corpus_releases, public.corpus_release_documents to digital_twin_publisher;
grant update (status) on public.corpus_releases to digital_twin_publisher;
create policy sources_publisher_read on public.sources for select to digital_twin_publisher using (true);
create policy documents_publisher_read on public.documents for select to digital_twin_publisher using (true);
create policy chunks_publisher_read on public.document_chunks for select to digital_twin_publisher using (true);
create policy releases_publisher_read on public.corpus_releases for select to digital_twin_publisher using (true);
create policy membership_publisher_read on public.corpus_release_documents for select to digital_twin_publisher using (true);
create policy releases_publisher_transition on public.corpus_releases for update to digital_twin_publisher
  using (status = 'indexing') with check (status in ('ready', 'failed'));
reset role;

create function public.transition_corpus_release(
  p_release_id text, p_manifest_identity text, p_chunk_identities jsonb, p_target text
) returns void
language plpgsql security definer volatile parallel unsafe
set search_path = pg_catalog, pg_temp
set row_security = on
set lock_timeout = '3s'
as $transition$
declare
  v_identity jsonb;
  v_manifest jsonb;
  v_release public.corpus_releases%rowtype;
  v_document public.documents%rowtype;
  v_chunk public.document_chunks%rowtype;
  v_doc jsonb;
  v_expected jsonb;
  v_group jsonb;
  v_group_item jsonb;
  v_descriptor jsonb;
  v_descriptor_text text;
  v_source_id text;
  v_previous_source text := '';
  v_previous_chunk text;
  v_previous_group text;
  v_chunks bigint := 0;
  v_groups bigint := 0;
  v_sources bigint;
  v_count bigint;
  v_keys text[];
  v_group_keys text[];
begin
  if p_release_id is null or p_release_id !~ '^[a-f0-9]{64}$'
      or p_target is null or p_target not in ('ready', 'failed')
      or p_manifest_identity is null or pg_catalog.octet_length(p_manifest_identity) > 4194304
      or pg_catalog.jsonb_typeof(p_chunk_identities) is distinct from 'array'
      or pg_catalog.octet_length(p_chunk_identities::text) > 8388608 then
    raise exception using errcode = '22023', message = 'corpus transition rejected: input';
  end if;
  v_identity := p_manifest_identity::jsonb;
  v_manifest := v_identity->'payload';
  if pg_catalog.jsonb_typeof(v_manifest) is distinct from 'object'
      or v_identity is distinct from pg_catalog.jsonb_build_object('domain', 'corpus-manifest-v1', 'payload', v_manifest)
      or pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_manifest_identity, 'UTF8')), 'hex') <> p_release_id then
    raise exception using errcode = '22023', message = 'corpus transition rejected: input';
  end if;

  -- UPDATE(status) supplies row-lock privilege; no UPDATE on source/evidence rows.
  select r.* into v_release from public.corpus_releases r where r.id = p_release_id for update;
  if not found or v_release.status <> 'indexing' then
    raise exception using errcode = '55000', message = 'corpus transition rejected: state';
  end if;
  if v_release.manifest is distinct from v_manifest
      or v_release.embedding_fingerprint is distinct from v_manifest->>'embedding_fingerprint' then
    raise exception using errcode = '23514', message = 'corpus transition rejected: readiness';
  end if;

  if p_target = 'ready' then
    if (v_manifest - array['schema_version', 'canonical_json_version', 'publication_policy',
          'embedding_fingerprint', 'tokenizer_fingerprint', 'preprocessing_fingerprint', 'documents', 'counts']) <> '{}'::jsonb
        or v_manifest->'schema_version' is distinct from '1'::jsonb
        or v_manifest->'canonical_json_version' is distinct from '1'::jsonb
        or v_manifest->>'publication_policy' is distinct from 'manifest-public-approved-snapshot-v1'
        or coalesce(v_manifest->>'embedding_fingerprint', '') !~ '^[a-f0-9]{64}$'
        or coalesce(v_manifest->>'tokenizer_fingerprint', '') !~ '^[a-f0-9]{64}$'
        or coalesce(v_manifest->>'preprocessing_fingerprint', '') !~ '^[a-f0-9]{64}$'
        or pg_catalog.jsonb_typeof(v_manifest->'documents') is distinct from 'array' then
      raise exception using errcode = '23514', message = 'corpus transition rejected: readiness';
    end if;
    v_sources := pg_catalog.jsonb_array_length(v_manifest->'documents');
    select count(*) into v_count from public.corpus_release_documents m where m.corpus_release_id = p_release_id;
    if v_sources = 0 or v_count <> v_sources then
      raise exception using errcode = '23514', message = 'corpus transition rejected: readiness';
    end if;

    for v_doc in select value from pg_catalog.jsonb_array_elements(v_manifest->'documents') loop
      v_source_id := v_doc->'source'->>'id';
      if v_source_id is null or v_source_id collate "C" <= v_previous_source collate "C"
          or (v_doc - array['source', 'revision', 'chunks', 'groups']) <> '{}'::jsonb
          or pg_catalog.jsonb_typeof(v_doc->'chunks') is distinct from 'array'
          or pg_catalog.jsonb_typeof(v_doc->'groups') is distinct from 'array' then
        raise exception using errcode = '23514', message = 'corpus transition rejected: readiness';
      end if;
      v_previous_source := v_source_id;
      if not exists (select 1 from public.sources s where s.id = v_source_id
          and s.visibility = 'public' and s.status = 'approved'
          and v_doc->'source' = pg_catalog.jsonb_build_object('id', s.id, 'source_type', s.kind,
            'path', s.source_path, 'visibility', s.visibility, 'status', s.status)) then
        raise exception using errcode = '23514', message = 'corpus transition rejected: readiness';
      end if;
      select d.* into v_document from public.corpus_release_documents m
        join public.documents d on d.id = m.document_id and d.source_id = m.source_id
        where m.corpus_release_id = p_release_id and m.source_id = v_source_id;
      if not found or v_doc->'revision' is distinct from pg_catalog.jsonb_build_object(
          'source_id', v_document.source_id, 'source_path', v_document.source_path,
          'source_type', v_doc->'source'->>'source_type', 'source_locale', v_document.source_locale,
          'document_revision', v_document.revision_key, 'document_content_hash', v_document.content_hash,
          'raw_source_hash', v_document.raw_source_hash, 'parser_fingerprint', v_document.parser_fingerprint)
          or v_document.source_path is distinct from v_doc->'source'->>'path' then
        raise exception using errcode = '23514', message = 'corpus transition rejected: readiness';
      end if;
      select count(*) into v_count from public.document_chunks c
        where c.document_id = v_document.id and c.embedding_fingerprint = v_release.embedding_fingerprint;
      if v_count = 0 or v_count <> pg_catalog.jsonb_array_length(v_doc->'chunks')
          or pg_catalog.jsonb_array_length(v_doc->'groups') = 0 then
        raise exception using errcode = '23514', message = 'corpus transition rejected: readiness';
      end if;

      v_previous_group := '';
      for v_group_item in select value from pg_catalog.jsonb_array_elements(v_doc->'groups') loop
        if coalesce(v_group_item->>'group_key', '') collate "C" <= v_previous_group collate "C"
            or v_group_item->>'source_id' is distinct from v_source_id
            or v_group_item->>'unit_key' is distinct from v_group_item->>'group_key'
            or v_group_item->>'tokenizer_fingerprint' is distinct from v_manifest->>'tokenizer_fingerprint'
            or v_group_item->>'preprocessing_fingerprint' is distinct from v_manifest->>'preprocessing_fingerprint'
            or pg_catalog.jsonb_typeof(v_group_item->'ordered_chunk_keys') is distinct from 'array' then
          raise exception using errcode = '23514', message = 'corpus transition rejected: readiness';
        end if;
        if pg_catalog.jsonb_array_length(v_group_item->'ordered_chunk_keys') = 0 then
          raise exception using errcode = '23514', message = 'corpus transition rejected: readiness';
        end if;
        v_previous_group := v_group_item->>'group_key';
        v_groups := v_groups + 1;
      end loop;

      v_previous_chunk := '';
      v_keys := array[]::text[];
      for v_expected in select value from pg_catalog.jsonb_array_elements(v_doc->'chunks') loop
        if coalesce(v_expected->>'chunk_key', '') collate "C" <= v_previous_chunk collate "C"
            or pg_catalog.jsonb_typeof(p_chunk_identities->v_chunks::integer) is distinct from 'string' then
          raise exception using errcode = '23514', message = 'corpus transition rejected: readiness';
        end if;
        v_previous_chunk := v_expected->>'chunk_key';
        v_keys := pg_catalog.array_append(v_keys, v_previous_chunk);
        v_descriptor_text := p_chunk_identities->>v_chunks::integer;
        v_descriptor := v_descriptor_text::jsonb;
        if v_descriptor is distinct from pg_catalog.jsonb_build_object(
            'domain', 'release-chunk-v1', 'payload', v_descriptor->'payload') then
          raise exception using errcode = '23514', message = 'corpus transition rejected: readiness';
        end if;
        select c.* into v_chunk from public.document_chunks c where c.document_id = v_document.id
          and c.embedding_fingerprint = v_release.embedding_fingerprint and c.chunk_key = v_previous_chunk;
        if not found then
          raise exception using errcode = '23514', message = 'corpus transition rejected: readiness';
        end if;
        select value into v_group from pg_catalog.jsonb_array_elements(v_doc->'groups')
          where value->>'group_key' = v_chunk.group_key;
        if not found or v_chunk.metadata->'context_group' is distinct from v_group
            or v_chunk.metadata->'chunk' is distinct from v_descriptor->'payload'
            or extensions.vector_dims(v_chunk.embedding) <> 1024
            or v_group->'ordered_chunk_keys'->v_chunk.group_position::integer is distinct from pg_catalog.to_jsonb(v_chunk.chunk_key)
            or v_expected is distinct from pg_catalog.jsonb_build_object(
              'chunk_key', v_chunk.chunk_key, 'group_key', v_chunk.group_key, 'group_position', v_chunk.group_position,
              'content_hash', v_chunk.content_hash, 'context_group_hash', v_chunk.context_group_hash,
              'embedding_input_hash', v_chunk.embedding_input_hash, 'token_count', v_chunk.token_count,
              'citation', v_chunk.metadata->'chunk'->'citation', 'provenance', v_chunk.metadata->'chunk'->'provenance',
              'descriptor_hash', pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(v_descriptor_text, 'UTF8')), 'hex'))
            or v_chunk.metadata->'chunk'->>'source_id' is distinct from v_document.source_id
            or v_chunk.metadata->'chunk'->>'document_revision' is distinct from v_document.revision_key
            or coalesce(v_chunk.metadata->'chunk'->'citation'->>'anchor', '') !~ '^[a-z][a-z0-9]*(-[a-z0-9]+)*$' then
          raise exception using errcode = '23514', message = 'corpus transition rejected: readiness';
        end if;
        v_chunks := v_chunks + 1;
      end loop;
      select pg_catalog.array_agg(k.value order by k.value collate "C") into v_group_keys
        from pg_catalog.jsonb_array_elements(v_doc->'groups') g(value)
        cross join lateral pg_catalog.jsonb_array_elements_text(g.value->'ordered_chunk_keys') k(value);
      if v_group_keys is distinct from v_keys then
        raise exception using errcode = '23514', message = 'corpus transition rejected: readiness';
      end if;
    end loop;
    if v_manifest->'counts' is distinct from pg_catalog.jsonb_build_object(
        'sources', v_sources, 'documents', v_sources, 'chunks', v_chunks, 'groups', v_groups)
        or pg_catalog.jsonb_array_length(p_chunk_identities) <> v_chunks then
      raise exception using errcode = '23514', message = 'corpus transition rejected: readiness';
    end if;
  elsif pg_catalog.jsonb_array_length(p_chunk_identities) <> 0 then
    raise exception using errcode = '22023', message = 'corpus transition rejected: input';
  end if;

  -- Recheck approval at the status write. File authority and competing-writer
  -- coordination remain trusted Python / M2 responsibilities, not session flags.
  update public.corpus_releases r set status = p_target where r.id = p_release_id
    and r.status = 'indexing' and r.manifest = v_manifest
    and r.embedding_fingerprint = v_release.embedding_fingerprint
    and (p_target = 'failed' or not exists (
      select 1 from public.corpus_release_documents m join public.sources s on s.id = m.source_id
      where m.corpus_release_id = p_release_id and (s.visibility <> 'public' or s.status <> 'approved')));
  get diagnostics v_count = row_count;
  if v_count <> 1 then
    raise exception using errcode = '23514', message = 'corpus transition rejected: readiness';
  end if;
exception
  when invalid_text_representation or numeric_value_out_of_range or invalid_parameter_value then
    raise exception using errcode = sqlstate, message = 'corpus transition rejected: input';
  when query_canceled then
    raise exception using errcode = '57014', message = 'corpus transition rejected: timeout';
  when lock_not_available then
    raise exception using errcode = '55P03', message = 'corpus transition rejected: lock';
  when others then
    if (sqlstate = '22023' and sqlerrm = 'corpus transition rejected: input')
        or (sqlstate = '55000' and sqlerrm = 'corpus transition rejected: state')
        or (sqlstate = '23514' and sqlerrm = 'corpus transition rejected: readiness') then
      raise;
    end if;
    raise exception using errcode = sqlstate, message = 'corpus transition rejected: operation';
end
$transition$;

revoke all on function public.transition_corpus_release(text, text, jsonb, text)
  from public, anon, authenticated, digital_twin_runtime;
grant execute on function public.transition_corpus_release(text, text, jsonb, text) to digital_twin_indexer;
-- Temporary ownership-assignment privilege, removed before COMMIT.
grant create on schema public to digital_twin_publisher;
alter function public.transition_corpus_release(text, text, jsonb, text) owner to digital_twin_publisher;
revoke create on schema public from digital_twin_publisher;
commit;
