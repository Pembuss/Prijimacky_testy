// Export banky otázok do Excelu na zdieľanie, správu a revíziu.
// Použitie: node scripts/export-bank.mjs [výstup.xlsx]
import fs from 'node:fs';
import ExcelJS from 'exceljs';

const bank = JSON.parse(fs.readFileSync('public/questions.json', 'utf8'));
const CAT = {
  sj: 'Slovenský jazyk a literatúra', bio: 'Biológia', real: 'Slovenské reálie', en: 'English (grammar & reading)',
  sci: 'Geografia, chémia, fyzika', mat: 'Mathematics', civ: 'Občianska náuka a všeobecné znalosti'
};
const ORDER = ['sj', 'bio', 'real', 'en', 'sci', 'mat', 'civ'];
const LANG = { sk: 'slovenčina', en: 'English' };
const DIFF = { 1: '1 – ľahká', 2: '2 – stredná', 3: '3 – náročná' };
const METHOD = { c: 'výpočet', s: 'zdroj', r: 'pravidlo', k: 'znalosť (slabší dôkaz)' };
const decodeVer = (v) => {
  if (!v) return '';
  const [m, ...rest] = v.split('+');
  const parts = [METHOD[m] ?? m];
  if (rest.includes('a')) parts.push('adverzárna kontrola');
  if (rest.includes('e')) parts.push('upravená a znovu overená');
  return parts.join(' + ');
};

const out = process.argv[2] ?? `export/banka-otazok-${bank.meta.version}.xlsx`;
fs.mkdirSync(out.replace(/[\\/][^\\/]*$/, '') || '.', { recursive: true });

const wb = new ExcelJS.Workbook();
wb.created = new Date();
const head = (ws) => { ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }; ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } }; ws.getRow(1).alignment = { vertical: 'middle', wrapText: true }; ws.views = [{ state: 'frozen', ySplit: 1, xSplit: 1 }]; };

// ---- Návod ----
const info = wb.addWorksheet('Návod');
info.columns = [{ width: 28 }, { width: 100 }];
const cnt = {}; bank.questions.forEach((q) => (cnt[q.cat] = (cnt[q.cat] ?? 0) + 1));
[
  ['Banka otázok – Prijímačky', `verzia banky ${bank.meta.version}, ${bank.meta.count} otázok, exportované ${new Date().toLocaleDateString('sk-SK')}`],
  ['', ''],
  ['List „Otázky“', 'Jedna otázka na riadok. Stĺpce sivé = údaje z banky (nemeň ich priamo). Stĺpce žlté (Stav revízie, Poznámka revízora, Návrh opravy) vypĺňa revízor.'],
  ['List „Texty“', 'Texty na čítanie s porozumením. Otázky k nim majú v stĺpci „Text (ID)“ rovnaké ID.'],
  ['Stav revízie', 'Rozbaľovací zoznam: Nerevidované / V poriadku / Treba opraviť / Vyradiť. Podľa neho sa dá filtrovať (šípky v hlavičke).'],
  ['Správna odpoveď', 'Písmeno možnosti A–D tak, ako je uvedené v zozname. Žiakom sa možnosti v teste premiešajú.'],
  ['Náročnosť', '1 ľahká, 2 stredná, 3 náročná.'],
  ['Overenie (audit)', 'Ako bola odpoveď overená nezávisle: výpočet / zdroj (web, slovníky) / pravidlo / znalosť (slabší dôkaz – tieto sú najlepšie na kontrolu učiteľom). „adverzárna kontrola“ = prísny recenzent sa ju pokúšal vyvrátiť. „upravená a znovu overená“ = po oprave bola overená znova.'],
  ['Skupina', 'Podobné otázky majú rovnakú skupinu a v jednom teste sa spolu nezobrazia.'],
  ['', ''],
  ['Počty podľa oblastí', ''],
  ...ORDER.map((c) => [CAT[c], cnt[c] ?? 0]),
  ['Spolu', bank.questions.length],
  ['', ''],
  ['Ako vrátiť zmeny do banky', 'Pošli upravený súbor späť (alebo len riadky so stavom „Treba opraviť“ / „Vyradiť“ a návrhom opravy). Opravy sa zapíšu do zdrojových súborov, banka sa prebuduje a nasadí.']
].forEach((r) => info.addRow(r));
info.getRow(1).font = { bold: true, size: 14 };
info.getColumn(1).font = { bold: true };
info.getColumn(2).alignment = { wrapText: true, vertical: 'top' };

// ---- Otázky ----
const ws = wb.addWorksheet('Otázky');
ws.columns = [
  { header: 'ID', key: 'id', width: 11 }, { header: 'Oblasť', key: 'cat', width: 24 }, { header: 'Podoblasť', key: 'sub', width: 18 },
  { header: 'Jazyk', key: 'lang', width: 11 }, { header: 'Náročnosť', key: 'diff', width: 12 }, { header: 'Text (ID)', key: 'pid', width: 10 },
  { header: 'Otázka', key: 'q', width: 60 },
  { header: 'A', key: 'a', width: 32 }, { header: 'B', key: 'b', width: 32 }, { header: 'C', key: 'c', width: 32 }, { header: 'D', key: 'd', width: 32 },
  { header: 'Správna odpoveď', key: 'ans', width: 11 }, { header: 'Správna – text', key: 'anst', width: 32 },
  { header: 'Vysvetlenie', key: 'why', width: 55 }, { header: 'Overenie (audit)', key: 'ver', width: 28 }, { header: 'Skupina', key: 'grp', width: 14 },
  { header: 'Stav revízie', key: 'st', width: 15 }, { header: 'Poznámka revízora', key: 'note', width: 40 }, { header: 'Návrh opravy', key: 'fix', width: 40 }
];
head(ws);
const catIdx = Object.fromEntries(ORDER.map((c, i) => [c, i]));
const qs = [...bank.questions].sort((x, y) => catIdx[x.cat] - catIdx[y.cat] || x.id.localeCompare(y.id));
for (const q of qs) {
  ws.addRow({
    id: q.id, cat: CAT[q.cat] ?? q.cat, sub: q.sub ?? '', lang: LANG[q.lang] ?? q.lang, diff: DIFF[q.diff] ?? q.diff, pid: q.pid ?? '',
    q: q.q, a: q.opts[0], b: q.opts[1], c: q.opts[2], d: q.opts[3], ans: 'ABCD'[q.a], anst: q.opts[q.a], why: q.why ?? '',
    ver: decodeVer(q.ver), grp: q.grp ?? '', st: 'Nerevidované', note: '', fix: ''
  });
}
const last = ws.rowCount;
ws.eachRow((row, n) => {
  row.alignment = { vertical: 'top', wrapText: true };
  if (n === 1) return;
  for (const k of ['st', 'note', 'fix']) row.getCell(k).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF8DC' } };
  for (const k of ['id', 'cat', 'sub', 'lang', 'diff', 'pid', 'q', 'a', 'b', 'c', 'd', 'ans', 'anst', 'why', 'ver', 'grp']) row.getCell(k).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } };
  row.getCell('ans').font = { bold: true }; row.getCell('anst').font = { bold: true, color: { argb: 'FF166534' } };
  row.getCell('st').dataValidation = { type: 'list', allowBlank: false, formulae: ['"Nerevidované,V poriadku,Treba opraviť,Vyradiť"'] };
});
ws.autoFilter = { from: 'A1', to: { row: 1, column: ws.columns.length } };
ws.addConditionalFormatting({
  ref: `Q2:Q${last}`,
  rules: [
    { type: 'cellIs', operator: 'equal', formulae: ['"V poriadku"'], style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFBBF7D0' } } } },
    { type: 'cellIs', operator: 'equal', formulae: ['"Treba opraviť"'], style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFFDE68A' } } } },
    { type: 'cellIs', operator: 'equal', formulae: ['"Vyradiť"'], style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFFECACA' } } } }
  ]
});

// ---- Texty ----
const wp = wb.addWorksheet('Texty');
wp.columns = [{ header: 'Text (ID)', key: 'id', width: 12 }, { header: 'Oblasť', key: 'cat', width: 24 }, { header: 'Text', key: 't', width: 110 }, { header: 'Počet otázok', key: 'n', width: 12 }, { header: 'ID otázok', key: 'qs', width: 40 }];
head(wp);
for (const [id, t] of Object.entries(bank.passages)) {
  const related = qs.filter((q) => q.pid === id);
  wp.addRow({ id, cat: CAT[related[0]?.cat] ?? '', t, n: related.length, qs: related.map((q) => q.id).join(', ') });
}
wp.eachRow((r) => (r.alignment = { vertical: 'top', wrapText: true }));
wp.autoFilter = { from: 'A1', to: 'E1' };

await wb.xlsx.writeFile(out);
console.log(`${out}: ${qs.length} otázok, ${Object.keys(bank.passages).length} textov`);
