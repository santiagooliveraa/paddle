-- ─────────────────────────────────────────────────────────────────────────────
-- Paddle · módulo Progreso (entradas diarias + comentarios + evaluaciones)
-- ─────────────────────────────────────────────────────────────────────────────

-- Helper: bump updated_at on update
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ─── progress_entries ─── el reporte diario de cada usuario
create table if not exists public.progress_entries (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null default current_date,
  title text not null,
  description text not null default '',
  section text,
  items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists progress_entries_date_idx
  on public.progress_entries (entry_date desc, created_at desc);
create index if not exists progress_entries_user_idx
  on public.progress_entries (user_id);

drop trigger if exists progress_entries_touch on public.progress_entries;
create trigger progress_entries_touch
  before update on public.progress_entries
  for each row execute procedure public.touch_updated_at();

-- ─── progress_comments ─── comentarios públicos (todos los ven)
create table if not exists public.progress_comments (
  id uuid primary key default uuid_generate_v4(),
  entry_id uuid not null references public.progress_entries(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  content text not null check (length(content) > 0),
  created_at timestamptz not null default now()
);
create index if not exists progress_comments_entry_idx
  on public.progress_comments (entry_id, created_at);

-- ─── progress_evaluations ─── solo Santi (owner) ve y edita
create table if not exists public.progress_evaluations (
  id uuid primary key default uuid_generate_v4(),
  entry_id uuid not null unique references public.progress_entries(id) on delete cascade,
  rating smallint check (rating between 1 and 5),
  private_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists progress_evaluations_touch on public.progress_evaluations;
create trigger progress_evaluations_touch
  before update on public.progress_evaluations
  for each row execute procedure public.touch_updated_at();

-- ─── files: permitir adjuntar a una entrada de progreso
alter table public.files
  add column if not exists progress_entry_id uuid references public.progress_entries(id) on delete cascade;
create index if not exists files_progress_entry_idx
  on public.files (progress_entry_id) where progress_entry_id is not null;

-- ─── Row Level Security
alter table public.progress_entries enable row level security;
alter table public.progress_comments enable row level security;
alter table public.progress_evaluations enable row level security;

-- entries: cualquier usuario autenticado puede leer y escribir
drop policy if exists "progress_entries all auth" on public.progress_entries;
create policy "progress_entries all auth" on public.progress_entries
  for all using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- comments: lectura para todos los autenticados; escribir/editar/borrar solo lo propio
drop policy if exists "progress_comments read all" on public.progress_comments;
create policy "progress_comments read all" on public.progress_comments
  for select using (auth.role() = 'authenticated');

drop policy if exists "progress_comments insert self" on public.progress_comments;
create policy "progress_comments insert self" on public.progress_comments
  for insert with check (auth.role() = 'authenticated' and user_id = auth.uid());

drop policy if exists "progress_comments update self" on public.progress_comments;
create policy "progress_comments update self" on public.progress_comments
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "progress_comments delete self" on public.progress_comments;
create policy "progress_comments delete self" on public.progress_comments
  for delete using (user_id = auth.uid());

-- evaluations: SOLO usuarios con role='owner' en profiles pueden leer/editar
drop policy if exists "progress_evaluations owner only" on public.progress_evaluations;
create policy "progress_evaluations owner only" on public.progress_evaluations
  for all
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'owner'))
  with check (exists (select 1 from public.profiles where id = auth.uid() and role = 'owner'));

-- ─── profiles: política extra para que cualquier auth user lea emails y nombres
-- (necesario para mostrar quién creó cada entrada en la timeline)
drop policy if exists "profiles read all auth" on public.profiles;
create policy "profiles read all auth" on public.profiles
  for select using (auth.role() = 'authenticated');
