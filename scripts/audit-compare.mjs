// Spojí výsledky auditu (naslepo + adverzárne) a vytvorí zoznam sporov na posúdenie.
// node scripts/audit-compare.mjs
import fs from 'node:fs';
const bank = JSON.parse(fs.readFileSync('public/questions.json', 'utf8'));
const Q = new Map(bank.questions.map((q) => [q.id, q]));
const dir = process.argv[2] ?? 'content/audit';
const onlyIds = fs.existsSync(`${dir}/ids.json`) ? new Set(JSON.parse(fs.readFileSync(`${dir}/ids.json`, 'utf8'))) : null;
const res = {}; for (const q of bank.questions.filter((x) => !onlyIds || onlyIds.has(x.id))) res[q.id] = { blind: 'none', how: '', src: '', ev: '', note: '', adv: 'none', sev: 0, advNote: '', fix: '' };
const cnt = { files: 0 };
for (const f of fs.readdirSync(`${dir}/out`).filter((x) => x.endsWith('.blind.json'))) {
  const pack = f.replace('.blind.json', '');
  const mapF = `${dir}/blind/${pack}.map.json`; if (!fs.existsSync(mapF)) continue;
  const map = JSON.parse(fs.readFileSync(mapF, 'utf8'));
  let d; try { d = JSON.parse(fs.readFileSync(`${dir}/out/${f}`, 'utf8')); } catch (e) { console.log('NEPLATNÝ JSON', f); continue; }
  cnt.files++;
  for (const [id, m] of Object.entries(map)) {
    const r = d[id]; const q = Q.get(id); if (!r || !q || !res[id]) continue;
    const k = 'abcd'.indexOf(String(r.ans).toLowerCase());
    res[id].how = r.how ?? ''; res[id].src = r.src ?? ''; res[id].ev = r.evidence ?? ''; res[id].note = r.note ?? '';
    res[id].blind = k < 0 ? 'unclear' : m[k] === q.a ? 'ok' : 'conflict';
    res[id].vote = k < 0 ? '?' : 'abcd'[m[k]];
  }
}
for (const f of fs.readdirSync(`${dir}/out`).filter((x) => x.endsWith('.adv.json'))) {
  let d; try { d = JSON.parse(fs.readFileSync(`${dir}/out/${f}`, 'utf8')); } catch { console.log('NEPLATNÝ JSON', f); continue; }
  cnt.files++;
  for (const [id, r] of Object.entries(d)) if (res[id]) { res[id].adv = r.v ?? 'ok'; res[id].sev = r.sev ?? 0; res[id].advNote = r.note ?? ''; res[id].fix = r.fix ?? ''; }
}
fs.writeFileSync(`${dir}/summary.json`, JSON.stringify(res));
const tally = (k, f) => Object.values(res).reduce((a, r) => ((a[f(r)] = (a[f(r)] || 0) + 1), a), {});
console.log('súborov:', cnt.files);
console.log('naslepo:', tally('b', (r) => r.blind));
console.log('how:', tally('h', (r) => r.how || '-'));
console.log('adverzárne:', tally('a', (r) => r.adv), ' sev≥2:', Object.values(res).filter((r) => r.sev >= 2).length);
const rep = [];
for (const [id, r] of Object.entries(res)) {
  const q = Q.get(id);
  if (r.blind === 'conflict' || r.blind === 'unclear' || r.sev >= 2 || r.adv === 'wrong_key') {
    rep.push(`### ${id} [blind=${r.blind}${r.vote ? ' vote=' + r.vote : ''}, adv=${r.adv} sev=${r.sev}]\n${q.pid ? '[TEXT] ' + bank.passages[q.pid].slice(0, 300).replace(/\n/g, ' ') + '\n' : ''}${q.q}\n${q.opts.map((o, i) => `${'abcd'[i]}) ${o}${i === q.a ? '   <== KĽÚČ' : ''}`).join('\n')}\nwhy: ${q.why}\nBLIND(${r.how}) ${r.src}: ${r.ev} ${r.note}\nADV: ${r.advNote} | FIX: ${r.fix}\n`);
  }
}
fs.writeFileSync(`${dir}/disputes.md`, rep.join('\n'));
console.log('sporných/označených:', rep.length, '-> content/audit/disputes.md');
