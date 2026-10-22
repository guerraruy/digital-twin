-- Stage A: authored offline, NOT executed. No runtime retrieval RPC or publisher.
begin;
set local standard_conforming_strings = on;
set local lock_timeout = '3s';
set local statement_timeout = '30s';
set local search_path = pg_catalog;
-- Schema/type USAGE is granted by the migration authority, not the table owner.
grant usage on schema public, extensions to digital_twin_indexer;
grant usage on type extensions.vector to digital_twin_indexer;
set local role digital_twin_owner;
grant select on public.sources, public.documents, public.document_chunks,
  public.corpus_releases, public.corpus_release_documents to digital_twin_indexer;
grant insert on public.sources, public.documents, public.document_chunks,
  public.corpus_releases, public.corpus_release_documents to digital_twin_indexer;
-- Source synchronization may revoke approval; it is never a public authoring API.
grant update (visibility, status, config) on public.sources to digital_twin_indexer;

create policy sources_indexer_read on public.sources for select to digital_twin_indexer using (true);
create policy sources_indexer_insert on public.sources for insert to digital_twin_indexer with check (true);
create policy sources_indexer_sync on public.sources for update to digital_twin_indexer
  using (true) with check (true);
create policy documents_indexer_read on public.documents for select to digital_twin_indexer using (true);
create policy documents_indexer_insert on public.documents for insert to digital_twin_indexer
  with check (exists (
    select 1 from public.sources s where s.id = documents.source_id
      and s.visibility = 'public' and s.status = 'approved' and s.source_path = documents.source_path
  ));
create policy chunks_indexer_read on public.document_chunks for select to digital_twin_indexer using (true);
create policy chunks_indexer_insert on public.document_chunks for insert to digital_twin_indexer
  with check (exists (
    select 1 from public.documents d join public.sources s on s.id = d.source_id
    where d.id = document_chunks.document_id and s.visibility = 'public' and s.status = 'approved'
      and document_chunks.metadata->'chunk'->>'source_id' = d.source_id
      and document_chunks.metadata->'chunk'->>'source_path' = d.source_path
      and document_chunks.metadata->'chunk'->>'source_type' = s.kind
      and document_chunks.metadata->'chunk'->>'document_revision' = d.revision_key
      and document_chunks.metadata->'chunk'->>'document_content_hash' = d.content_hash
      and document_chunks.metadata->'chunk'->>'raw_source_hash' = d.raw_source_hash
  ) and not exists (
    select 1 from public.corpus_release_documents m
    join public.corpus_releases r on r.id = m.corpus_release_id
    where m.document_id = document_chunks.document_id and r.status = 'ready'
      and r.embedding_fingerprint = document_chunks.embedding_fingerprint
  ));
create policy releases_indexer_read on public.corpus_releases for select to digital_twin_indexer using (true);
create policy releases_indexer_prepare on public.corpus_releases for insert to digital_twin_indexer
  with check (status = 'indexing');
create policy membership_indexer_read on public.corpus_release_documents for select to digital_twin_indexer using (true);
create policy membership_indexer_prepare on public.corpus_release_documents for insert to digital_twin_indexer
  with check (exists (
    select 1 from public.corpus_releases r
    join public.document_chunks c on c.document_id = corpus_release_documents.document_id
      and c.embedding_fingerprint = r.embedding_fingerprint
    join public.sources s on s.id = corpus_release_documents.source_id
    where r.id = corpus_release_documents.corpus_release_id and r.status = 'indexing'
      and s.visibility = 'public' and s.status = 'approved'
  ));

-- Append-only revision/vector/membership data. No UPDATE/DELETE/TRUNCATE grants.
-- Runtime has zero table privileges or policies. M1-08 grants only its reviewed RPC.
-- No role membership, passwords, login provisioning or service_role grants here.
commit;
