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

-- ===== v1.4.0: nahlasovanie chýb v otázkach a štatistika otázok =====
create table if not exists public.question_reports (
  id uuid primary key default gen_random_uuid(),
  question_id text not null,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  attempt_id uuid,
  note text,
  status text not null default 'new',   -- new | fixed | dismissed
  created_at timestamptz not null default now()
);
create index if not exists question_reports_q_idx on public.question_reports(question_id);
alter table public.question_reports enable row level security;

drop policy if exists "reports: vloženie vlastného" on public.question_reports;
create policy "reports: vloženie vlastného" on public.question_reports for insert with check (user_id = auth.uid());
drop policy if exists "reports: čítanie" on public.question_reports;
create policy "reports: čítanie" on public.question_reports for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "reports: úprava adminom" on public.question_reports;
create policy "reports: úprava adminom" on public.question_reports for update using (public.is_admin()) with check (public.is_admin());
grant select, insert on public.question_reports to authenticated;
grant update on public.question_reports to authenticated;
grant all on public.question_reports to service_role;

-- Štatistika odpovedí na otázky (iba admin): kolikrát sa otázka objavila, koľkokrát bola preskočená
-- a ktorú PÔVODNÚ možnosť (0–3) žiaci volili. Kľúč správnej odpovede v databáze nie je – porovná sa v aplikácii.
create or replace function public.question_stats()
returns table(qid text, shown int, skipped int, c0 int, c1 int, c2 int, c3 int)
language sql security definer set search_path = public stable as $$
  with x as (
    select e.item->>'id' as qid,
           case when jsonb_typeof(a.answers->(e.idx::int - 1)) = 'number'
                then (e.item->'order'->>((a.answers->>(e.idx::int - 1))::int))::int end as orig
    from public.attempts a
    cross join lateral jsonb_array_elements(a.items) with ordinality as e(item, idx)
    where public.is_admin()
  )
  select qid, count(*)::int, (count(*) filter (where orig is null))::int,
         (count(*) filter (where orig = 0))::int, (count(*) filter (where orig = 1))::int,
         (count(*) filter (where orig = 2))::int, (count(*) filter (where orig = 3))::int
  from x group by qid;
$$;
grant execute on function public.question_stats() to authenticated;

-- ===== v1.5.0: admin môže test vyradiť zo štatistiky alebo vymazať =====
alter table public.attempts add column if not exists excluded boolean not null default false;

-- Príznak "excluded" smie meniť iba admin (žiak ho upsertom z fronty nevráti ani nenastaví).
create or replace function public.attempts_guard_excluded() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    if tg_op = 'INSERT' then new.excluded := false;
    else new.excluded := old.excluded; end if;
  end if;
  return new;
end $$;
drop trigger if exists attempts_guard_excluded on public.attempts;
create trigger attempts_guard_excluded before insert or update on public.attempts
  for each row execute function public.attempts_guard_excluded();

drop policy if exists "attempts: úprava adminom" on public.attempts;
create policy "attempts: úprava adminom" on public.attempts for update
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "attempts: mazanie adminom" on public.attempts;
create policy "attempts: mazanie adminom" on public.attempts for delete
  using (public.is_admin());
grant delete on public.attempts to authenticated;

-- štatistika otázok ignoruje vyradené testy
create or replace function public.question_stats()
returns table(qid text, shown int, skipped int, c0 int, c1 int, c2 int, c3 int)
language sql security definer set search_path = public stable as $$
  with x as (
    select e.item->>'id' as qid,
           case when jsonb_typeof(a.answers->(e.idx::int - 1)) = 'number'
                then (e.item->'order'->>((a.answers->>(e.idx::int - 1))::int))::int end as orig
    from public.attempts a
    cross join lateral jsonb_array_elements(a.items) with ordinality as e(item, idx)
    where public.is_admin() and not a.excluded
  )
  select qid, count(*)::int, (count(*) filter (where orig is null))::int,
         (count(*) filter (where orig = 0))::int, (count(*) filter (where orig = 1))::int,
         (count(*) filter (where orig = 2))::int, (count(*) filter (where orig = 3))::int
  from x group by qid;
$$;

-- ============================================================
-- KROK 2 (po vytvorení tvojho admin účtu v Authentication -> Users):
-- nahraď e-mail a spusti zvlášť:
--
--   insert into public.profiles (id, username, display_name, role)
--   select id, 'admin', 'Administrátor', 'admin' from auth.users
--   where email = 'admin@prijimacky.app';
-- ============================================================

-- ===== v1.10.0: administrátor môže obnoviť testy a nahlásenia žiakov zo zálohy =====
drop policy if exists "attempts: vloženie adminom" on public.attempts;
create policy "attempts: vloženie adminom" on public.attempts for insert
  with check (public.is_admin());

drop policy if exists "reports: vloženie adminom" on public.question_reports;
create policy "reports: vloženie adminom" on public.question_reports for insert
  with check (public.is_admin());
