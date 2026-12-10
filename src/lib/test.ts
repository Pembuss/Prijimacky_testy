import { CAT_ORDER, CAT_WEIGHTS, FULL_MIN, FULL_Q } from './types';
import type { Bank, Cat, CatScores, Q, TestItem } from './types';

export function questionCount(mode: number): number {
  return Math.max(1, Math.round((FULL_Q * mode) / FULL_MIN));
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Rozdelenie počtu otázok podľa váh predlohy (metóda najväčšieho zvyšku) */
export function quotas(n: number, weights: Record<Cat, number> = CAT_WEIGHTS): Record<Cat, number> {
  const total = Object.values(weights).reduce((s, v) => s + v, 0);
  const raw = CAT_ORDER.map((c) => ({ c, v: (n * weights[c]) / total }));
  const out = {} as Record<Cat, number>;
  let used = 0;
  for (const r of raw) {
    out[r.c] = Math.floor(r.v);
    used += out[r.c];
  }
  raw.sort((a, b) => b.v - Math.floor(b.v) - (a.v - Math.floor(a.v)));
  for (let i = 0; used < n; i++, used++) out[raw[i % raw.length].c]++;
  return out;
}

/** Aký podiel nového testu smú tvoriť otázky, na ktoré bola posledná odpoveď nesprávna. */
export const WRONG_SHARE = 0.2;

/** Posledná zodpovedaná odpoveď na každú otázku. Nezodpovedané sa nerátajú – ostávajú „nové“. */
export type Answered = Map<string, { ok: boolean; at: string }>;

/** `attempts` musia byť zoradené od najnovších. */
export function answeredMap(bank: Map<string, Q>, attempts: { started_at: string; items?: TestItem[]; answers?: (number | null)[] }[]): Answered {
  const m: Answered = new Map();
  for (const a of attempts) {
    a.items?.forEach((it, i) => {
      const q = bank.get(it.id);
      const ans = a.answers?.[i] ?? null;
      if (!q || ans === null || m.has(it.id)) return;
      m.set(it.id, { ok: isCorrect(q, it, ans), at: a.started_at });
    });
  }
  return m;
}

/**
 * Zostaví test. Poradie výberu v každej oblasti:
 * 1. časť nesprávne zodpovedaných (spolu najviac WRONG_SHARE testu),
 * 2. nové otázky (ešte nezodpovedané),
 * 3. ak nové nestačia: ďalšie nesprávne a potom správne zodpovedané od najdávnejších.
 * Otázky viazané na jeden text držíme pri sebe.
 */
export function buildTest(bank: Bank, mode: number, hist: Answered, weights?: Record<Cat, number>, forceCount?: number): TestItem[] {
  const n = forceCount ?? questionCount(mode);
  const q = quotas(n, weights ?? CAT_WEIGHTS);
  const items: TestItem[] = [];
  const usedGrp = new Map<string, string>(); // skupina -> pid (otázky k rovnakému textu môžu ísť spolu)
  const grpOk = (x: Q) => !x.grp || !usedGrp.has(x.grp) || (!!x.pid && usedGrp.get(x.grp) === x.pid);
  const markGrp = (x: Q) => { if (x.grp && !usedGrp.has(x.grp)) usedGrp.set(x.grp, x.pid ?? ''); };

  // opakované chyby sa rozdelia náhodne medzi oblasti, ktoré sú v teste
  const repeat = new Set<string>();
  const taken: Partial<Record<Cat, number>> = {};
  let budget = Math.floor(n * WRONG_SHARE);
  for (const x of shuffle(bank.questions.filter((x) => hist.get(x.id)?.ok === false && q[x.cat]))) {
    if (!budget) break;
    if ((taken[x.cat] ?? 0) >= q[x.cat]) continue;
    repeat.add(x.id);
    taken[x.cat] = (taken[x.cat] ?? 0) + 1;
    budget--;
  }

  for (const cat of CAT_ORDER) {
    const need = q[cat];
    if (!need) continue;
    const pool = bank.questions.filter((x) => x.cat === cat);
    const fresh = shuffle(pool.filter((x) => !hist.has(x.id)));
    const wrong = shuffle(pool.filter((x) => hist.get(x.id)?.ok === false && !repeat.has(x.id)));
    const known = shuffle(pool.filter((x) => hist.get(x.id)?.ok === true)).sort((a, b) => hist.get(a.id)!.at.localeCompare(hist.get(b.id)!.at));
    const chosen: Q[] = [];
    const used = new Set<string>();
    const add = (x: Q) => {
      if (chosen.length >= need || used.has(x.id) || !grpOk(x)) return false;
      chosen.push(x);
      used.add(x.id);
      markGrp(x);
      return true;
    };
    pool.filter((x) => repeat.has(x.id)).forEach(add);
    for (const cand of [...fresh, ...wrong, ...known]) {
      if (chosen.length >= need) break;
      if (!add(cand) || !cand.pid || hist.has(cand.id)) continue;
      // priťahujeme spolutextové nové otázky, aby text nebol len pre jednu otázku
      for (const m of shuffle(fresh.filter((x) => x.pid === cand.pid))) if (Math.random() < 0.8) add(m);
    }
    // zoradenie: najprv samostatné, potom texty pokope (zachová sa poradie skupín)
    const byPid = new Map<string, Q[]>();
    const single: Q[] = [];
    for (const c of chosen) {
      if (c.pid) {
        if (!byPid.has(c.pid)) byPid.set(c.pid, []);
        byPid.get(c.pid)!.push(c);
      } else single.push(c);
    }
    const blocks: Q[][] = [...single.map((s) => [s]), ...byPid.values()];
    for (const b of shuffle(blocks)) for (const x of b) items.push({ id: x.id, order: shuffle([0, 1, 2, 3]) });
  }
  return items;
}

export function isCorrect(q: Q, item: TestItem, answer: number | null): boolean {
  return answer !== null && item.order[answer] === q.a;
}

export function score(bank: Map<string, Q>, items: TestItem[], answers: (number | null)[]) {
  let s = 0;
  const cats: CatScores = {};
  items.forEach((it, i) => {
    const q = bank.get(it.id);
    if (!q) return;
    const ok = isCorrect(q, it, answers[i]);
    if (ok) s++;
    const c = (cats[q.cat] ??= [0, 0]);
    c[1]++;
    if (ok) c[0]++;
  });
  return { score: s, max: items.length, cats };
}

export function fmtTime(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function fmtDate(iso: string): string {
  return new Date(iso).toLocaleString('sk-SK', { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/** Cvičenie z jednej oblasti (nezáleží na pomere predlohy). */
export function buildArea(bank: Bank, area: Cat, count: number, hist: Answered): TestItem[] {
  const w = Object.fromEntries(CAT_ORDER.map((c) => [c, c === area ? 1 : 0])) as Record<Cat, number>;
  return buildTest(bank, 0, hist, w, count);
}

/** Test zložený z otázok, ktoré používateľ naposledy zodpovedal zle. */
export function buildFromIds(bank: Bank, ids: string[], count: number): TestItem[] {
  const known = new Set(bank.questions.map((q) => q.id));
  return shuffle(ids.filter((i) => known.has(i)))
    .slice(0, count)
    .map((id) => ({ id, order: shuffle([0, 1, 2, 3]) }));
}

/** ID otázok, na ktoré bola posledná zodpovedaná odpoveď nesprávna. */
export function wrongIds(bank: Map<string, Q>, attempts: Parameters<typeof answeredMap>[1]): string[] {
  return [...answeredMap(bank, attempts)].filter(([, v]) => !v.ok).map(([id]) => id);
}

/** Úspešnosť podľa oblastí zo všetkých pokusov (0–1), alebo null ak je málo dát. */
export function catAccuracy(attempts: { cat_scores?: CatScores }[]): Partial<Record<Cat, { ok: number; n: number }>> {
  const out: Partial<Record<Cat, { ok: number; n: number }>> = {};
  for (const a of attempts)
    for (const [c, v] of Object.entries(a.cat_scores ?? {})) {
      const x = (out[c as Cat] ??= { ok: 0, n: 0 });
      x.ok += v![0];
      x.n += v![1];
    }
  return out;
}

/** Váhy oblastí posunuté k slabým oblastiam (základ z predlohy zostáva aspoň z polovice). */
export function weakWeights(acc: Partial<Record<Cat, { ok: number; n: number }>>): Record<Cat, number> {
  const out = {} as Record<Cat, number>;
  for (const c of CAT_ORDER) {
    const a = acc[c];
    const miss = a && a.n >= 5 ? 1 - a.ok / a.n : 0.5; // neznáme berieme ako stredne slabé
    out[c] = CAT_WEIGHTS[c] * (0.6 + 1.4 * miss);
  }
  return out;
}

export function fmtElapsed(sec: number): string {
  return fmtTime(sec);
}
