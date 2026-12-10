// V exporte nechá stav revízie len pri už schválených otázkach.
const E = require('../../../node_modules/exceljs');
const fs = require('fs'), path = require('path');
(async () => {
  const [oldFile, newFile] = process.argv.slice(2);
  const a = new E.Workbook(); await a.xlsx.readFile(oldFile); const st = new Map();
  a.getWorksheet('Otázky').eachRow((r, n) => { if (n > 1) st.set(String(r.getCell(1).value), [17, 18, 19].map((c) => r.getCell(c).value)); });
  const b = new E.Workbook(); await b.xlsx.readFile(newFile); let kept = 0, nw = 0;
  b.getWorksheet('Otázky').eachRow((r, n) => { if (n === 1) return; const v = st.get(String(r.getCell(1).value)); if (!v) { nw++; return; } [17, 18, 19].forEach((c, i) => (r.getCell(c).value = v[i])); kept++; });
  await b.xlsx.writeFile(newFile); console.log({ prenesene: kept, nove: nw });
})();
