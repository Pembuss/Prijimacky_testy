import { CAT_NAMES, CAT_ORDER } from './types';
import type { Attempt } from './types';
import { catAccuracy } from './test';

export interface Badge { id: string; icon: string; name: string; desc: string; earned: boolean }

const day = (iso: string) => new Date(iso).toLocaleDateString('sv-SE'); // YYYY-MM-DD v lokálnom čase

/** Séria po sebe idúcich dní s aspoň jedným odovzdaným pokusom. */
export function streaks(attempts: Pick<Attempt, 'started_at'>[]) {
  const days = [...new Set(attempts.map((a) => day(a.started_at)))].sort();
  let best = 0, run = 0, prev = '';
  for (const d of days) {
    const n = prev ? Math.round((new Date(d).getTime() - new Date(prev).getTime()) / 864e5) : 0;
    run = prev && n === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  // aktuálna séria platí, ak posledný deň je dnes alebo včera
  const today = day(new Date().toISOString());
  const yest = day(new Date(Date.now() - 864e5).toISOString());
  const current = days.length && (days[days.length - 1] === today || days[days.length - 1] === yest) ? run : 0;
  return { current, best, activeToday: days.includes(today) };
}

export function computeBadges(attempts: Attempt[]): Badge[] {
  const n = attempts.length;
  const pct = (a: Attempt) => (a.max_score ? a.score / a.max_score : 0);
  const tests = attempts.filter((a) => a.kind === 'test' || a.kind === 'weak' || !a.kind);
  const st = streaks(attempts);
  const acc = catAccuracy(attempts);
  const masters = CAT_ORDER.filter((c) => acc[c] && acc[c]!.n >= 20 && acc[c]!.ok / acc[c]!.n >= 0.9);
  const b = (id: string, icon: string, name: string, desc: string, earned: boolean): Badge => ({ id, icon, name, desc, earned });
  return [
    b('first', '🚀', 'Prvý krok', 'Odovzdaj prvý test alebo tréning', n >= 1),
    b('n5', '📚', '5 pokusov', 'Odovzdaj 5 pokusov', n >= 5),
    b('n10', '🎒', '10 pokusov', 'Odovzdaj 10 pokusov', n >= 10),
    b('n25', '🏅', '25 pokusov', 'Odovzdaj 25 pokusov', n >= 25),
    b('full', '⏱️', 'Ako na prijímačkách', 'Dokonči plný 60-minútový test', attempts.some((a) => a.mode === 60 && (a.kind ?? 'test') !== 'area')),
    b('p50', '🥉', '50 %', 'Test s úspešnosťou aspoň 50 %', tests.some((a) => a.mode >= 20 && pct(a) >= 0.5)),
    b('p70', '🥈', '70 %', 'Test s úspešnosťou aspoň 70 %', tests.some((a) => a.mode >= 20 && pct(a) >= 0.7)),
    b('p90', '🥇', '90 %', 'Test s úspešnosťou aspoň 90 %', tests.some((a) => a.mode >= 20 && pct(a) >= 0.9)),
    b('perfect', '💎', 'Bezchybný', 'Všetko správne (aspoň 10 otázok)', attempts.some((a) => a.max_score >= 10 && a.score === a.max_score)),
    b('s3', '🔥', '3 dni po sebe', 'Uč sa 3 dni po sebe', st.best >= 3),
    b('s7', '🔥', '7 dní po sebe', 'Uč sa 7 dní po sebe', st.best >= 7),
    b('s14', '🌋', '14 dní po sebe', 'Uč sa 14 dní po sebe', st.best >= 14),
    b('fix', '🛠️', 'Oprava chýb', 'Dokonči opakovanie chýb', attempts.some((a) => a.kind === 'mistakes')),
    b('area', '🎯', 'Cielený tréning', 'Dokonči tréning z jednej oblasti', attempts.some((a) => a.kind === 'area')),
    b('master', '🧠', 'Majster oblasti', masters.length ? `Hotovo: ${masters.map((c) => CAT_NAMES[c]).join(', ')}` : 'Aspoň 90 % v oblasti po 20 zodpovedaných otázkach', masters.length > 0)
  ];
}
