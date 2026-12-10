// Zo zdrojov content/gen/b4/src/<dávka>.cjs vytvorí content/raw/<dávka>.json
// Položka: [sub, diff, otázka, [správna, zlá, zlá, zlá], zdôvodnenie, {p: text, l: jazyk, c: kontrolný výraz, g: skupina}]
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../../..'), src = path.join(__dirname, 'src');
let bad = 0, checked = 0;
const FIX = require('./fix.cjs');
const LEVELS = require('./diff.json'); // ručne posúdená náročnosť (mat má vlastnú v zdroji)
const hash = (s) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
const norm = (s) => String(s).replace(/(\d)[  ](?=\d{3})/g, '$1').replace(/,(?=\d)/g, '.').replace(/−/g, '-');
for (const file of fs.readdirSync(src).filter((f) => f.endsWith('.cjs')).sort()) {
  const batch = file.slice(0, -4);
  const d = require(path.join(src, file));
  const n = d.items.length;
  // pozície správnych odpovedí: vyvážené a premiešané podľa hashu
  const order = d.items.map((it, i) => [hash(batch + it[2] + i), i]).sort((a, b) => a[0] - b[0]);
  const pos = []; order.forEach(([, i], k) => (pos[i] = k % 4));
  const questions = d.items.map(([sub, diff, q, o, why, x = {}], i) => {
    const id = `${batch}-${String(i + 1).padStart(3, '0')}`;
    if (o.length !== 4) { console.log(id, 'počet možností', o.length); bad++; }
    if (x.c !== undefined) {
      checked++;
      const v = typeof x.c === 'function' ? x.c() : x.c;
      const num = (s) => { const m = norm(s).match(/-?\d+(\.\d+)?(\/\d+)?/); if (!m) return NaN; const [a, b] = m[0].split('/'); return b ? a / b : +a; };
      const same = (s) => typeof v === 'number' ? Math.abs(num(s) - v) < 1e-9 : norm(s) === norm(v);
      if (!same(o[0]) || o.slice(1).some(same)) { console.log(id, 'kontrola nesedí:', v, o); bad++; }
    }
    const others = o.slice(1).map((v, k) => [hash(id + v + k), v]).sort((a, b) => a[0] - b[0]).map((e) => e[1]);
    const opts = [...others]; opts.splice(pos[i], 0, o[0]);
    const D = LEVELS[batch];
    if (D) diff = D['1'].includes(i + 1) ? 1 : D['3'].includes(i + 1) ? 3 : 2;
    const F = FIX[id];
    if (F) {
      if (F.o) { const k = opts.indexOf(o[0]); const rest = F.o.slice(1); opts.splice(0, 4, ...rest); opts.splice(k, 0, F.o[0]); }
      for (const [x, y] of Object.entries(F.r || {})) { const k = opts.indexOf(x); if (k < 0) { console.log(id, 'niet možnosti', x); bad++; } else opts[k] = y; }
      q = F.q || q; why = F.why || why;
    }
    const out = { id, cat: d.cat, sub, lang: x.l || d.lang || 'sk', diff };
    if (x.p) out.pid = x.p;
    if (x.g) out.grp = x.g;
    return { ...out, q, opts, a: pos[i], why };
  });
  const out = { batch, ...(d.passages ? { passages: d.passages } : {}), questions };
  fs.writeFileSync(path.join(root, 'content/raw', batch + '.json'), JSON.stringify(out, null, 1) + '\n');
  const df = [1, 2, 3].map((k) => questions.filter((q) => q.diff === k).length);
  const longest = questions.filter((q) => q.opts.every((o, k) => k === q.a || o.length < q.opts[q.a].length)).length;
  console.log(batch, n, 'diff', df.join('/'), 'správna najdlhšia', Math.round((100 * longest) / n) + '%');
}
console.log('skontrolované výpočtom:', checked, 'chyby:', bad);
