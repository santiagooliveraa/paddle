-- ─────────────────────────────────────────────────────────────────────────────
-- Paddle · privacidad por elemento (visibility shared/owner)
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.is_owner() returns boolean
language sql stable security definer
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'owner')
$$;

-- Add visibility column to user-curated content tables
alter table public.files     add column if not exists visibility text not null default 'shared' check (visibility in ('shared','owner'));
alter table public.notes     add column if not exists visibility text not null default 'shared' check (visibility in ('shared','owner'));
alter table public.meetings  add column if not exists visibility text not null default 'shared' check (visibility in ('shared','owner'));
alter table public.tasks     add column if not exists visibility text not null default 'shared' check (visibility in ('shared','owner'));

create index if not exists files_visibility_idx    on public.files (visibility);
create index if not exists notes_visibility_idx    on public.notes (visibility);
create index if not exists meetings_visibility_idx on public.meetings (visibility);
create index if not exists tasks_visibility_idx    on public.tasks (visibility);

-- ─── files
drop policy if exists "files all auth" on public.files;
drop policy if exists "files read"     on public.files;
drop policy if exists "files insert"   on public.files;
drop policy if exists "files update"   on public.files;
drop policy if exists "files delete"   on public.files;

create policy "files read" on public.files for select
  using (auth.role() = 'authenticated' and (visibility = 'shared' or public.is_owner()));
create policy "files insert" on public.files for insert
  with check (auth.role() = 'authenticated' and (visibility = 'shared' or public.is_owner()));
create policy "files update" on public.files for update
  using (auth.role() = 'authenticated' and (visibility = 'shared' or public.is_owner()))
  with check (auth.role() = 'authenticated' and (visibility = 'shared' or public.is_owner()));
create policy "files delete" on public.files for delete
  using (auth.role() = 'authenticated' and (visibility = 'shared' or public.is_owner()));

-- ─── notes
drop policy if exists "notes all auth" on public.notes;
drop policy if exists "notes read"     on public.notes;
drop policy if exists "notes insert"   on public.notes;
drop policy if exists "notes update"   on public.notes;
drop policy if exists "notes delete"   on public.notes;

create policy "notes read" on public.notes for select
  using (auth.role() = 'authenticated' and (visibility = 'shared' or public.is_owner()));
create policy "notes insert" on public.notes for insert
  with check (auth.role() = 'authenticated' and (visibility = 'shared' or public.is_owner()));
create policy "notes update" on public.notes for update
  using (auth.role() = 'authenticated' and (visibility = 'shared' or public.is_owner()))
  with check (auth.role() = 'authenticated' and (visibility = 'shared' or public.is_owner()));
create policy "notes delete" on public.notes for delete
  using (auth.role() = 'authenticated' and (visibility = 'shared' or public.is_owner()));

-- ─── meetings
drop policy if exists "meetings all auth" on public.meetings;
drop policy if exists "meetings read"     on public.meetings;
drop policy if exists "meetings insert"   on public.meetings;
drop policy if exists "meetings update"   on public.meetings;
drop policy if exists "meetings delete"   on public.meetings;

create policy "meetings read" on public.meetings for select
  using (auth.role() = 'authenticated' and (visibility = 'shared' or public.is_owner()));
create policy "meetings insert" on public.meetings for insert
  with check (auth.role() = 'authenticated' and (visibility = 'shared' or public.is_owner()));
create policy "meetings update" on public.meetings for update
  using (auth.role() = 'authenticated' and (visibility = 'shared' or public.is_owner()))
  with check (auth.role() = 'authenticated' and (visibility = 'shared' or public.is_owner()));
create policy "meetings delete" on public.meetings for delete
  using (auth.role() = 'authenticated' and (visibility = 'shared' or public.is_owner()));

-- ─── tasks
drop policy if exists "tasks all auth" on public.tasks;
drop policy if exists "tasks read"     on public.tasks;
drop policy if exists "tasks insert"   on public.tasks;
drop policy if exists "tasks update"   on public.tasks;
drop policy if exists "tasks delete"   on public.tasks;

create policy "tasks read" on public.tasks for select
  using (auth.role() = 'authenticated' and (visibility = 'shared' or public.is_owner()));
create policy "tasks insert" on public.tasks for insert
  with check (auth.role() = 'authenticated' and (visibility = 'shared' or public.is_owner()));
create policy "tasks update" on public.tasks for update
  using (auth.role() = 'authenticated' and (visibility = 'shared' or public.is_owner()))
  with check (auth.role() = 'authenticated' and (visibility = 'shared' or public.is_owner()));
create policy "tasks delete" on public.tasks for delete
  using (auth.role() = 'authenticated' and (visibility = 'shared' or public.is_owner()));
