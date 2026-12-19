# Zmeny

## 1.10.0

- **Záloha a obnovenie:** žiak si stiahne svoje testy a plán, administrátor údaje všetkých žiakov. Obnovenie doplní iba chýbajúce záznamy.
- Databáza: spustiť `supabase/migration-1.10.0.sql` (bez nej administrátor neobnoví testy žiakov).

## 1.9.0

- **Nový vzhľad:** tmavý ako predvolený, voliteľne „Reliéf“, svetlý alebo podľa zariadenia (Nastavenia).
- **Nové ovládanie:** spodná lišta a hore tlačidlá Späť, Pomocník a Nastavenia.
- **Prehľady:** nová úvodná obrazovka žiaka aj administrátora, kruhové ukazovatele, týždenná aktivita, grafy s podrobnosťami po ťuknutí.
- **Plán:** dá sa uložiť, ukazuje týždenný cieľ a dni do prijímačiek; každý účet má vlastný.
- **Pomocník** s návodom, častými otázkami a informáciami o testoch a údajoch.
- Opravené: pri teste dieťaťa sa už nepíše „tvoja odpoveď“; lišta testu sa na úzkom telefóne nerozpadá.

## 1.8.0

- **Testy aj bez internetu:** appka sa po prvom prihlásení otvorí offline, funguje história, pokrok aj opakovanie chýb a výsledky sa po pripojení samy odošlú.
- **Dvojité potvrdenie** pri odovzdaní a zrušení testu, odhlásení, zmene hesla, pozvánke a zmazaní účtu.

## 1.7.1

- Appka funguje aj po obnovení bez internetu; prihlásenie sa nestratí.
- Odovzdaný test sa najprv uloží v zariadení, takže ho pomalá sieť nestratí.
- Rozbehnutý test sa nezasekne, keď banka medzitým vyradila niektorú otázku.
- Odhlásenie a zmazanie účtu sa lepšie potvrdzujú, test bez odpovede sa nezapočíta.
- Prihlásenie odpustí medzeru za heslom a chyby píše po slovensky; menšie opravy pre admina.
- Banka rozšírená o 550 otázok (spolu 2 756), s väčším podielom náročných.

## 1.7.0
- **Banka rozšírená o 549 otázok** (spolu 2 206). Nová dávka: ľahké 15 %, stredné 43 %, ťažké 42 %.
- **Nový test uprednostňuje nové otázky** (tie, na ktoré si ešte neodpovedal, z celej histórie). Nesprávne zodpovedané môžu tvoriť najviac pätinu testu; preskočené sa vrátia ako nové.
- **Denný graf testovania a prejdená časť banky** pre žiaka aj pre administrátora (za každého žiaka zvlášť).
- Administrácia: **pozvánka pre žiaka** s odkazom na aplikáciu a prihlasovacími údajmi (zdieľať, SMS, kopírovať).
- Opravené: administrátorovi sa do vlastných štatistík miešali testy iných; neodoslaný výsledok sa na zdieľanom zariadení mohol pripísať inému používateľovi.
- Zapracovaná revízia banky: opravené preklepy a nepresnosti (výslovnosť, rok úpravy štúrovčiny, nejednoznačná možnosť, nadbytočné „Doplň.“) a takmer rovnaké otázky dostali spoločnú skupinu, aby sa nestretli v jednom teste.
- Nové otázky prešli riešením naslepo, adverzárnou kontrolou, opakovanou kontrolou opravených otázok a automatickými kontrolami.

## 1.6.0
- **Banka rozšírená o 549 otázok** (spolu 1 657), s väčším podielom náročných: ľahké 16 %, stredné 49 %, ťažké 35 % v novej dávke.
- Nové otázky prešli dvoma kolami riešenia naslepo, adverzárnou kontrolou, kontrolou opravených otázok a automatickými kontrolami.

## 1.5.0
- Administrácia: **celkový čas testovania** každého žiaka (prehľad, detail aj export do Excelu).
- Administrátor môže test **vyradiť zo štatistiky** (dá sa vrátiť) alebo **natrvalo vymazať**; obe akcie vyžadujú dvojité potvrdenie.
  Vyradené testy sa nezapočítavajú do priemeru, času, oblastí, slabých oblastí, opakovania chýb ani do štatistiky otázok.

## 1.4.0
- **Audit celej banky otázok** (1 108 otázok): nezávislé riešenie naslepo so zdrojom/výpočtom (1 018 otázok, 0 rozporov s kľúčom),
  adverzárna kontrola všetkých otázok, opravy 266 otázok a ich opätovné overenie (229/229 naslepo zhoda, 0 nesprávnych kľúčov).
- Opravené vecne nesprávne vysvetlenia (napr. vzory dievča, páví; vid slovesa), nejednoznačné dištraktory, odpovede prezradené zadaním,
  jazykové chyby; prvá pomoc podľa aktuálnych zásad (tlak na ranu namiesto zdvíhania končatiny).
- Odstránené skreslenie dĺžky odpovedí (správna bola najdlhšia v 29 % otázok, teraz 20 %).
- Podobné otázky sa už neobjavia v tom istom teste (skupiny).
- **Nahlásenie chyby v otázke** pri vyhodnotení; v administrácii záložka **Podozrivé otázky** (nahlásenia + štatistika odpovedí žiakov).

## 1.3.0
- Pri otvorení stránky **návod na inštaláciu/uloženie na plochu** pre iPhone/iPad (Safari) aj Android (Chrome, Samsung Internet), s tlačidlom Nainštalovať tam, kde ho prehliadač ponúka. Dá sa skryť a znova otvoriť v pätičke.

## 1.2.0
- Oblasť „Reálie UK a USA“ nahradená **Slovenskými reáliami** (109 nových otázok, slovensky aj anglicky).
- Viditeľná **verzia** v hornej lište a v pätičke (verzia, čas zostavenia, commit, verzia banky otázok).
- **Banner novej verzie** po nasadení, tlačidlo Obnoviť.
- Počas testu **nezhasne displej**.
- **Tréning po oblastiach** bez časového limitu, **opakovanie chýb**, test **zameraný na slabé oblasti**.
- **Odznaky** a **séria dní**.
- **Export do Excelu** (admin), tlač/uloženie výsledku ako **PDF**.
- **Plán učenia** s pripomienkami (.ics).
- **Tmavý režim** (auto/svetlý/tmavý).
- Databáza: stĺpce `kind` a `area` v tabuľke `attempts`.

## 1.1.0
- Zobrazenie verzie.

## 1.0.0
- Prvé vydanie: banka 1 079 otázok, časované testy 10–60 min, admin, Supabase.
