-- Spusti v Supabase: SQL Editor -> New query -> vlož celý obsah -> Run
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

