// Záloha údajov zo servera do súboru a doplnenie chýbajúcich záznamov späť.
// Účty a heslá sa zálohovať nedajú; pri obnove sa žiaci priraďujú podľa prihlasovacieho mena.
import { sb } from './api';
import { planKey } from './dash';
import type { Attempt, Profile } from './types';

const PENDING = 'pm_pending';
const ATTEMPT_COLS = ['id', 'user_id', 'kind', 'area', 'mode', 'started_at', 'finished_at', 'duration_sec', 'time_limit_sec', 'score', 'max_score', 'auto_submitted', 'excluded', 'cat_scores', 'items', 'answers'] as const;
const REPORT_COLS = ['id', 'question_id', 'user_id', 'attempt_id', 'note', 'status', 'created_at'] as const;
const MAX_BYTES = 40 * 1024 * 1024;

type Row = Record<string, unknown>;
export interface Backup {
  app: 'prijimacky';
  type: 'web-backup';
  format: 1;
  created: string;
  by: string; // prihlasovacie meno autora zálohy
  users: Pick<Profile, 'id' | 'username' | 'display_name' | 'role'>[];
  attempts: Row[];
  reports: Row[];
  plan: string | null;
}

const pick = (row: Row, cols: readonly string[]) => Object.fromEntries(cols.filter((c) => c in row).map((c) => [c, row[c]]));

/** Všetky riadky tabuľky po stránkach; userId obmedzí výber na jedného používateľa. */
async function all(table: string, userId: string | null): Promise<Row[]> {
  const out: Row[] = [];
  for (let from = 0; ; from += 500) {
    let q = sb!.from(table).select('*');
    if (userId) q = q.eq('user_id', userId);
    const { data, error } = await q.order('id').range(from, from + 499);
    if (error) throw new Error('Údaje sa nepodarilo načítať zo servera: ' + error.message);
    out.push(...((data ?? []) as Row[]));
    if ((data ?? []).length < 500) return out;
  }
}

export async function makeBackup(me: Profile): Promise<Backup> {
  if (!navigator.onLine) throw new Error('Na zálohu treba internet.');
  const admin = me.role === 'admin';
  const own = admin ? null : me.id;
  let users: Profile[] = [me];
  if (admin) {
    const { data, error } = await sb!.from('profiles').select('*');
    if (error) throw new Error('Účty sa nepodarilo načítať: ' + error.message);
    users = data as Profile[];
  }
  let attempts = await all('attempts', own);
  if (!admin) attempts = attempts.filter((a) => !a.excluded);
  // ešte neodoslané výsledky z tohto zariadenia patria do zálohy tiež
  const have = new Set(attempts.map((a) => a.id));
  let waiting: Attempt[] = [];
  try { waiting = JSON.parse(localStorage.getItem(PENDING) || '[]') as Attempt[]; } catch { /* poškodená fronta */ }
  attempts.push(...(waiting.filter((a) => (!a.user_id || a.user_id === me.id) && !have.has(a.id)).map((a) => ({ ...a, user_id: me.id })) as unknown as Row[]));
  return {
    app: 'prijimacky', type: 'web-backup', format: 1, created: new Date().toISOString(), by: me.username,
    users: users.map(({ id, username, display_name, role }) => ({ id, username, display_name, role })),
    attempts: attempts.map((a) => pick(a, ATTEMPT_COLS)),
    reports: (await all('question_reports', own)).map((r) => pick(r, REPORT_COLS)),
    plan: localStorage.getItem(planKey(me.id))
  };
}

export const backupFile = (b: Backup) =>
  new File([JSON.stringify(b)], `prijimacky-zaloha-${b.by}-${b.created.slice(0, 10)}.json`, { type: 'application/json' });

export async function readBackup(file: File): Promise<Backup> {
  const bad = new Error('Toto nie je záloha z aplikácie Prijímačky.');
  if (file.size > MAX_BYTES) throw bad;
  let b: Backup;
  try { b = JSON.parse(await file.text()) as Backup; } catch { throw bad; }
  if (b?.app !== 'prijimacky' || b.type !== 'web-backup' || b.format !== 1 || !Array.isArray(b.users) || !Array.isArray(b.attempts) || !Array.isArray(b.reports)) throw bad;
  b.attempts = b.attempts.filter((a) => typeof a?.id === 'string' && typeof a.started_at === 'string' && Array.isArray(a.items) && Array.isArray(a.answers));
  b.reports = b.reports.filter((r) => typeof r?.id === 'string' && typeof r.question_id === 'string');
  return b;
}

/** Komu na serveri patria údaje zo zálohy: id zo súboru → dnešné id (podľa mena). */
async function matchUsers(b: Backup, me: Profile) {
  let now: Profile[] = [me];
  if (me.role === 'admin') {
    const { data, error } = await sb!.from('profiles').select('*');
    if (error) throw new Error('Účty sa nepodarilo načítať: ' + error.message);
    now = data as Profile[];
  }
  const byName = new Map(now.map((u) => [u.username, u.id]));
  const map = new Map<unknown, string>();
  const missing: string[] = [];
  for (const u of b.users) {
    const id = byName.get(u.username);
    if (id) map.set(u.id, id);
    else if (me.role === 'admin' && b.attempts.some((a) => a.user_id === u.id)) missing.push(u.username);
  }
  return { map, missing };
}

async function addMissing(table: string, rows: Row[]): Promise<number> {
  let added = 0;
  for (let i = 0; i < rows.length; i += 100) {
    const { data, error } = await sb!.from(table).upsert(rows.slice(i, i + 100), { onConflict: 'id', ignoreDuplicates: true, defaultToNull: false }).select('id');
    if (error) {
      if (/row-level security|permission/i.test(error.message)) throw new Error('Server obnovu nepovolil. Administrátor musí v Supabase spustiť súbor supabase/migration-1.10.0.sql.');
      throw new Error('Obnova zlyhala: ' + error.message);
    }
    added += data?.length ?? 0;
  }
  return added;
}

export interface Restored { attempts: number; reports: number; plan: boolean; missing: string[] }

/** Doplní na server iba to, čo tam chýba. Existujúce záznamy nemení a nič nemaže. */
export async function restoreBackup(b: Backup, me: Profile): Promise<Restored> {
  if (!navigator.onLine) throw new Error('Na obnovu treba internet.');
  const { map, missing } = await matchUsers(b, me);
  const mine = (rows: Row[]) => rows.filter((r) => map.has(r.user_id)).map((r) => ({ ...r, user_id: map.get(r.user_id)! }));
  const attempts = await addMissing('attempts', mine(b.attempts).map((a) => pick(a, ATTEMPT_COLS)));
  const reports = await addMissing('question_reports', mine(b.reports).map((r) => pick(r, REPORT_COLS)));
  const plan = !!b.plan && b.by === me.username && !localStorage.getItem(planKey(me.id));
  if (plan) localStorage.setItem(planKey(me.id), b.plan!);
  return { attempts, reports, plan, missing };
}
