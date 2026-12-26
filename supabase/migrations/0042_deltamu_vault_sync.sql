-- 0042_deltamu_vault_sync.sql
-- Cross-device Personal Math Vault sync: Personal Notes, Pins (with tombstones),
-- and Concept Lab 30s Mission completions.
-- Strictly owner-scoped with RLS (TO authenticated, (select auth.uid()) = user_id).

create table if not exists public.dm_notes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  client_id   text not null check (char_length(client_id) between 1 and 120),
  record_kind text not null default 'note' check (record_kind in ('note', 'pin')),
  body        text not null default '' check (char_length(body) <= 4000),
  slug        text,
  topic_id    text,
  pin_kind    text check (pin_kind is null or pin_kind in ('sitting', 'note')),
  ref_note_id text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  unique (user_id, record_kind, client_id)
);

create index if not exists idx_dm_notes_user_updated
  on public.dm_notes (user_id, updated_at desc);

create table if not exists public.dm_lab_missions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  mission_id   text not null check (char_length(mission_id) between 1 and 120),
  node_id      text,
  completed_at timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (user_id, mission_id)
);

create index if not exists idx_dm_lab_missions_user_updated
  on public.dm_lab_missions (user_id, updated_at desc);

alter table public.dm_notes enable row level security;
alter table public.dm_lab_missions enable row level security;

grant select, insert, update, delete on public.dm_notes to authenticated;
grant select, insert, update, delete on public.dm_lab_missions to authenticated;

create policy "dm_notes: select own" on public.dm_notes
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "dm_notes: insert own" on public.dm_notes
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "dm_notes: update own" on public.dm_notes
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "dm_notes: delete own" on public.dm_notes
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "dm_lab_missions: select own" on public.dm_lab_missions
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "dm_lab_missions: insert own" on public.dm_lab_missions
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "dm_lab_missions: update own" on public.dm_lab_missions
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "dm_lab_missions: delete own" on public.dm_lab_missions
  for delete to authenticated
  using ((select auth.uid()) = user_id);
