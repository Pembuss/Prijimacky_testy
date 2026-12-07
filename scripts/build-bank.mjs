// Zlúči overené dávky z content/raw do public/questions.json
// Použitie: node scripts/build-bank.mjs [--all]   (--all = ignoruj výsledky kontroly)
import fs from 'node:fs';
import path from 'node:path';

const rawDir = 'content/raw';
const verdictFile = 'content/verdicts.json'; // { "<id>": "ok" | "drop" }  (výsledok nezávislej kontroly)
const useAll = process.argv.includes('--all');
const verdicts = fs.existsSync(verdictFile) ? JSON.parse(fs.readFileSync(verdictFile, 'utf8')) : {};
// Stav overenia z auditu (content/audit/ver.json: id -> kód, napr. "c+a" = vypočítané + adverzárne OK)
const audit = fs.existsSync('content/audit/ver.json') ? JSON.parse(fs.readFileSync('content/audit/ver.json', 'utf8')) : {};
const passages = {};
const questions = [];
let dropped = 0;
for (const f of fs.readdirSync(rawDir).filter((x) => x.endsWith('.json')).sort()) {
  const d = JSON.parse(fs.readFileSync(path.join(rawDir, f), 'utf8'));
  const prefix = d.batch;
  for (const q of d.questions) {
    if (q.drop) { dropped++; continue; } // vyradené pri audite
    if (!useAll && verdicts[q.id] !== 'ok') { dropped++; continue; }
    const o = { id: q.id, cat: q.cat, sub: q.sub, lang: q.lang, diff: q.diff, q: q.q, opts: q.opts, a: q.a, why: q.why };
    if (audit[q.id]) o.ver = audit[q.id];
    if (q.grp) o.grp = q.grp;
    if (q.pid) { const key = `${prefix}:${q.pid}`; o.pid = key; passages[key] = d.passages[q.pid]; }
    questions.push(o);
  }
}
// odstráň texty, ktoré ostali bez otázky
const used = new Set(questions.map((q) => q.pid).filter(Boolean));
for (const k of Object.keys(passages)) if (!used.has(k)) delete passages[k];
fs.mkdirSync('public', { recursive: true });
const d = new Date();
const version = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
fs.writeFileSync('public/questions.json', JSON.stringify({ meta: { version, count: questions.length }, passages, questions }));
const by = {};
questions.forEach((q) => (by[q.cat] = (by[q.cat] ?? 0) + 1));
console.log(`Banka: ${questions.length} otázok (vyradených/neoverených: ${dropped}), textov ${Object.keys(passages).length}`, by);
