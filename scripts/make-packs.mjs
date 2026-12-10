// BalĂ­ky na audit: naslepo (bez kÄľĂşÄŤa, zamieĹˇanĂ© moĹľnosti) a adverzĂˇrne (s kÄľĂşÄŤom).
// node scripts/make-packs.mjs
import fs from 'node:fs';
const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const OUT = arg('--out', 'content/audit');
const onlyIds = arg('--ids') ? new Set(JSON.parse(fs.readFileSync(arg('--ids'), 'utf8'))) : null;
const bank = JSON.parse(fs.readFileSync('public/questions.json', 'utf8'));
if (onlyIds) bank.questions = bank.questions.filter((q) => onlyIds.has(q.id));
const rnd = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (s) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 11);
const SEED = arg('--seed', 'audit');
const batchOf = (id) => id.replace(/-\d+$/, '');
const groups = {};
for (const q of bank.questions) (groups[batchOf(q.id)] ??= []).push(q);
for (const d of ['blind', 'adv']) { fs.rmSync(`${OUT}/${d}`, { recursive: true, force: true }); fs.mkdirSync(`${OUT}/${d}`, { recursive: true }); fs.mkdirSync(`${OUT}/out`, { recursive: true }); }
const names = { 'sci-geo': 'scigeo', 'sci-chemfyz': 'chem', 'sj-literatura': 'sjlit', 'sj-lex': 'sjlex', 'sj-pravopis': 'sjprav', 'sj-skladba': 'sjskl', 'en-gram': 'engram', 'en-vocab': 'envocab' };
const blindSkip = new Set(['en-reading']); // ÄŤĂ­tanie s porozumenĂ­m sa overuje adverzĂˇrne (odpoveÄŹ je v texte)
const index = [];
function chunk(arr, n) { const k = Math.ceil(arr.length / n); const size = Math.ceil(arr.length / k); const out = []; for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size)); return out; }
for (const [b, qs] of Object.entries(groups)) {
  const nm = names[b] ?? b;
  if (!blindSkip.has(b)) chunk(qs, 45).forEach((part, i) => {
    const pack = `${nm}-${i + 1}`; const map = {}; const rq = [];
    for (const q of part) {
      const r = rnd(hash(q.id + SEED)); const ord = [0, 1, 2, 3];
      for (let k = 3; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [ord[k], ord[j]] = [ord[j], ord[k]]; }
      map[q.id] = ord; rq.push({ id: q.id, ...(q.pid ? { pid: q.pid } : {}), q: q.q, opts: ord.map((x) => q.opts[x]) });
    }
    const pids = [...new Set(part.map((q) => q.pid).filter(Boolean))];
    fs.writeFileSync(`${OUT}/blind/${pack}.json`, JSON.stringify({ pack, cat: part[0].cat, passages: Object.fromEntries(pids.map((p) => [p, bank.passages[p]])), questions: rq }, null, 1));
    fs.writeFileSync(`${OUT}/blind/${pack}.map.json`, JSON.stringify(map));
    index.push({ kind: 'blind', pack, n: part.length });
  });
}
// adverzĂˇrne balĂ­ky: vĹˇetky otĂˇzky podÄľa dĂˇvky, max ~90 na balĂ­k
for (const [b, qs] of Object.entries(groups)) {
  chunk(qs, 90).forEach((part, i) => {
    const pack = `${names[b] ?? b}-${i + 1}`;
    const pids = [...new Set(part.map((q) => q.pid).filter(Boolean))];
    fs.writeFileSync(`${OUT}/adv/${pack}.json`, JSON.stringify({ pack, passages: Object.fromEntries(pids.map((p) => [p, bank.passages[p]])), questions: part.map((q) => ({ id: q.id, cat: q.cat, lang: q.lang, diff: q.diff, ...(q.pid ? { pid: q.pid } : {}), q: q.q, opts: q.opts, correct: 'abcd'[q.a], why: q.why })) }, null, 1));
    index.push({ kind: 'adv', pack, n: part.length });
  });
}
fs.writeFileSync(`${OUT}/index.json`, JSON.stringify(index, null, 1));
console.log('blind', index.filter((x) => x.kind === 'blind').map((x) => `${x.pack}:${x.n}`).join(' '));
console.log('adv', index.filter((x) => x.kind === 'adv').map((x) => `${x.pack}:${x.n}`).join(' '));

