// Porovná odpovede kontrolórov s kľúčom. node scripts/compare.mjs
// Vstup: content/checks/<batch>.<kontrolor>.json = { "<id>": { "ans": "a"|"b"|"c"|"d"|"?", "note": "..." } }
// Výstup: content/verdicts.json  (id -> ok | drop) a content/review.md (spory)
import fs from 'node:fs';
const verdicts = {}; const review = [];
const stats = { ok: 0, drop: 0, nocheck: 0 };
const checkFiles = fs.readdirSync('content/checks').filter((x) => x.endsWith('.json'));
for (const f of fs.readdirSync('content/raw').filter((x) => x.endsWith('.json'))) {
  const d = JSON.parse(fs.readFileSync(`content/raw/${f}`, 'utf8'));
  const map = JSON.parse(fs.readFileSync(`content/blind/${d.batch}.map.json`, 'utf8'));
  const checks = checkFiles.filter((c) => c.startsWith(d.batch + '.') && !c.endsWith('.map.json'))
    .map((c) => ({ who: c, data: JSON.parse(fs.readFileSync(`content/checks/${c}`, 'utf8')) }));
  for (const q of d.questions) {
    const votes = []; const notes = [];
    for (const c of checks) {
      const r = c.data[q.id]; if (!r) continue;
      const k = 'abcd'.indexOf(String(r.ans).toLowerCase());
      votes.push(k < 0 ? -1 : map[q.id][k]); // späť na pôvodný index
      if (r.note) notes.push(`${c.who}: ${r.note}`);
    }
    if (votes.length < 2) { stats.nocheck++; continue; }
    const allOk = votes.every((v) => v === q.a);
    verdicts[q.id] = allOk ? 'ok' : 'drop';
    allOk ? stats.ok++ : stats.drop++;
    if (!allOk) review.push(`### ${q.id}  (kľúč: ${'abcd'[q.a]} = ${q.opts[q.a]})\n${q.q}\n${q.opts.map((o, i) => `${'abcd'[i]}) ${o}`).join('\n')}\nHlasy kontrolórov (pôvodný index): ${votes.map((v) => (v < 0 ? '?' : 'abcd'[v])).join(', ')}\n${notes.join('\n')}\nwhy: ${q.why}\n`);
  }
}
// Ručné rozhodnutia (spory, kde sa kontrolór preukázateľne pomýlil / chyba bola opravená)
if (fs.existsSync('content/overrides.json')) Object.assign(verdicts, JSON.parse(fs.readFileSync('content/overrides.json', 'utf8')));
fs.writeFileSync('content/verdicts.json', JSON.stringify(verdicts));
fs.writeFileSync('content/review.md', review.join('\n'));
console.log(stats);
