create table public.footnotes_source_backups (
 owner_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 snapshot jsonb not null check(jsonb_typeof(snapshot)='object' and octet_length(snapshot::text)<=2500000),
 saved_at timestamptz not null default now()
);
alter table public.footnotes_source_backups enable row level security;
revoke all on public.footnotes_source_backups from public, anon, authenticated;
grant select, insert, update, delete on public.footnotes_source_backups to authenticated;
create policy "read own sources" on public.footnotes_source_backups for select to authenticated using ((select auth.uid())=owner_id);
create policy "insert own sources" on public.footnotes_source_backups for insert to authenticated with check ((select auth.uid())=owner_id);
create policy "update own sources" on public.footnotes_source_backups for update to authenticated using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id);
create policy "delete own sources" on public.footnotes_source_backups for delete to authenticated using ((select auth.uid())=owner_id);
