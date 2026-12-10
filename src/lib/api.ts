import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { EMAIL_DOMAIN, SUPABASE_ANON_KEY, SUPABASE_URL } from '../config';
import type { ActiveTest, Attempt, Profile } from './types';
import { kvGet, kvSet } from './offline';

// V dev režime sa dá vynútiť lokálny režim (localStorage pm_force_local) na testovanie bez servera.
export const configured = !!(SUPABASE_URL && SUPABASE_ANON_KEY) && !(import.meta.env.DEV && localStorage.getItem('pm_force_local'));
export const sb: SupabaseClient | null = configured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } })
  : null;

const toEmail = (username: string) => `${username.trim().toLowerCase()}@${EMAIL_DOMAIN}`;
const LIST_COLS = 'id,user_id,kind,area,mode,started_at,finished_at,duration_sec,time_limit_sec,score,max_score,auto_submitted,excluded,cat_scores';

// ---------- lokálne úložisko ----------
const LS_ATTEMPTS = 'pm_attempts_local';
const LS_PENDING = 'pm_pending';
const LS_ACTIVE = 'pm_active';
const LS_PROFILE = 'pm_profile';
const readJson = <T>(k: string, d: T): T => {
  try { return JSON.parse(localStorage.getItem(k) || '') as T; } catch { return d; }
};

export const activeStore = {
  get: () => readJson<ActiveTest | null>(LS_ACTIVE, null),
  set: (a: ActiveTest) => localStorage.setItem(LS_ACTIVE, JSON.stringify(a)),
  clear: () => localStorage.removeItem(LS_ACTIVE)
};

// ---------- prihlásenie ----------
export async function signIn(username: string, password: string): Promise<string | null> {
  if (!sb) return null;
  const attempt = (pw: string) => sb!.auth.signInWithPassword({ email: toEmail(username), password: pw });
  let { error } = await attempt(password);
  // medzera pred/za heslom býva z kopírovania pozvánky alebo z klávesnice telefónu
  if (error && /invalid/i.test(error.message) && password.trim() !== password) ({ error } = await attempt(password.trim()));
  if (!error) return null;
  if (/invalid/i.test(error.message)) return 'Nesprávne meno alebo heslo.';
  if (isNetworkError(error)) return 'Nepodarilo sa pripojiť. Skontroluj internet a skús znova.';
  return 'Prihlásenie zlyhalo, skús to o chvíľu znova.';
}
const isNetworkError = (e: { name?: string; message?: string }) => e.name === 'AuthRetryableFetchError' || /fetch|network|load failed/i.test(e.message ?? '');
export const forgetProfile = () => localStorage.removeItem(LS_PROFILE);
export const signOut = async () => {
  forgetProfile();
  await sb?.auth.signOut({ scope: 'local' });
};

const cachedProfile = () => readJson<Profile | null>(LS_PROFILE, null);

export async function loadProfile(): Promise<Profile | null> {
  if (!sb) return null;
  const { data: u } = await sb.auth.getUser();
  if (!u.user) return null;
  const { data, error } = await sb.from('profiles').select('*').eq('id', u.user.id).single();
  if (error) throw error;
  localStorage.setItem(LS_PROFILE, JSON.stringify(data));
  return data as Profile;
}

/** Profil po spustení appky. Bez internetu použije naposledy uložený, aby sa žiak nemusel znova prihlasovať. */
export async function restoreProfile(): Promise<Profile | null> {
  if (!sb) return null;
  const online = async (): Promise<Profile | null> => {
    const { data, error } = await sb!.auth.getSession();
    const cached = cachedProfile();
    if (!data.session) return error && isNetworkError(error) ? cached : null;
    const uid = data.session.user.id;
    const res = await sb!.from('profiles').select('*').eq('id', uid).single();
    if (res.error) return cached?.id === uid ? cached : null;
    localStorage.setItem(LS_PROFILE, JSON.stringify(res.data));
    return res.data as Profile;
  };
  if (!navigator.onLine && cachedProfile()) return cachedProfile();
  // pri zlom signáli nečakáme donekonečna
  const slow = new Promise<Profile | null>((ok) => setTimeout(() => ok(cachedProfile()), 6000));
  return Promise.race([online().catch(() => cachedProfile()), slow]);
}

export async function changeOwnPassword(pw: string): Promise<string | null> {
  if (!sb) return 'Nie je pripojený server.';
  const { error } = await sb.auth.updateUser({ password: pw });
  return error ? error.message : null;
}

// ---------- pokusy ----------
/** Prihlásený používateľ z uloženej relácie (funguje aj offline). */
async function myId(): Promise<string | undefined> {
  const { data, error } = await sb!.auth.getSession();
  return data.session?.user.id ?? (error && isNetworkError(error) ? cachedProfile()?.id : undefined);
}

/** Server vracia najviac 1000 riadkov na dopyt, preto čítame po stránkach. */
async function allRows<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error) throw error;
    const rows = (data ?? []) as T[];
    out.push(...rows);
    if (rows.length < 1000) return out;
  }
}

const pendingList = () => readJson<Attempt[]>(LS_PENDING, []);
/** Neodoslané výsledky daného používateľa (staršie záznamy bez user_id patria prihlásenému). */
const pendingOf = (uid?: string) => pendingList().filter((a) => !a.user_id || a.user_id === uid);

export async function saveAttempt(a: Attempt): Promise<void> {
  if (!sb) {
    const all = readJson<Attempt[]>(LS_ATTEMPTS, []);
    all.push(a);
    localStorage.setItem(LS_ATTEMPTS, JSON.stringify(all));
    return;
  }
  const uid = a.user_id ?? (await myId());
  const dequeue = () => localStorage.setItem(LS_PENDING, JSON.stringify(pendingList().filter((x) => x.id !== a.id)));
  // do fronty ešte pred odoslaním: ak sa appka zavrie počas pomalého prenosu, výsledok sa nestratí
  const queued = pendingList();
  if (!queued.some((x) => x.id === a.id)) localStorage.setItem(LS_PENDING, JSON.stringify([...queued, { ...a, user_id: uid }]));
  const row = {
    id: a.id, user_id: uid, kind: a.kind ?? 'test', area: a.area ?? null, mode: a.mode, started_at: a.started_at, finished_at: a.finished_at,
    duration_sec: a.duration_sec, time_limit_sec: a.time_limit_sec, score: a.score, max_score: a.max_score,
    auto_submitted: a.auto_submitted, cat_scores: a.cat_scores, items: a.items, answers: a.answers
  };
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 15000);
  const { error } = await sb.from('attempts').upsert(row).abortSignal(stop.signal);
  clearTimeout(timer);
  if (error) throw error; // ostáva vo fronte, skúsime neskôr
  if (uid) await remember(uid, { ...a, user_id: uid });
  dequeue();
}

let flushing: Promise<number> | null = null;
/** Odošle iba výsledky prihláseného používateľa – cudzie čakajú, kým sa prihlási ich vlastník. */
export function flushPending(): Promise<number> {
  return (flushing ??= sendQueued().finally(() => (flushing = null)));
}
async function sendQueued(): Promise<number> {
  await flushReports().catch(() => {});
  if (!sb || !navigator.onLine || !pendingList().length) return 0;
  const uid = await myId();
  if (!uid) return 0;
  let sent = 0;
  for (const a of pendingOf(uid)) {
    try {
      await saveAttempt({ ...a, user_id: uid });
      sent++;
    } catch { /* ostáva vo fronte */ }
  }
  return sent;
}
export async function pendingCount(): Promise<number> {
  return sb ? pendingOf(await myId()).length : 0;
}

// Vlastné testy: zo servera, a bez internetu z kópie v zariadení. Neodoslané výsledky sa vždy pridajú.
const newest = (a: Attempt, b: Attempt) => b.started_at.localeCompare(a.started_at);
const MINE_COLS = LIST_COLS + ',items,answers';
const historyKey = (uid: string) => 'history:' + uid;

async function remember(uid: string, a: Attempt) {
  const rows = (await kvGet<Attempt[]>(historyKey(uid))) ?? [];
  await kvSet(historyKey(uid), [a, ...rows.filter((x) => x.id !== a.id)]);
}

async function myRows(uid: string): Promise<Attempt[]> {
  const cached = () => kvGet<Attempt[]>(historyKey(uid)).then((r) => r ?? []);
  const server = async () => {
    // filter na user_id je nutný: admin má podľa pravidiel databázy prístup k testom všetkých
    const rows = await allRows<Attempt>((f, t) => sb!.from('attempts').select(MINE_COLS).eq('user_id', uid).eq('excluded', false).order('started_at', { ascending: false }).order('id').range(f, t));
    await kvSet(historyKey(uid), rows);
    return rows;
  };
  let rows: Attempt[];
  if (!navigator.onLine) rows = await cached();
  else {
    const slow = new Promise<Attempt[]>((ok) => setTimeout(() => void cached().then((r) => r.length && ok(r)), 5000));
    rows = await Promise.race([server().catch(cached), slow]);
  }
  const have = new Set(rows.map((a) => a.id));
  return [...pendingOf(uid).filter((a) => !have.has(a.id)), ...rows].sort(newest);
}

export async function listMyAttempts(): Promise<Attempt[]> {
  if (!sb) return readJson<Attempt[]>(LS_ATTEMPTS, []).map(strip).sort(newest);
  const uid = await myId();
  return uid ? (await myRows(uid)).map(strip) : [];
}
const strip = (a: Attempt): Attempt => { const { items, answers, ...r } = a; return r as Attempt; };

const HISTORY_COLS = 'id,kind,area,mode,started_at,duration_sec,items,answers';

/** Celá história prihláseného používateľa s otázkami a odpoveďami, od najnovšej. */
export async function myHistory(): Promise<Attempt[]> {
  if (!sb) return readJson<Attempt[]>(LS_ATTEMPTS, []).sort(newest);
  const uid = await myId();
  return uid ? myRows(uid) : [];
}

export async function getAttempt(id: string): Promise<Attempt> {
  if (!sb) {
    const a = readJson<Attempt[]>(LS_ATTEMPTS, []).find((x) => x.id === id);
    if (!a) throw new Error('Pokus sa nenašiel.');
    return a;
  }
  const uid = await myId();
  const local = async () => pendingOf(uid).find((x) => x.id === id) ?? (uid ? (await kvGet<Attempt[]>(historyKey(uid)))?.find((x) => x.id === id) : undefined);
  const saved = await local();
  if (saved) return saved;
  const { data, error } = await sb.from('attempts').select('*').eq('id', id).single();
  if (error) throw error;
  return data as Attempt;
}

// ---------- admin ----------
export async function adminListUsers(): Promise<Profile[]> {
  const { data, error } = await sb!.from('profiles').select('*').order('created_at', { ascending: true });
  if (error) throw error;
  return data as Profile[];
}

export async function adminListAttempts(): Promise<Attempt[]> {
  return allRows<Attempt>((f, t) => sb!.from('attempts').select(LIST_COLS).order('started_at', { ascending: false }).order('id').range(f, t));
}
/** História jedného žiaka (aj vyradené testy – filtrujú sa podľa aktuálneho stavu v aplikácii). */
export const adminUserHistory = (uid: string) =>
  allRows<Attempt>((f, t) => sb!.from('attempts').select(HISTORY_COLS).eq('user_id', uid).order('started_at', { ascending: false }).order('id').range(f, t));

/** Vyradí test zo štatistiky (alebo ho vráti späť). */
export async function adminSetExcluded(id: string, excluded: boolean) {
  const { data, error } = await sb!.from('attempts').update({ excluded }).eq('id', id).select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('Test sa nepodarilo upraviť (chýba oprávnenie – je spustená migrácia databázy 1.5.0?).');
}
/** Natrvalo vymaže test. */
export async function adminDeleteAttempt(id: string) {
  const { data, error } = await sb!.from('attempts').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('Test sa nepodarilo vymazať (chýba oprávnenie – je spustená migrácia databázy 1.5.0?).');
}

async function adminCall(body: Record<string, unknown>) {
  const { data, error } = await sb!.functions.invoke('admin-users', { body });
  if (error) {
    let msg = error.message;
    try { const j = await (error as any).context?.json?.(); if (j?.error) msg = j.error; } catch { /* ignore */ }
    throw new Error(msg);
  }
  if (data?.error) throw new Error(data.error);
  return data;
}
export const adminCreateUser = (username: string, password: string, display_name: string) =>
  adminCall({ action: 'create', username: username.trim().toLowerCase(), password, display_name, email: toEmail(username) });
export const adminResetPassword = (id: string, password: string) => adminCall({ action: 'reset', id, password });
export const adminDeleteUser = (id: string) => adminCall({ action: 'delete', id });

// ---------- nahlasovanie chýb v otázkach ----------
export interface Report { id: string; question_id: string; user_id: string; attempt_id: string | null; note: string | null; status: 'new' | 'fixed' | 'dismissed'; created_at: string }
const LS_REPORTS = 'pm_reports_local';

export async function reportQuestion(question_id: string, note: string, attempt_id?: string): Promise<void> {
  if (!sb) {
    const all = readJson<Report[]>(LS_REPORTS, []);
    all.push({ id: crypto.randomUUID(), question_id, user_id: 'local', attempt_id: attempt_id ?? null, note, status: 'new', created_at: new Date().toISOString() });
    localStorage.setItem(LS_REPORTS, JSON.stringify(all));
    return;
  }
  const row = { question_id, user_id: await myId(), attempt_id: attempt_id ?? null, note: note.trim() || null };
  const { error } = navigator.onLine ? await sb.from('question_reports').insert(row) : { error: true };
  // bez internetu nahlásenie počká v zariadení a odošle sa s výsledkami
  if (error) localStorage.setItem(LS_REPORT_QUEUE, JSON.stringify([...readJson<object[]>(LS_REPORT_QUEUE, []), row]));
}

const LS_REPORT_QUEUE = 'pm_reports_pending';
async function flushReports() {
  if (!sb || !navigator.onLine) return;
  const uid = await myId();
  const all = readJson<{ user_id?: string }[]>(LS_REPORT_QUEUE, []);
  const keep: object[] = [];
  for (const row of all) {
    if (row.user_id !== uid || (await sb.from('question_reports').insert(row)).error) keep.push(row);
  }
  if (all.length) localStorage.setItem(LS_REPORT_QUEUE, JSON.stringify(keep));
}

export async function adminListReports(): Promise<Report[]> {
  const { data, error } = await sb!.from('question_reports').select('*').order('created_at', { ascending: false }).limit(1000);
  if (error) throw error;
  return data as Report[];
}
export async function adminSetReportStatus(id: string, status: Report['status']) {
  const { error } = await sb!.from('question_reports').update({ status }).eq('id', id);
  if (error) throw error;
}
export interface QStat { qid: string; shown: number; skipped: number; c0: number; c1: number; c2: number; c3: number }
export async function adminQuestionStats(): Promise<QStat[]> {
  return allRows<QStat>((f, t) => sb!.rpc('question_stats').order('qid').range(f, t));
}
