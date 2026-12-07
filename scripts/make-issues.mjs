// Zostaví zoznamy nálezov pre editorov (po dávkach): adverzárne nálezy + dĺžkové skreslenie + nejasné naslepo.
import fs from 'node:fs';
const bank = JSON.parse(fs.readFileSync('public/questions.json', 'utf8'));
const sum = JSON.parse(fs.readFileSync('content/audit/summary.json', 'utf8'));
const lenb = new Set(JSON.parse(fs.readFileSync('content/audit/lenbias.json', 'utf8')).map((x) => x.id));
const directives = fs.existsSync('content/audit/directives.json') ? JSON.parse(fs.readFileSync('content/audit/directives.json', 'utf8')) : {};
const batchOf = (id) => id.replace(/-\d+$/, '');
fs.rmSync('content/audit/issues', { recursive: true, force: true }); fs.mkdirSync('content/audit/issues', { recursive: true });
const per = {};
for (const q of bank.questions) {
  const r = sum[q.id]; const iss = [];
  if (r.adv && r.adv !== 'ok' && r.adv !== 'none') iss.push({ type: r.adv, sev: r.sev, note: r.advNote, fix: r.fix });
  if (r.blind === 'unclear') iss.push({ type: 'blind_unclear', sev: 2, note: r.note, fix: '' });
  if (lenb.has(q.id)) iss.push({ type: 'length_bias', sev: 1, note: 'Správna odpoveď je výrazne najdlhšia – vyrovnaj dĺžku/štýl možností.', fix: '' });
  if (directives[q.id]) iss.push({ type: 'DIRECTIVE', sev: 3, note: directives[q.id], fix: '' });
  if (!iss.length) continue;
  const b = batchOf(q.id);
  (per[b] ??= []).push({ id: q.id, current: { q: q.q, opts: q.opts, a: 'abcd'[q.a], why: q.why, ...(q.pid ? { passage: bank.passages[q.pid] } : {}) }, issues: iss });
}
let tot = 0; for (const [b, arr] of Object.entries(per)) { fs.writeFileSync(`content/audit/issues/${b}.json`, JSON.stringify(arr, null, 1)); tot += arr.length; console.log(b, arr.length); }
console.log('spolu', tot);
