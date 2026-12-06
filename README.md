# Prijímačky – príprava na prijímacie skúšky

Webová aplikácia (PWA) s bankou otázok, časovanými testami (10–60 min) a admin rozhraním.

## Štruktúra
- `src/` – aplikácia (Svelte + TypeScript + Vite)
- `public/questions.json` – overená banka otázok (generuje `npm run bank`)
- `content/` – zdrojové dávky otázok (`raw`), výsledky nezávislej kontroly (`checks`, `verdicts.json`, `review.md`)
- `supabase/setup.sql` – databáza (tabuľky + zabezpečenie RLS)
- `supabase/functions/admin-users/` – serverová funkcia na vytváranie účtov

## Nastavenie Supabase (jednorazovo)
1. Na supabase.com vytvor bezplatný projekt (región EU).
2. **SQL Editor** → vlož celý `supabase/setup.sql` → Run.
3. **Authentication → Providers → Email**: vypni „Confirm email“. (Pozn.: ak ponúka „Allow new users to sign up“, vypni aj to – účty vytvára len admin.)
4. **Authentication → Users → Add user**: e-mail `admin@prijimacky.app` + zvoľ heslo, zaškrtni „Auto Confirm User“.
5. V SQL Editore spusti (krok 2 z konca `setup.sql`):
   ```sql
   insert into public.profiles (id, username, display_name, role)
   select id, 'admin', 'Administrátor', 'admin' from auth.users where email = 'admin@prijimacky.app';
   ```
6. **Edge Functions → Deploy a new function** (cez editor v prehliadači), názov presne `admin-users`, vlož obsah `supabase/functions/admin-users/index.ts`. V nastaveniach funkcie nechaj zapnuté „Verify JWT“.
7. **Project Settings → API**: skopíruj `Project URL` a `anon public` kľúč do `src/config.ts` (NIKDY nevkladaj `service_role` kľúč).

## Nasadenie na GitHub Pages
1. Nový repozitár na GitHube, pushni tento priečinok do vetvy `main`.
2. **Settings → Pages → Source: GitHub Actions**.
3. Po behu workflowu bude aplikácia na `https://<meno>.github.io/<repo>/`.
4. Na telefóne otvor adresu → Zdieľať → „Pridať na plochu“.

## Aktualizácia banky otázok
`npm run bank` (použije len otázky, ktoré prešli kontrolou) → commit → push.
