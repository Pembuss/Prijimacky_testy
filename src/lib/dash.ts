// Výpočty pre prehľadové obrazovky.
import { CAT_NAMES, KIND_NAMES, type Attempt } from './types';

export const kindLabel = (a: Attempt) => (a.kind && a.kind !== 'test' ? KIND_NAMES[a.kind] + (a.area ? ` · ${CAT_NAMES[a.area]}` : '') : `Test ${a.mode} min`);
export const when = (iso: string) => new Date(iso).toLocaleString('sk-SK', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
export const dur = (sec: number) => `${Math.floor((sec || 0) / 60)}:${String(Math.round((sec || 0) % 60)).padStart(2, '0')}`;

export const pctOf = (a: Attempt) => (a.max_score ? Math.round((a.score / a.max_score) * 100) : 0);
export const average = (list: Attempt[]) => (list.length ? Math.round(list.reduce((s, a) => s + pctOf(a), 0) / list.length) : null);
/** Slovenské skloňovanie: 1 deň, 2 dni, 5 dní. */
export const plural = (n: number, one: string, few: string, many: string) => `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;
export const fmtMin = (sec: number) => {
  const m = Math.round(sec / 60);
  if (!m && sec > 0) return '<1 min';
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`;
};
const key = (d: Date) => d.toLocaleDateString('sv-SE');

/** Čas testovania v jednotlivých dňoch aktuálneho týždňa (Po–Ne). */
export function week(attempts: Attempt[], now = new Date()) {
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  return ['Po', 'Ut', 'St', 'Št', 'Pi', 'So', 'Ne'].map((name, i) => {
    const k = key(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i));
    const tests = attempts.filter((a) => key(new Date(a.started_at)) === k);
    return { name, key: k, today: k === key(now), tests, sec: tests.reduce((s, a) => s + (a.duration_sec || 0), 0) };
  });
}
export const weekSec = (attempts: Attempt[]) => week(attempts).reduce((s, d) => s + d.sec, 0);

export interface Plan { days?: number[]; time?: string; minutes?: number; until?: string; alarm?: number; at?: number }
export const planKey = (profileId: string) => 'pm_plan:' + profileId;
export function loadPlan(profileId: string): Plan {
  const old = localStorage.getItem('pm_plan');
  if (old && !localStorage.getItem(planKey(profileId))) {
    localStorage.setItem(planKey(profileId), old);
    localStorage.removeItem('pm_plan');
  }
  try { return JSON.parse(localStorage.getItem(planKey(profileId)) || '{}') as Plan; } catch { return {}; }
}

/** Týždenný cieľ a termín skúšok z plánu daného profilu. */
export function plan(profileId: string) {
  const p = loadPlan(profileId);
  const goalMin = (p.days?.length ?? 3) * (p.minutes ?? 30);
  let daysLeft: number | null = null;
  if (p.until) {
    const t = new Date(); t.setHours(0, 0, 0, 0);
    const n = Math.round((new Date(p.until + 'T00:00').getTime() - t.getTime()) / 864e5);
    if (n >= 0) daysLeft = n;
  }
  return { goalMin, daysLeft };
}

export function greeting(h = new Date().getHours()) {
  return h < 10 ? 'Dobré ráno,' : h < 18 ? 'Dobrý deň,' : 'Dobrý večer,';
}
