-- Spusti v Supabase: SQL Editor -> New query -> vlož celý obsah -> Run
-- ===== v1.10.0: administrátor môže obnoviť testy a nahlásenia žiakov zo zálohy =====
drop policy if exists "attempts: vloženie adminom" on public.attempts;
create policy "attempts: vloženie adminom" on public.attempts for insert
  with check (public.is_admin());

drop policy if exists "reports: vloženie adminom" on public.question_reports;
create policy "reports: vloženie adminom" on public.question_reports for insert
  with check (public.is_admin());
