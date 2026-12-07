import fs from 'node:fs';
import nspell from 'nspell';
import sk from 'dictionary-sk';
import en from 'dictionary-en-gb';
const bank = JSON.parse(fs.readFileSync('public/questions.json', 'utf8'));
const spSk = nspell(sk), spEn = nspell(en);
const hasSk = (t) => /[áäčďéíĺľňóôŕšťúýž]/i.test(t) || /\b(je|sa|na|do|že|ktor\w+)\b/i.test(t);
// slová, ktoré sú zámerne v otázke chybné/nesprávne (pravopisné otázky) – kontrolujeme len text bez možností pri sj-pravopis
const unk = new Map();
function check(id, text) {
  for (const w of text.split(/[^\p{L}'’-]+/u)) {
    const t = w.replace(/^[-'’]+|[-'’]+$/g, '');
    if (t.length < 3 || /^[A-ZÁČĎÉÍĽŇÓŠŤÚÝŽ]/.test(t)) continue;
    const ok = (sp) => sp.correct(t) || sp.correct(t.toLowerCase());
    if (!ok(spSk) && !ok(spEn)) { const k = t.toLowerCase(); if (!unk.has(k)) unk.set(k, []); unk.get(k).push(id); }
  }
}
for (const q of bank.questions) {
  const parts = [q.q, ...q.opts.map(String), q.why];
  if (q.pid) parts.push(bank.passages[q.pid]);
  for (const p of parts) {
    check(q.id, p);
  }
}
const arr = [...unk].map(([k, ids]) => [k, [...new Set(ids)]]).sort((a, b) => b[1].length - a[1].length);
console.log('nezname slová celkom:', arr.length);
fs.writeFileSync('content/spell-unknown.json', JSON.stringify(arr));
for (const [k, ids] of arr.slice(0, 60)) console.log(k, ids.slice(0, 3).join(','), ids.length);
