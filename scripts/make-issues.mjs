// Zostaví zoznamy nálezov pre editorov (po dávkach): adverzárne nálezy + dĺžkové skreslenie + nejasné naslepo.
// node scripts/make-issues.mjs [adresár-auditu]   (predvolene content/audit)
import fs from 'node:fs';
const D = process.argv[2] ?? 'content/audit';
const bank = JSON.parse(fs.readFileSync('public/questions.json', 'utf8'));
const sum = JSON.parse(fs.readFileSync(`${D}/summary.json`, 'utf8'));
const lenb = fs.existsSync(`${D}/lenbias.json`) ? new Set(JSON.parse(fs.readFileSync(`${D}/lenbias.json`, 'utf8')).map((x) => x.id)) : new Set();
const directives = fs.existsSync(`${D}/directives.json`) ? JSON.parse(fs.readFileSync(`${D}/directives.json`, 'utf8')) : {};
const batchOf = (id) => id.replace(/-\d+$/, '');
fs.rmSync(`${D}/issues`, { recursive: true, force: true });
fs.mkdirSync(`${D}/issues`, { recursive: true });
const per = {};
for (const q of bank.questions) {
  const r = sum[q.id];
  if (!r) continue;
  const iss = [];
  if (r.adv && r.adv !== 'ok' && r.adv !== 'none') iss.push({ type: r.adv, sev: r.sev, note: r.advNote, fix: r.fix });
  else if (r.sev >= 1) iss.push({ type: 'cosmetic', sev: r.sev, note: r.advNote, fix: r.fix });
  if (r.blind === 'unclear' || r.blind === 'conflict') iss.push({ type: 'blind_' + r.blind, sev: 2, note: r.note, fix: '' });
  if (lenb.has(q.id)) iss.push({ type: 'length_bias', sev: 1, note: 'Správna odpoveď je výrazne najdlhšia – vyrovnaj dĺžku/štýl možností.', fix: '' });
  if (directives[q.id]) iss.push({ type: 'DIRECTIVE', sev: 3, note: directives[q.id], fix: '' });
  if (!iss.length) continue;
  const b = batchOf(q.id);
  (per[b] ??= []).push({ id: q.id, current: { q: q.q, opts: q.opts, a: 'abcd'[q.a], diff: q.diff, why: q.why, ...(q.pid ? { passage: bank.passages[q.pid] } : {}) }, issues: iss });
}
let tot = 0;
for (const [b, arr] of Object.entries(per)) {
  fs.writeFileSync(`${D}/issues/${b}.json`, JSON.stringify(arr, null, 1));
  tot += arr.length;
  console.log(b, arr.length);
}
console.log('spolu', tot);
