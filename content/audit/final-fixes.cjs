// Posledné opravy po znovuoverení (audit v1.4.0). Jednorazový skript.
const fs = require('fs');
const files = {};
const R = {};
for (const f of fs.readdirSync('content/raw')) {
  const d = JSON.parse(fs.readFileSync('content/raw/' + f, 'utf8'));
  files[f] = d;
  for (const q of d.questions) R[q.id] = { q, d };
}
const Q = (id) => R[id].q;
const setOpt = (id, oldStart, val) => {
  const q = Q(id); const i = q.opts.findIndex((o) => o.startsWith(oldStart));
  if (i < 0) throw new Error(id + ': možnosť nenájdená: ' + oldStart);
  q.opts[i] = val;
};
const log = [];
const ch = (id, what) => log.push(id + ': ' + what);

// --- závažnejšie (sev 2) ---
{ const { q, d } = R['sj-literatura-011']; d.passages[q.pid] = d.passages[q.pid].replace('do zlata a červena', 'dozlata a dočervena'); ch('sj-literatura-011', 'ukážka: dozlata a dočervena'); }
setOpt('sj-literatura-012', 'metaforu', 'onomatopoju'); ch('sj-literatura-012', 'dištraktor metafora -> onomatopoja');
Q('sj-literatura-027').q = 'Ktorý literárny druh vyjadruje najmä city, nálady a myšlienky a spravidla nerozpráva súvislý príbeh?';
setOpt('sj-literatura-027', 'reportáž', 'publicistika'); ch('sj-literatura-027', 'zadanie bez „lyrického subjektu“');
setOpt('real-059', 'Tomáša Uhorčíka', 'Juraja Fándlyho'); ch('real-059', 'dištraktor Uhorčík nahradený');
// --- prvá pomoc: najprv ochrana a tlak, 112 volá okoloidúci ---
{ const { q, d } = R['bio-055'];
  d.passages[q.pid] = 'Pri silnom krvácaní z rany na ruke si zachránca rýchlo nasadil jednorazové rukavice, ranu prekryl čistou gázou a pevne na ňu tlačil. Okoloidúceho požiadal, aby zavolal na číslo 112. Tlak neuvoľnil, kým nedorazila záchranná služba.';
  q.a = q.opts.indexOf('nasadil si rukavice');
  q.why = 'Podľa textu si zachránca najprv nasadil rukavice, potom ranu prekryl a tlačil na ňu; na 112 volal okoloidúci.';
  ch('bio-055', 'text p5 a kľúč (prvý krok: rukavice)'); }
// --- kozmetika (sev 1) ---
Q('bio-001').q = 'Ktorá bunková organela je hlavným miestom uvoľňovania energie zo živín (bunkového dýchania)?';
Q('bio-050').q = 'Ktoré tvrdenie najlepšie vystihuje hlavnú myšlienku textu?';
setOpt('civ-062', 'Sharing power', 'Dividing power stops any single group from controlling everything.');
Q('en-gram-087').why = 'Po minulom uvádzacom slovese (said) sa prítomný čas v nepriamej reči posúva do minulého: am → was.';
setOpt('en-reading-037', 'Teenagers', 'Young people who want to practise English');
setOpt('real-061', 'Slováci chcú', 'Slovensko bude v spoločnom štáte s Čechmi');
setOpt('real-069', 'Koledovanie po domoch', 'Chodenie s betlehemom');
Q('real-096').q = Q('real-096').q.replace('What is fašiangy', 'What are fašiangy');
Q('sci-chemfyz-007').diff = 1; Q('sci-chemfyz-010').diff = 1;
Q('sci-chemfyz-023').q = 'Astronaut preletí zo Zeme na Mesiac. Čo platí?';
Q('sj-lex-018').why = 'Autor naznačuje, že dlhé prejavy hostí nudili (pozerali na hodinky), a kladne vyzdvihuje úprimný smiech pri scénke žiakov.';
setOpt('sj-lex-031', 'nezačali sa báť', 'nezačali sa hádať o škody');
setOpt('sj-lex-051', 'je pokojný, hoci', 'je pokojný, ale cíti ľútosť');
Q('sj-lex-047').q = 'Ktoré slovo je odborný lekársky názov zlomeniny?';
Q('sj-literatura-015').why = 'Dramatický text sa skladá z replík postáv a scénických poznámok (remariek), nie z rozprávania ani strof.';
setOpt('sj-literatura-037', 'Autor vytvára', 'Vytvára fiktívny svet a využíva obrazné pomenovania.');
setOpt('sj-literatura-039', 'Nepozná sa autor', 'Autor býva neznámy a dielo sa šíri ústnym podaním.');
setOpt('sj-literatura-045', 'pravidelné striedanie', 'pravidelné striedanie prízvučných a neprízvučných slabík');
Q('sj-literatura-045').why = 'Rytmus je pravidelné striedanie prízvučných a neprízvučných (príp. dlhých a krátkych) slabík vo verši.';
Q('sj-pravopis-006').why = 'Pôjdeme je budúci čas slovesa ísť (niektoré pohybové slovesá tvoria budúci čas predponou po-/pô-: pôjdem, pobežím); koncovka -me označuje 1. osobu množného čísla.';
Q('sj-pravopis-053').q = 'V ktorej dvojici je druhé slovo utvorené od prvého predponou ne-?';
{ const q = Q('sj-skladba-078'); q.q = 'Na základe čoho sa Ľudovít Štúr a jeho spolupracovníci v roku 1843 rozhodli vytvoriť spisovnú slovenčinu?';
  q.opts = q.opts.map((o) => (/slovenského$/.test(o) ? o + ' nárečia' : o)); }
for (const id of ['bio-001', 'bio-050', 'civ-062', 'en-gram-087', 'en-reading-037', 'real-061', 'real-069', 'real-096', 'sci-chemfyz-007', 'sci-chemfyz-010', 'sci-chemfyz-023', 'sj-lex-018', 'sj-lex-031', 'sj-lex-051', 'sj-lex-047', 'sj-literatura-015', 'sj-literatura-037', 'sj-literatura-039', 'sj-literatura-045', 'sj-pravopis-006', 'sj-pravopis-053', 'sj-skladba-078']) ch(id, 'kozmetická oprava');
// --- skupiny: otázky z jednej skupiny sa v teste neobjavia spolu ---
const groups = {
  'g-bryndza': ['real-071', 'real-089'], 'g-velka-noc': ['real-069', 'real-093'], 'g-stefanik': ['real-056', 'real-101'],
  'g-janosik': ['real-059', 'real-103'], 'g-fasiangy': ['real-096', 'real-013', 'real-014'], 'g-lend': ['en-vocab-043', 'en-vocab-096'],
  'g-autori': ['sj-literatura-053', 'sj-literatura-055', 'sj-literatura-063']
};
for (const [g, ids] of Object.entries(groups)) for (const id of ids) Q(id).grp = g;
for (const [f, d] of Object.entries(files)) fs.writeFileSync('content/raw/' + f, JSON.stringify(d, null, 1));
fs.writeFileSync('content/audit/final-fixes.log', log.join('\n'));
console.log(log.length, 'zmien; bio-055 a =', Q('bio-055').a, '; sj-skladba-078:', Q('sj-skladba-078').opts.join(' | '));
