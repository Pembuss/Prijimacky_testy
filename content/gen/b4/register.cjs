// Zapíše skupiny podobných otázok, stav overenia (ver.json) a verdikty pre dávku b4.
const fs = require('fs');
const rd = (f) => { const t = fs.readFileSync(f, 'utf8'); const m = /\n( +)"/.exec(t); return { d: JSON.parse(t), save(d) { fs.writeFileSync(f, JSON.stringify(d, null, m ? m[1].length : 0) + (t.endsWith('\n') ? '\n' : '')); } }; };
const files = fs.readdirSync('content/raw').filter((f) => f.endsWith('.json'));
const raw = new Map(files.map((f) => [f, rd('content/raw/' + f)]));
const idx = new Map(); for (const [f, r] of raw) for (const q of r.d.questions) idx.set(q.id, { q, f });
const dirty = new Set();
const pairs = [['civ-b4-008','civ-b3-006'],['civ-b4-029','civ-b3-003'],['real-b4-034','real-b3-032'],['bio-b4-035','bio-051'],['sj-lex-b4-009','sj-lex-b2-017'],['real-b4-032','real-058'],['mat-b4-009','mat-b2-034']];
for (const [a, b] of pairs) {
  const x = idx.get(a), y = idx.get(b); if (!x || !y) throw new Error(a + ' ' + b);
  const name = y.q.grp || x.q.grp || 'rev-' + [a, b].sort()[0];
  for (const e of [x, y]) if (e.q.grp !== name) { e.q.grp = name; dirty.add(e.f); }
}
for (const f of dirty) raw.get(f).save(raw.get(f).d);
const ver = rd('content/audit/ver.json'), verd = rd('content/verdicts.json');
const FIX = require('./fix.cjs');
const computed = new Set();
for (const f of fs.readdirSync('content/gen/b4/src')) { const d = require('./src/' + f); d.items.forEach((it, i) => { if (it[5] && it[5].c !== undefined) computed.add(f.slice(0, -4) + '-' + String(i + 1).padStart(3, '0')); }); }
let n = 0;
for (const [id, e] of idx) if (/-b4-/.test(id)) {
  const rule = /^(en-gram|sj-pravopis|sj-skladba)/.test(id);
  ver.d[id] = computed.has(id) ? 'c' : e.q.pid ? 's' : rule ? 'r' : 'k';
  ver.d[id] += FIX[id] ? '+a+e' : '+a'; verd.d[id] = 'ok'; n++;
}
ver.save(ver.d); verd.save(verd.d);
const by = {}; for (const id in ver.d) if (/-b4-/.test(id)) by[ver.d[id]] = (by[ver.d[id]] || 0) + 1;
console.log('zapísané', n, by);
