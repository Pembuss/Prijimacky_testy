import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { EMAIL_DOMAIN, SUPABASE_ANON_KEY, SUPABASE_URL } from '../config';
import type { ActiveTest, Attempt, Profile } from './types';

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
  const { error } = await sb.auth.signInWithPassword({ email: toEmail(username), password });
  if (error) return /invalid/i.test(error.message) ? 'Nesprávne meno alebo heslo.' : error.message;
  return null;
}
export const signOut = async () => { await sb?.auth.signOut(); };

export async function loadProfile(): Promise<Profile | null> {
  if (!sb) return null;
  const { data: u } = await sb.auth.getUser();
  if (!u.user) return null;
  const { data, error } = await sb.from('profiles').select('*').eq('id', u.user.id).single();
  if (error) throw error;
  return data as Profile;
}

export async function changeOwnPassword(pw: string): Promise<string | null> {
  if (!sb) return 'Nie je pripojený server.';
  const { error } = await sb.auth.updateUser({ password: pw });
  return error ? error.message : null;
}

// ---------- pokusy ----------
export async function saveAttempt(a: Attempt): Promise<void> {
  if (!sb) {
    const all = readJson<Attempt[]>(LS_ATTEMPTS, []);
    all.push(a);
    localStorage.setItem(LS_ATTEMPTS, JSON.stringify(all));
    return;
  }
  const { data: u } = await sb.auth.getUser();
  const row = {
    id: a.id, user_id: u.user?.id, kind: a.kind ?? 'test', area: a.area ?? null, mode: a.mode, started_at: a.started_at, finished_at: a.finished_at,
    duration_sec: a.duration_sec, time_limit_sec: a.time_limit_sec, score: a.score, max_score: a.max_score,
    auto_submitted: a.auto_submitted, cat_scores: a.cat_scores, items: a.items, answers: a.answers
  };
  const { error } = await sb.from('attempts').upsert(row);
  if (error) {
    // offline alebo chyba siete: uložíme do fronty a skúsime neskôr
    const q = readJson<Attempt[]>(LS_PENDING, []);
    if (!q.some((x) => x.id === a.id)) q.push(a);
    localStorage.setItem(LS_PENDING, JSON.stringify(q));
    throw error;
  }
}

export async function flushPending(): Promise<number> {
  const q = readJson<Attempt[]>(LS_PENDING, []);
  if (!q.length || !sb) return 0;
  const left: Attempt[] = [];
  for (const a of q) {
    try { await saveAttempt(a); } catch { left.push(a); }
  }
  localStorage.setItem(LS_PENDING, JSON.stringify(left));
  return q.length - left.length;
}
export const pendingCount = () => readJson<Attempt[]>(LS_PENDING, []).length;

export async function listMyAttempts(): Promise<Attempt[]> {
  if (!sb) return readJson<Attempt[]>(LS_ATTEMPTS, []).map(strip).sort((a, b) => b.started_at.localeCompare(a.started_at));
  const { data, error } = await sb.from('attempts').select(LIST_COLS).eq('excluded', false).order('started_at', { ascending: false });
  if (error) throw error;
  return data as Attempt[];
}
const strip = (a: Attempt): Attempt => { const { items, answers, ...r } = a; return r as Attempt; };

/** ID otázok, ktoré používateľ už videl (aby sa opakovali čo najneskôr). */
export async function seenQuestionIds(): Promise<Set<string>> {
  const seen = new Set<string>();
  if (!sb) {
    for (const a of readJson<Attempt[]>(LS_ATTEMPTS, [])) a.items?.forEach((i) => seen.add(i.id));
    return seen;
  }
  const { data } = await sb.from('attempts').select('items').eq('excluded', false).order('started_at', { ascending: false }).limit(30);
  for (const r of data ?? []) (r.items as { id: string }[] | null)?.forEach((i) => seen.add(i.id));
  return seen;
}

/** Posledné pokusy aj s otázkami a odpoveďami (na opakovanie chýb). */
export async function recentAttemptsFull(limit = 40): Promise<Attempt[]> {
  if (!sb) return readJson<Attempt[]>(LS_ATTEMPTS, []).sort((a, b) => b.started_at.localeCompare(a.started_at)).slice(0, limit);
  const { data, error } = await sb.from('attempts').select('id,started_at,items,answers').eq('excluded', false).order('started_at', { ascending: false }).limit(limit);
  if (error) throw error;
  return data as Attempt[];
}

export async function getAttempt(id: string): Promise<Attempt> {
  if (!sb) {
    const a = readJson<Attempt[]>(LS_ATTEMPTS, []).find((x) => x.id === id);
    if (!a) throw new Error('Pokus sa nenašiel.');
    return a;
  }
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
  const { data, error } = await sb!.from('attempts').select(LIST_COLS).order('started_at', { ascending: false }).limit(5000);
  if (error) throw error;
  return data as Attempt[];
}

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
  const { data: u } = await sb.auth.getUser();
  const { error } = await sb.from('question_reports').insert({ question_id, user_id: u.user?.id, attempt_id: attempt_id ?? null, note: note.trim() || null });
  if (error) throw error;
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
  const { data, error } = await sb!.rpc('question_stats');
  if (error) throw error;
  return data as QStat[];
}
