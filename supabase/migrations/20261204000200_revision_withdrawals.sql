begin;
set local lock_timeout = '3s';
set local statement_timeout = '30s';
set local search_path = pg_catalog;
set local role digital_twin_owner;

-- A null hash starts a withdrawal. Only exact source bytes approved under
-- the latest withdrawal are visible again. Earlier events remain intact.
create table public.source_revision_authority (
  sequence_number bigint generated always as identity primary key,
  source_id text not null references public.sources(id) on delete restrict,
  withdrawal_id text not null check (withdrawal_id ~ '^[a-f0-9]{64}$'),
  raw_source_hash text check (raw_source_hash ~ '^[a-f0-9]{64}$'),
  unique nulls not distinct (source_id, withdrawal_id, raw_source_hash)
);
alter table public.source_revision_authority enable row level security;
alter table public.source_revision_authority force row level security;
revoke all on public.source_revision_authority from public, anon, authenticated, digital_twin_runtime;
grant select on public.source_revision_authority to digital_twin_indexer, digital_twin_publisher;
grant insert (source_id, withdrawal_id, raw_source_hash) on public.source_revision_authority to digital_twin_indexer;
create policy revision_authority_read on public.source_revision_authority
  for select to digital_twin_indexer, digital_twin_publisher using (true);
create policy revision_authority_append on public.source_revision_authority
  for insert to digital_twin_indexer with check (
    raw_source_hash is null or not exists (
      select 1 from public.documents d
      where d.source_id = source_revision_authority.source_id
        and d.raw_source_hash = source_revision_authority.raw_source_hash
    )
  );
create trigger serialize_revision_authority before insert on public.source_revision_authority
  for each statement execute function public.lock_corpus_write();

-- The existing retrieval RPC and release transition both read as publisher.
-- Leave indexer access intact for verification and preservation of old rows.
create policy documents_publisher_revision_authority on public.documents
  as restrictive for select to digital_twin_publisher using (
    coalesce((
      select exists (
        select 1 from public.source_revision_authority approved
        where approved.source_id = documents.source_id
          and approved.withdrawal_id = withdrawal.withdrawal_id
          and approved.sequence_number > withdrawal.sequence_number
          and approved.raw_source_hash = documents.raw_source_hash
      )
      from public.source_revision_authority withdrawal
      where withdrawal.source_id = documents.source_id and withdrawal.raw_source_hash is null
      order by withdrawal.sequence_number desc limit 1
    ), true)
  );
commit;
