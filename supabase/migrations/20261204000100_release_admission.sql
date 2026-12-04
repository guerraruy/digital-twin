begin;
set local lock_timeout = '3s';
set local statement_timeout = '30s';
set local search_path = pg_catalog;
set local role digital_twin_owner;

create table public.corpus_admission_attempts (
  attempt_number bigint generated always as identity unique,
  id text primary key check (id ~ '^[a-f0-9]{64}$'),
  release_id text not null check (release_id ~ '^[a-f0-9]{64}$'),
  authorization_sha256 text not null check (authorization_sha256 ~ '^[a-f0-9]{64}$'),
  status text not null check (status in ('pending', 'ready', 'not-admitted')),
  read_back boolean not null default false check (not read_back or status = 'ready')
);

-- One unresolved operation across every owner workspace for this corpus.
create unique index corpus_admission_one_pending
  on public.corpus_admission_attempts ((true))
  where status = 'pending' or (status = 'ready' and not read_back);
alter table public.corpus_admission_attempts enable row level security;
alter table public.corpus_admission_attempts force row level security;
revoke all on public.corpus_admission_attempts from public, anon, authenticated, digital_twin_runtime;
grant select, insert (id, release_id, authorization_sha256, status), update (status, read_back)
  on public.corpus_admission_attempts to digital_twin_indexer;
create policy admission_indexer_read on public.corpus_admission_attempts
  for select to digital_twin_indexer using (true);
create policy admission_indexer_begin on public.corpus_admission_attempts
  for insert to digital_twin_indexer with check (status = 'pending');
create policy admission_indexer_finish on public.corpus_admission_attempts
  for update to digital_twin_indexer using (status = 'pending')
  with check (status in ('ready', 'not-admitted') and not read_back);
create policy admission_indexer_read_back on public.corpus_admission_attempts
  for update to digital_twin_indexer using (status = 'ready' and not read_back)
  with check (status = 'ready' and read_back);

-- Same database-local lock as the guarded indexer. A competing writer cannot
-- change evidence or authority while a session holds the lock for admission.
create function public.lock_corpus_write() returns trigger
language plpgsql set search_path = pg_catalog, pg_temp as $$
begin
  if not pg_catalog.pg_try_advisory_xact_lock(1941754253, 20261204) then
    raise exception using errcode = '55P03', message = 'Corpus admission is in progress';
  end if;
  return null;
end;
$$;
revoke all on function public.lock_corpus_write() from public;

create trigger serialize_source_writes before insert or update on public.sources
  for each statement execute function public.lock_corpus_write();
create trigger serialize_release_writes before insert or update on public.corpus_releases
  for each statement execute function public.lock_corpus_write();
create trigger serialize_document_writes before insert on public.documents
  for each statement execute function public.lock_corpus_write();
create trigger serialize_chunk_writes before insert on public.document_chunks
  for each statement execute function public.lock_corpus_write();
create trigger serialize_membership_writes before insert on public.corpus_release_documents
  for each statement execute function public.lock_corpus_write();

create function public.preserve_source_revocation() returns trigger
language plpgsql set search_path = pg_catalog, pg_temp as $$
begin
  if old.status = 'revoked' and new.status <> 'revoked' then
    raise exception using errcode = '23514', message = 'Source revocation cannot be reversed';
  end if;
  return new;
end;
$$;
revoke all on function public.preserve_source_revocation() from public;
create trigger preserve_source_revocation before update on public.sources
  for each row execute function public.preserve_source_revocation();
commit;
