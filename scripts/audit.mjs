// Automatický audit banky otázok (štatistika, skreslenia, duplicity, podozrivé vzory). node scripts/audit.mjs
import fs from 'node:fs';
const bank = JSON.parse(fs.readFileSync('public/questions.json', 'utf8'));
const Q = bank.questions;
const out = (t) => console.log(t);
out(`Otázok: ${Q.length}, textov: ${Object.keys(bank.passages).length}`);

// 1) skreslenie dĺžky správnej odpovede
let longest = 0, shortest = 0, tooLong = [];
for (const q of Q) {
  const L = q.opts.map((o) => String(o).length);
  const c = L[q.a], mx = Math.max(...L), mn = Math.min(...L);
  if (c === mx && L.filter((x) => x === mx).length === 1) longest++;
  if (c === mn && L.filter((x) => x === mn).length === 1) shortest++;
  const others = L.filter((_, i) => i !== q.a);
  const avgO = others.reduce((s, v) => s + v, 0) / 3;
  if (c > 1.8 * avgO && c > 25) tooLong.push(q.id);
}
out(`\n[Dĺžka] správna je jednoznačne najdlhšia v ${longest} (${(longest / Q.length * 100).toFixed(0)} %; náhoda ≈ 25 %), najkratšia v ${shortest} (${(shortest / Q.length * 100).toFixed(0)} %). Výrazne dlhšia než ostatné (>1,8×): ${tooLong.length}`);
const byCat = {};
for (const q of Q) { const L = q.opts.map((o) => String(o).length); const k = q.cat; byCat[k] ??= [0, 0]; byCat[k][1]++; if (L[q.a] === Math.max(...L) && L.filter((x) => x === Math.max(...L)).length === 1) byCat[k][0]++; }
out('  podľa oblasti (podiel „správna je najdlhšia“): ' + Object.entries(byCat).map(([k, [a, n]]) => `${k} ${(a / n * 100).toFixed(0)}%`).join(', '));

// 2) pozície správnych
const pos = [0, 0, 0, 0]; Q.forEach((q) => pos[q.a]++);
out(`\n[Pozície správnych v zdroji] ${pos.join(' / ')}`);

// 3) duplicity a takmer-duplicity
const norm = (s) => s.toLowerCase().replace(/[^a-záäčďéíĺľňóôŕšťúýž0-9 ]/gi, ' ').split(/\s+/).filter((w) => w.length > 2);
const sets = Q.map((q) => new Set(norm(q.q + ' ' + q.opts.join(' '))));
const near = [];
for (let i = 0; i < Q.length; i++) for (let j = i + 1; j < Q.length; j++) {
  if (Q[i].cat !== Q[j].cat) continue;
  const a = sets[i], b = sets[j]; let inter = 0; for (const w of a) if (b.has(w)) inter++;
  const jac = inter / (a.size + b.size - inter);
  if (jac > 0.7 && a.size > 4) near.push([Q[i].id, Q[j].id, jac.toFixed(2)]);
}
out(`\n[Takmer duplicity] ${near.length} párov (Jaccard > 0,7)`); near.slice(0, 15).forEach((x) => out('  ' + x.join(' ')));
const dupAns = {}; // rovnaké znenie otázky
Q.forEach((q) => { const k = q.q.trim().toLowerCase(); (dupAns[k] ??= []).push(q.id); });
const sameStem = Object.values(dupAns).filter((v) => v.length > 1);
out(`  rovnaké znenie zadania (rôzne možnosti): ${sameStem.length}`); sameStem.slice(0, 10).forEach((v) => out('  ' + v.join(' ')));

// 4) závislosť od chýbajúceho kontextu
const ctxWords = /\b(text|úryvk|ukážk|obrázk|tabuľk|graf|diagram|passage|the text|the picture|the table|vyššie|uvedený text|v texte|podľa textu)\b/i;
const noCtx = Q.filter((q) => !q.pid && ctxWords.test(q.q));
out(`\n[Odkaz na text bez priloženého textu] ${noCtx.length}`); noCtx.slice(0, 15).forEach((q) => out(`  ${q.id}: ${q.q.slice(0, 100)}`));

// 5) jazyk deklarovaný vs. skutočný
const skMarks = /[áäčďéíĺľňóôŕšťúýž]|\b(ktor|aký|aká|koľko|ako sa|čo je|je to)\b/i;
const langBad = Q.filter((q) => (q.lang === 'en' && /[áäčďéíĺľňóôŕšťúýž]/.test(q.q) && !/Doplň/.test(q.q)) || (q.lang === 'sk' && !skMarks.test(q.q)));
out(`\n[Jazyk – podozrivé označenie] ${langBad.length}`); langBad.slice(0, 15).forEach((q) => out(`  ${q.id} (${q.lang}): ${q.q.slice(0, 80)}`));

// 6) formálne problémy
const fm = Q.filter((q) => q.opts.some((o) => /^\s*[a-d]\)/i.test(String(o)) || /\s$/.test(String(o)) || /[*_#`]/.test(String(o))) || /[*_#`]{2}/.test(q.q));
out(`\n[Formálne (označenia a), markdown…)] ${fm.length}`); fm.slice(0, 10).forEach((q) => out('  ' + q.id));
const neg = Q.filter((q) => /\b(nie je|nesprávn|nepatrí|nie sú|NOT|not true|incorrect)\b/i.test(q.q)).length;
out(`\n[Zápor v zadaní („nesprávne/nie je“)] ${neg} (${(neg / Q.length * 100).toFixed(0)} %)`);

// 7) odpoveď vs. vysvetlenie – text správnej odpovede sa nespomína v „why“ (hrubý indikátor nesúladu)
let mism = [];
for (const q of Q) {
  const ans = String(q.opts[q.a]).toLowerCase().replace(/[.,]/g, '');
  if (ans.length >= 4 && ans.length < 30 && !q.why.toLowerCase().includes(ans)) {
    const others = q.opts.filter((_, i) => i !== q.a).map((o) => String(o).toLowerCase().replace(/[.,]/g, ''));
    if (others.some((o) => o.length >= 4 && o.length < 30 && q.why.toLowerCase().includes(o))) mism.push(q.id);
  }
}
out(`\n[Vysvetlenie spomína dištraktor, nie správnu odpoveď] ${mism.length}`); mism.slice(0, 40).forEach((id) => { const q = Q.find((x) => x.id === id); out(`  ${id} | správna: ${q.opts[q.a]} | why: ${q.why.slice(0, 120)}`); });

// 8) náročnosť a oblasti
const d = {}; Q.forEach((q) => { d[q.diff] = (d[q.diff] || 0) + 1; });
out(`\n[Náročnosť 1/2/3] ${d[1]} / ${d[2]} / ${d[3]}`);
const withP = Q.filter((q) => q.pid).length; out(`[Otázky viazané na text] ${withP} (${(withP / Q.length * 100).toFixed(0)} %)`);
