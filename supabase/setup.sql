-- ============================================================
-- Prijímačky – nastavenie databázy Supabase
-- Spusti CELÝ tento súbor v Supabase: SQL Editor -> New query -> Run
-- ============================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text,
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.attempts (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  mode int not null,
  started_at timestamptz not null,
  finished_at timestamptz not null,
  duration_sec int not null,
  time_limit_sec int not null,
  score int not null,
  max_score int not null,
  auto_submitted boolean not null default false,
  cat_scores jsonb not null default '{}'::jsonb,
  items jsonb not null,
  answers jsonb not null,
  kind text not null default 'test',   -- test | area | mistakes | weak
  area text,                           -- kód oblasti pri cvičení z jednej oblasti
  created_at timestamptz not null default now()
);
-- migrácia pre už existujúcu databázu (v1.2.0)
alter table public.attempts add column if not exists kind text not null default 'test';
alter table public.attempts add column if not exists area text;
create index if not exists attempts_user_idx on public.attempts(user_id, started_at desc);

-- Pomocná funkcia: je prihlásený používateľ admin? (security definer, aby sa RLS nezacyklilo)
create or replace function public.is_admin() returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

alter table public.profiles enable row level security;
alter table public.attempts enable row level security;

drop policy if exists "profiles: vlastný alebo admin" on public.profiles;
create policy "profiles: vlastný alebo admin" on public.profiles for select
  using (id = auth.uid() or public.is_admin());

-- Používateľ vidí a pridáva len svoje pokusy, admin vidí všetky.
drop policy if exists "attempts: čítanie" on public.attempts;
create policy "attempts: čítanie" on public.attempts for select
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "attempts: vloženie vlastného" on public.attempts;
create policy "attempts: vloženie vlastného" on public.attempts for insert
  with check (user_id = auth.uid());

-- upsert (opakované odoslanie z offline fronty) potrebuje aj update vlastného riadka
drop policy if exists "attempts: update vlastného" on public.attempts;
create policy "attempts: update vlastného" on public.attempts for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());


-- Oprávnenia pre API roly (RLS ďalej obmedzuje, kto čo vidí)
grant usage on schema public to anon, authenticated, service_role;
grant select on public.profiles to authenticated;
grant select, insert, update on public.attempts to authenticated;
grant all on public.profiles, public.attempts to service_role;

-- ============================================================
-- KROK 2 (po vytvorení tvojho admin účtu v Authentication -> Users):
-- nahraď e-mail a spusti zvlášť:
--
--   insert into public.profiles (id, username, display_name, role)
--   select id, 'admin', 'Administrátor', 'admin' from auth.users
--   where email = 'admin@prijimacky.app';
-- ============================================================
