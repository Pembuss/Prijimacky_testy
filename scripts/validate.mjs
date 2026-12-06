// Validácia štruktúry dávky otázok: node scripts/validate.mjs content/raw/xxx.json
import fs from 'node:fs';

let bad = 0;
for (const file of process.argv.slice(2)) {
  let d;
  try { d = JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e) { console.log(`${file}: NEPLATNÝ JSON – ${e.message}`); bad++; continue; }
  const errs = [];
  const ids = new Set();
  const seen = new Map();
  const pos = [0, 0, 0, 0];
  const qs = d.questions || [];
  const ps = d.passages || {};
  for (const q of qs) {
    const w = (m) => errs.push(`${q.id}: ${m}`);
    if (!q.id) w('chýba id');
    if (ids.has(q.id)) w('duplicitné id');
    ids.add(q.id);
    if (!['sj', 'bio', 'real', 'en', 'sci', 'mat', 'civ'].includes(q.cat)) w('zlé cat');
    if (!['sk', 'en'].includes(q.lang)) w('zlé lang');
    if (![1, 2, 3].includes(q.diff)) w('zlé diff');
    if (typeof q.q !== 'string' || q.q.length < 5) w('chýba q');
    if (!Array.isArray(q.opts) || q.opts.length !== 4) w('opts musí mať 4 prvky');
    else {
      if (new Set(q.opts.map((o) => String(o).trim().toLowerCase())).size !== 4) w('duplicitné možnosti');
      if (q.opts.some((o) => /^(všetky|žiadna|a aj b|all of the above|none of the above)/i.test(String(o).trim()))) w('zakázaná možnosť');
    }
    if (!Number.isInteger(q.a) || q.a < 0 || q.a > 3) w('zlé a');
    else pos[q.a]++;
    if (!q.why || q.why.length < 5) w('chýba why');
    if (q.pid && !ps[q.pid]) w(`pid ${q.pid} bez textu`);
    const key = String(q.q).toLowerCase().replace(/\W+/g, ' ').trim();
    if (seen.has(key)) w(`duplicitné znenie s ${seen.get(key)}`); else seen.set(key, q.id);
  }
  for (const p of Object.keys(ps)) if (!qs.some((q) => q.pid === p)) errs.push(`text ${p} nemá otázky`);
  console.log(`${file}: ${qs.length} otázok, ${Object.keys(ps).length} textov, pozície správnych [${pos.join(', ')}], chýb ${errs.length}`);
  errs.slice(0, 40).forEach((e) => console.log('  - ' + e));
  if (errs.length) bad++;
}
process.exit(bad ? 1 : 0);
