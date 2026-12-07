// Hárok pre učiteľku slovenčiny: najrizikovejšie jazykové otázky + náhodná vzorka. node scripts/teacher-sheet.mjs [počet]
import fs from 'node:fs';
const bank = JSON.parse(fs.readFileSync('public/questions.json', 'utf8'));
const sum = fs.existsSync('content/audit/summary.json') ? JSON.parse(fs.readFileSync('content/audit/summary.json', 'utf8')) : {};
const N = +process.argv[2] || 120;
const sj = bank.questions.filter((q) => q.cat === 'sj');
const risk = (q) => { const r = sum[q.id] ?? {}; let s = 0;
  if (r.blind === 'conflict' || r.blind === 'unclear') s += 5;
  if (r.sev >= 1) s += r.sev; if (r.how === 'knowledge') s += 2; if (r.how === 'rule') s += 1;
  if (/pravopis|skladba|lex/.test(q.id)) s += 1; if (q.diff === 3) s += 1; return s + Math.random() * 0.5; };
const picked = sj.map((q) => [q, risk(q)]).sort((a, b) => b[1] - a[1]).slice(0, N).map((x) => x[0]).sort((a, b) => a.id.localeCompare(b.id));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
let html = `<!doctype html><html lang="sk"><meta charset="utf-8"><title>Hárok pre učiteľku slovenčiny</title><style>
body{font-family:Arial,sans-serif;font-size:11pt;max-width:800px;margin:20px auto}h1{font-size:16pt}
.q{border:1px solid #888;padding:8px 10px;margin:10px 0;page-break-inside:avoid}.p{background:#f3f3f3;padding:6px;margin-bottom:6px;font-size:10pt}
.k{color:#060;font-weight:bold}.sign{margin-top:6px;font-size:10pt}.box{display:inline-block;width:12px;height:12px;border:1px solid #000;margin:0 4px 0 12px;vertical-align:middle}</style>
<h1>Hárok na overenie otázok – slovenský jazyk a literatúra</h1>
<p>Prosím o posúdenie ${picked.length} otázok. Pri každej označte, či je <b>kľúč správny</b> (zelene) a či má otázka jedinú správnu odpoveď a je jazykovo bezchybná. Poznámky pripíšte.<br>Posudzovateľ: ____________________ Dátum: ____________</p>`;
for (const q of picked) {
  html += `<div class="q"><b>${q.id}</b>${q.pid ? `<div class="p">${esc(bank.passages[q.pid])}</div>` : ''}<div>${esc(q.q)}</div><div>${q.opts.map((o, i) => `<div class="${i === q.a ? 'k' : ''}">${'abcd'[i]}) ${esc(o)}${i === q.a ? ' ✓' : ''}</div>`).join('')}</div><div style="font-size:9pt;color:#444">Vysvetlenie: ${esc(q.why)}</div><div class="sign"><span class="box"></span>kľúč správny<span class="box"></span>kľúč nesprávny<span class="box"></span>nejednoznačné<span class="box"></span>jazykovo chybné &nbsp; Poznámka: ______________________________</div></div>`;
}
fs.writeFileSync('content/audit/harok-ucitelka.html', html + '</html>');
console.log('Hárok:', picked.length, 'otázok -> content/audit/harok-ucitelka.html');
