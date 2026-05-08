-- ─────────────────────────────────────────────────────────────────────────────
-- Paddle · esquema inicial
-- Pega este SQL completo en Supabase → SQL Editor → New query → Run
-- ─────────────────────────────────────────────────────────────────────────────

-- Extensions
create extension if not exists "uuid-ossp";

-- ─────────────────────────────────────────────────────────────────────────────
-- profiles  (perfil 1:1 con auth.users)
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text,
  role text not null default 'member' check (role in ('owner', 'member')),
  created_at timestamptz not null default now()
);

-- Trigger: cuando se crea un usuario en auth, crea su perfil
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ─────────────────────────────────────────────────────────────────────────────
-- files  (archivos subidos a cualquier sección)
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.files (
  id uuid primary key default uuid_generate_v4(),
  section text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  kind text not null check (kind in ('image', 'video', 'pdf', 'document', 'other')),
  storage_path text not null,
  thumbnail_path text,
  size_bytes bigint not null default 0,
  notes text,
  tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists files_section_idx on public.files (section, created_at desc);
create index if not exists files_user_idx on public.files (user_id);
create index if not exists files_tags_idx on public.files using gin (tags);

-- ─────────────────────────────────────────────────────────────────────────────
-- notes  (notas largas asociadas a una sección)
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.notes (
  id uuid primary key default uuid_generate_v4(),
  section text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  content text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists notes_section_idx on public.notes (section, created_at desc);

-- ─────────────────────────────────────────────────────────────────────────────
-- meetings
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.meetings (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  meeting_date date not null,
  attendees text[] not null default '{}',
  notes text not null default '',
  action_items text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists meetings_date_idx on public.meetings (meeting_date desc);

-- ─────────────────────────────────────────────────────────────────────────────
-- tasks
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.tasks (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  section text,
  due_date date,
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  created_at timestamptz not null default now()
);

create index if not exists tasks_status_idx on public.tasks (status, due_date);
create index if not exists tasks_section_idx on public.tasks (section);

-- ─────────────────────────────────────────────────────────────────────────────
-- Row Level Security
-- ─────────────────────────────────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.files enable row level security;
alter table public.notes enable row level security;
alter table public.meetings enable row level security;
alter table public.tasks enable row level security;

-- profiles: cada user lee/edita lo suyo
drop policy if exists "profiles read own" on public.profiles;
create policy "profiles read own" on public.profiles
  for select using (auth.uid() = id);
drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles
  for update using (auth.uid() = id);

-- Resto de tablas: cualquier usuario autenticado lee y escribe (modelo simple
-- founder + socio). Si quieres aislar por user_id, cambia `using (true)` por
-- `using (auth.uid() = user_id)`.
drop policy if exists "files all auth" on public.files;
create policy "files all auth" on public.files
  for all using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "notes all auth" on public.notes;
create policy "notes all auth" on public.notes
  for all using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "meetings all auth" on public.meetings;
create policy "meetings all auth" on public.meetings
  for all using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "tasks all auth" on public.tasks;
create policy "tasks all auth" on public.tasks
  for all using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- ─────────────────────────────────────────────────────────────────────────────
-- Storage bucket (los archivos físicos viven aquí)
-- Ejecuta esto APARTE — Supabase no permite crear buckets vía SQL en todos los
-- planes. Si falla, créalo desde la UI: Storage → New bucket → 'paddle' (private).
-- ─────────────────────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public)
values ('paddle', 'paddle', false)
on conflict (id) do nothing;

drop policy if exists "paddle bucket auth read" on storage.objects;
create policy "paddle bucket auth read" on storage.objects
  for select using (bucket_id = 'paddle' and auth.role() = 'authenticated');

drop policy if exists "paddle bucket auth write" on storage.objects;
create policy "paddle bucket auth write" on storage.objects
  for insert with check (bucket_id = 'paddle' and auth.role() = 'authenticated');

drop policy if exists "paddle bucket auth update" on storage.objects;
create policy "paddle bucket auth update" on storage.objects
  for update using (bucket_id = 'paddle' and auth.role() = 'authenticated');

drop policy if exists "paddle bucket auth delete" on storage.objects;
create policy "paddle bucket auth delete" on storage.objects
  for delete using (bucket_id = 'paddle' and auth.role() = 'authenticated');
