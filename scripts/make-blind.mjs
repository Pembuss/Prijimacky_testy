// Vytvorí "slepé" súbory pre kontrolórov (bez správnej odpovede, so zamiešanými možnosťami).
// node scripts/make-blind.mjs  ->  content/blind/<batch>.json + content/blind/<batch>.map.json
import fs from 'node:fs';
import path from 'node:path';
const rnd = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (s) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);
fs.mkdirSync('content/blind', { recursive: true });
for (const f of fs.readdirSync('content/raw').filter((x) => x.endsWith('.json'))) {
  const d = JSON.parse(fs.readFileSync(path.join('content/raw', f), 'utf8'));
  const map = {}; const qs = [];
  for (const q of d.questions) {
    const r = rnd(hash(q.id)); const ord = [0, 1, 2, 3];
    for (let i = 3; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; }
    map[q.id] = ord; // zobrazená pozícia i -> pôvodný index ord[i]
    qs.push({ id: q.id, ...(q.pid ? { pid: q.pid } : {}), q: q.q, opts: ord.map((k) => q.opts[k]) });
  }
  fs.writeFileSync(`content/blind/${d.batch}.json`, JSON.stringify({ batch: d.batch, passages: d.passages ?? {}, questions: qs }, null, 1));
  fs.writeFileSync(`content/blind/${d.batch}.map.json`, JSON.stringify(map));
  console.log(d.batch, qs.length);
}
