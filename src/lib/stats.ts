import { answeredMap, isCorrect } from './test';
import { CAT_ORDER } from './types';
import type { Attempt, Bank, Cat, Q } from './types';

export interface Day { key: string; label: string; ok: number; bad: number; none: number; sec: number }

const dayKey = (d: Date) => d.toLocaleDateString('sv-SE'); // YYYY-MM-DD v lokálnom čase

export interface DayTest { a: Attempt; ok: number; bad: number; none: number }

function tally(a: Attempt, qmap: Map<string, Q>): DayTest {
  const t = { a, ok: 0, bad: 0, none: 0 };
  a.items?.forEach((it, i) => {
    const q = qmap.get(it.id);
    const ans = a.answers?.[i] ?? null;
    if (ans === null) t.none++;
    else if (q) t[isCorrect(q, it, ans) ? 'ok' : 'bad']++;
  });
  return t;
}

/** Testy z jedného dňa (kľúč YYYY-MM-DD), od prvého po posledný. */
export function dayTests(attempts: Attempt[], qmap: Map<string, Q>, key: string): DayTest[] {
  return attempts.filter((a) => dayKey(new Date(a.started_at)) === key).sort((x, y) => x.started_at.localeCompare(y.started_at)).map((a) => tally(a, qmap));
}

/** Súvislý rad dní do dneška; range = 0 znamená od prvého testu. */
export function daily(attempts: Attempt[], qmap: Map<string, Q>, range: number): Day[] {
  const by = new Map<string, Day>();
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  let n = range;
  if (!n) {
    const first = attempts.reduce((m, a) => (a.started_at < m ? a.started_at : m), new Date().toISOString());
    const f = new Date(first);
    f.setHours(12, 0, 0, 0);
    n = Math.round((today.getTime() - f.getTime()) / 864e5) + 1;
  }
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    by.set(dayKey(d), { key: dayKey(d), label: `${d.getDate()}.${d.getMonth() + 1}.`, ok: 0, bad: 0, none: 0, sec: 0 });
  }
  for (const a of attempts) {
    const day = by.get(dayKey(new Date(a.started_at)));
    if (!day) continue;
    day.sec += a.duration_sec || 0;
    const t = tally(a, qmap);
    day.ok += t.ok;
    day.bad += t.bad;
    day.none += t.none;
  }
  return [...by.values()];
}

export interface Coverage { cat: Cat; total: number; answered: number; ok: number }

/** Koľko rôznych otázok z každej oblasti už bolo zodpovedaných a koľko z nich naposledy správne. */
export function coverage(attempts: Attempt[], bank: Bank, qmap: Map<string, Q>): Coverage[] {
  const hist = answeredMap(qmap, attempts);
  return CAT_ORDER.map((cat) => {
    const qs = bank.questions.filter((q) => q.cat === cat);
    const done = qs.filter((q) => hist.has(q.id));
    return { cat, total: qs.length, answered: done.length, ok: done.filter((q) => hist.get(q.id)!.ok).length };
  });
}
