// Používateľský návod a časté otázky (webová verzia).
// PRAVIDLO: pri každej novej verzii skontroluj texty, doplň CHANGES a zmeň HELP_VERSION na verziu z package.json
// (zostavenie inak zlyhá – kontrola je vo vite.config.ts).
export const HELP_VERSION = '1.10.0';

export const CHANGES: string[] = [
  'Záloha údajov do súboru a doplnenie chýbajúcich testov zo zálohy (Nastavenia → Záloha a obnovenie).'
];

type Section = { title: string; steps: string[]; who?: 'admin' | 'user' };

export const GUIDE: Section[] = [
  { title: 'Ovládanie', steps: [
    'Spodná lišta prepína hlavné obrazovky.',
    'Vpravo hore: kruhová šípka vráti na predchádzajúcu obrazovku, „?“ otvorí pomocníka, ⚙ nastavenia.',
    'V nastaveniach si vyberieš vzhľad a môžeš sa odhlásiť.',
    'Počas testu sú lišty skryté, aby nič nerušilo.'
  ] },
  { title: 'Grafy a ukazovatele', steps: [
    'Ťukni na bod v grafe úspešnosti, na deň v týždennej aktivite, na stĺpec denného priebehu alebo na kruhový ukazovateľ. Zobrazí sa bublina s podrobnosťami.',
    'Bublinu zavrieš ťuknutím mimo nej.'
  ] },
  { title: 'Prehľad', who: 'user', steps: [
    'Kruhy ukazujú úspešnosť posledných 5 testov a splnenie týždenného cieľa.',
    'Týždenný cieľ a termín prijímačiek sa berú z tvojho plánu: otvor „Plán“, nastav ho a ťukni „Uložiť plán“.'
  ] },
  { title: 'Testy a tréning', steps: [
    'Vyber dĺžku časovaného testu. 60 minút zodpovedá skutočným prijímačkám.',
    'Otázku si môžeš označiť ⚐ a vrátiť sa k nej cez „Prehľad“.',
    'Po vypršaní času sa test odovzdá sám. Test bez jedinej odpovede sa nezapočíta.',
    'Tréning je bez časového limitu: vyber oblasť alebo opakuj svoje chyby.'
  ] },
  { title: 'Záloha a obnovenie', steps: [
    'Otvor ⚙ → „Záloha a obnovenie“. Žiak zálohuje svoje testy a plán, administrátor testy všetkých žiakov.',
    'Obnovenie doplní iba to, čo na serveri chýba. Nič nezmaže ani neprepíše.',
    'Účty a heslá sa neobnovujú. Zmazaný účet najprv vytvor s rovnakým prihlasovacím menom.',
    'Na zálohu aj obnovu treba internet.'
  ] },
  { title: 'Bez internetu', steps: [
    'Po prvom prihlásení funguje appka aj offline: testy, história aj pokrok.',
    'Výsledky sa uložia v zariadení a po pripojení sa samy odošlú. Nechaj appku chvíľu otvorenú.',
    'Internet treba na prihlásenie, administráciu a nové verzie.'
  ] },
  { title: 'Prehľad detí', who: 'admin', steps: [
    '„Prehľad“ ukazuje súhrn za všetky deti a kartu pre každé dieťa: priemer, testy, čas, vývoj úspešnosti a najslabšiu oblasť.',
    'Ťuknutím na dieťa otvoríš detail: grafy, úspešnosť podľa oblastí a zoznam testov.',
    'Ťuknutím na test uvidíš otázky, odpovede a vysvetlenia.',
    '„Vyradiť“ test nezapočíta do štatistík a dá sa vrátiť. „Vymazať“ ho odstráni natrvalo.',
    'Prehľad sa dá exportovať do Excelu.'
  ] },
  { title: 'Správa účtov', who: 'admin', steps: [
    'V spodnej lište otvor „Správa“ → „Používatelia“.',
    'Účet dieťaťa vytvoríš menom a heslom. „Poslať pozvánku“ vytvorí nové heslo a text s odkazom na appku.',
    'Heslo sa dá zmeniť, účet zmazať aj so všetkými testami.',
    'V záložke „Podozrivé otázky“ sú nahlásenia od žiakov a štatisticky podozrivé otázky.'
  ] }
];

export const FAQ: { q: string; a: string; who?: 'admin' | 'user' }[] = [
  { q: 'Vidí rodič alebo učiteľ moje výsledky?', a: 'Áno, administrátor, ktorý ti vytvoril účet, vidí tvoje testy a odpovede.', who: 'user' },
  { q: 'Zabudol som heslo.', a: 'Požiadaj administrátora, aby ti nastavil nové.', who: 'user' },
  { q: 'Test som robil bez internetu a rodič ho nevidí.', a: 'Pripoj sa na internet a otvor appku. Výsledok sa odošle do minúty.' },
  { q: 'Rodič nevidí plán dieťaťa?', a: 'Plán sa ukladá len v zariadení, kde bol nastavený.', who: 'admin' },
  { q: 'Môže si test vyskúšať aj administrátor?', a: 'Áno, cez „Testy“ v spodnej lište. Jeho výsledky sa nepočítajú do prehľadu detí.', who: 'admin' },
  { q: 'Môžem si obnoviť omylom vymazaný test?', a: 'Áno, ak je v zálohe vytvorenej pred vymazaním. Otvor ⚙ → „Záloha a obnovenie“.' },
  { q: 'Našiel som chybu v otázke.', a: 'Pri vyhodnotení testu ťukni na „Nahlásiť chybu v otázke“. Nahlásenie dostane administrátor.' }
];

// Informácie o banke otázok, testoch, hodnotení a údajoch.
// PRAVIDLO: pri zmene výberu otázok (lib/test.ts), hodnotenia alebo ukladania údajov uprav aj tieto texty.
export const BANK: string[] = [
  'Testy sú zostavované podľa predlôh z dostupných testov daného typu škôl a sú určené žiakom 9. ročníka. Nie sú to oficiálne otázky žiadnej školy ani úradu a aplikácia s nimi nie je spojená.',
  'Otázky prešli kontrolou, ani tá však nie je neomylná.',
  'Ak sa ti niektorá otázka zdá podozrivá, pri vyhodnotení testu ťukni na „Nahlásiť chybu v otázke“.',
  'Každá otázka má 4 možnosti, práve jednu správnu a krátke vysvetlenie.'
];

export const BUILDING: string[] = [
  'Zloženie vychádza zo vzorového prijímacieho testu bilingválneho gymnázia: 70 otázok za 60 minút, v pomere oblastí uvedenom v tabuľke. Kratšie testy majú úmerne menej otázok.',
  'Prednosť majú otázky, na ktoré si ešte neodpovedal. Najviac pätinu testu môžu tvoriť otázky, na ktoré si naposledy odpovedal zle.',
  'Keď nové otázky v oblasti dôjdu, vracajú sa nesprávne a potom najdávnejšie správne zodpovedané.',
  'Poradie možností sa pri každom teste mieša. Otázky k rovnakému textu idú spolu.',
  '„Zamerať na slabé oblasti“ pridá viac otázok z oblastí, kde sa ti darí menej.',
  'Tréning sa skladá z jednej oblasti a „Chyby“ z otázok naposledy zodpovedaných zle. Oboje je bez časového limitu.'
];

export const SCORING: string[] = [
  'Za správnu odpoveď je 1 bod. Za nesprávnu ani chýbajúcu sa body neodpočítavajú.',
  'Percentá sú podiel získaných bodov z počtu otázok.',
  'Po vypršaní času sa test odovzdá sám. Test bez jedinej odpovede sa nezapočíta.',
  '„Úspešnosť“ na prehľade žiaka je priemer posledných 5 pokusov vrátane tréningu. Administrátor vidí priemer všetkých pokusov.',
  'Týždenný cieľ je počet dní krát minúty z plánu (bez plánu 90 minút). Séria počíta dni po sebe s aspoň jedným odovzdaným pokusom.',
  'Testy vyradené administrátorom sa nezapočítavajú nikam.',
  'Výsledok je orientačný. Nepredpovedá, ako dopadnú skutočné prijímačky.'
];

export const PRIVACY: { title: string; items: string[] }[] = [
  { title: 'Čo sa ukladá na serveri', items: [
    'Prihlasovacie meno, zobrazované meno a heslo (heslo len v nečitateľnej podobe).',
    'Výsledky testov vrátane odpovedí a nahlásenia chýb v otázkach.',
    'Server prevádzkuje služba Supabase. Appka nepýta e-mail, telefón ani polohu a nemá reklamy ani analytické nástroje.'
  ] },
  { title: 'Čo ostáva len v zariadení', items: [
    'Kópia tvojej histórie na používanie bez internetu, neodoslané výsledky, rozbehnutý test, plán učenia a vzhľad.'
  ] },
  { title: 'Kto údaje vidí a ako ich zmazať', items: [
    'Žiak vidí svoje testy, administrátor testy všetkých žiakov.',
    'Administrátor môže vymazať jednotlivý test alebo celý účet aj so všetkými testami.',
    'Záloha je nešifrovaný súbor, ktorý si vytvoríš sám. Vymazanie zo servera sa na už stiahnuté súbory nevzťahuje.'
  ] }
];
