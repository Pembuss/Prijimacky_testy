// Pre každú novú otázku (b4) vypíše podobné existujúce: node content/gen/b4/sim.cjs [dávka...]
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../../..');
const bank = require(path.join(root, 'public/questions.json')).questions.filter((q) => !/-b4-/.test(q.id));
const stem = (s) => new Set(String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/).filter((w) => w.length > 2 || /\d/.test(w)).map((w) => w.slice(0, 5)));
const all = [];
for (const f of fs.readdirSync(path.join(root, 'content/raw')).filter((f) => /-b4\.json$/.test(f))) all.push(...require(path.join(root, 'content/raw', f)).questions);
const only = process.argv.slice(2);
const docs = [...bank, ...all].map((q) => ({ q, s: stem(q.q + ' ' + q.opts[q.a]), a: stem(q.opts[q.a]) }));
const df = {};
docs.forEach((d) => d.s.forEach((w) => (df[w] = (df[w] || 0) + 1)));
const w = (t) => Math.log(docs.length / (df[t] || 1));
const sum = (set) => [...set].reduce((x, t) => x + w(t), 0);
let n = 0;
for (const d of docs.slice(bank.length)) {
  if (only.length && !only.some((o) => d.q.id.startsWith(o))) continue;
  const hits = [];
  for (const e of docs) {
    if (e === d || (e.q.id > d.q.id && /-b4-/.test(e.q.id))) continue;
    if (e.q.pid && d.q.pid && /-b4-/.test(e.q.id) && e.q.id.slice(0, -4) === d.q.id.slice(0, -4)) continue;
    const common = new Set([...d.s].filter((t) => e.s.has(t)));
    const score = sum(common) / Math.sqrt(sum(d.s) * sum(e.s));
    const sameA = d.a.size && [...d.a].every((t) => e.a.has(t)) && [...e.a].every((t) => d.a.has(t)) && sum(d.a) > 4;
    if (score > 0.42 || (sameA && score > 0.2)) hits.push([score, e.q]);
  }
  if (!hits.length) continue;
  n++;
  console.log(`${d.q.id.replace('-b4-', ' ')} ${d.q.q.slice(0, 70)} = ${d.q.opts[d.q.a].slice(0, 30)}`);
  hits.sort((a, b) => b[0] - a[0]).slice(0, 2).forEach(([s, q]) => console.log(`   ~${s.toFixed(2)} ${q.id} ${q.q.slice(0, 70)} = ${q.opts[q.a].slice(0, 30)}`));
}
console.log('s podobnosťou:', n, 'z', all.length);
