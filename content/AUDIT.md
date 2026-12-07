# Protokol auditu banky otázok

Banka otázok pre prípravu 14–15-ročných žiakov (9. ročník ZŠ, SR) na prijímacie skúšky na bilingválne gymnázium.
Každý balík spracuj **sám a dôkladne**. Pracuj iba so súbormi, ktoré ti zadávateľ uvedie. Zapisuj iba do `content\audit\out\`.
Scratch súbory: iba v `content\audit\out\tmp-<tvoj_balík>\` (inde nezapisuj, aby sa agenti neprepisovali).

## Sekcia A – nezávislé overenie NASLEPO (balíky `content\audit\blind\<balík>.json`)
Súbor obsahuje `passages` (texty) a `questions` [{id, pid?, q, opts[4]}]. **Správnu odpoveď nepoznáš a nesmieš ju hľadať.**
ZAKÁZANÉ čítať: `content\raw`, `content\checks`, `content\audit\adv`, `public\questions.json`, `content\verdicts.json`, `content\overrides.json`,
`content\review.md`, `*.map.json`. Porušenie znehodnotí audit.

Pre KAŽDÚ otázku zisti správnu odpoveď **z autoritatívneho zdroja alebo výpočtom**, nie z intuície:
- **Fakty** (história, geografia, biológia, občianska náuka, literatúra, reálie, chémia, fyzika): použi vyhľadávanie na webe
  (načítaj nástroje WebSearch/WebFetch cez ToolSearch, ak sú odložené). Preferuj: slovenskú a anglickú Wikipédiu, encyklopédie (Britannica, Encyclopaedia Beliana),
  oficiálne stránky (slovensko.sk, Ústava SR na slov-lex.sk, statistics.sk, SAV, sazp.sk, UNESCO, ŠÚ), učebnice.
- **Jazyk – slovenčina** (pravopis, tvaroslovie, skladba, slovotvorba, štylistika): pravidlá podľa *Pravidiel slovenského pravopisu* (pravidla.juls.savba.sk)
  a *Krátkeho slovníka slovenského jazyka* / *Slovníka súčasného slovenského jazyka* (slovnik.juls.savba.sk); pri literatúre encyklopédie/Wikipédia.
- **Jazyk – angličtina** (gramatika, slovná zásoba, idiómy): Cambridge Dictionary, Oxford Learner's Dictionaries, English Grammar Today (Cambridge), British Council LearnEnglish.
- **Matematika, fyzika, chémia – výpočty**: výsledok SKUTOČNE vypočítaj programom (`node -e "..."` alebo skript v tvojom tmp priečinku) a vypíš výpočet; neodhaduj.
- Pri otázkach viazaných na text (`pid`) čerpaj odpoveď z priloženého textu.
- Jednoznačnosť: ak je podľa zdroja/výpočtu správna viac než jedna možnosť, alebo žiadna, alebo je zadanie vecne/jazykovo chybné → `"ans": "?"` a vysvetli v `note`.
- Citát: krátky (max 25 slov), doslovný, v jazyku zdroja. Nekopíruj dlhé pasáže.

### Výstup (súbor `content\audit\out\<balík>.blind.json`)
Platný JSON objekt, kľúč = id otázky, pre VŠETKY otázky balíka:
```json
{ "mat-001": {"ans":"b", "how":"computed", "src":"node", "evidence":"12*0.5*9 = 54", "note":""},
  "bio-007": {"ans":"c", "how":"source", "src":"https://...", "evidence":"≤25 slov citát", "note":""},
  "sjlex-012": {"ans":"?", "how":"source", "src":"https://...", "evidence":"...", "note":"dve možnosti sú správne: a aj d"} }
```
`ans` = písmeno `a`–`d` podľa poradia v `opts` (tak, ako je zobrazené v súbore), alebo `?`.
`how` ∈ `computed` | `source` | `rule` | `knowledge` (iba ak sa zdroj nedal nájsť; vtedy v `note` napíš prečo).
Odpovede priraď ku konkrétnemu `id` (nie podľa poradia!). Pracuj po dávkach ~10 otázok a priebežne dopĺňaj súbor (Write celého JSON, alebo skript, ktorý objekt zloží).
Na konci over: `node -e "const d=JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'));console.log(Object.keys(d).length)" <súbor>` = počet otázok balíka.
Záverečná správa: iba počty (vyriešené, `?`, počet `how=knowledge`).

## Sekcia B – ADVERZÁRNA kontrola (balíky `content\audit\adv\<balík>.json`, obsahujú kľúč `correct`)
Si prísny skúšajúci a recenzent. Tvojou úlohou je **vyvrátiť** každú otázku: nájsť dôvod, prečo je zlá. Pre každú otázku skontroluj:
1. **Správny kľúč**: je `correct` skutočne správna? (výpočty prepočítaj programom, fakty over; pri sporných použi web.)
2. **Jednoznačnosť**: je aspoň jeden dištraktor tiež obhájiteľný (iná prijateľná odpoveď, regionálna/variantná forma, závislé od učebnice)?
3. **Zadanie**: gramatika/pravopis/štylistika zadania aj možností, nejasnosť, zavádzajúce znenie, chýbajúci kontext, odkaz na obrázok.
4. **Vhodnosť**: primeranosť pre 14–15-ročných v SR (obsah, náročnosť, jazyk), kultúrna vhodnosť pre slovenský kontext, nezastaranosť faktov
   (údaje, ktoré sa menia – funkcie, počty, ceny – sú problém), citlivý obsah.
5. **Indície**: dá sa odpoveď uhádnuť z dĺžky alebo štýlu možností (správna je výrazne dlhšia/konkrétnejšia ako dištraktory)?
6. **Vysvetlenie** (`why`): zodpovedá odpovedi, je pravdivé a bez gramatických chýb.
7. **Duplicita**: je otázka zmysluplne odlišná od ostatných v balíku?

### Výstup (`content\audit\out\<balík>.adv.json`)
JSON objekt id → `{ "v": "ok|ambiguous|wrong_key|bad_stem|level|dated|hint", "sev": 0-3, "note": "...", "fix": "..." }`
- `v`: `ok` (nenašiel si nič), `wrong_key` (kľúč je nesprávny), `ambiguous` (viac správnych/žiadna), `bad_stem` (jazyk/jasnosť zadania či možností/why),
  `level` (nevhodná náročnosť/obsah), `dated` (môže zastarať), `hint` (uhádnuteľné z dĺžky/štýlu).
- `sev`: 0 bez problému, 1 kozmetika, 2 oprav pred použitím, 3 vyraď/zásadná chyba.
- `note`: stručne PREČO (1–2 vety, s dôkazom). `fix`: konkrétny návrh opravy textu (iba ak `sev` ≥ 1), inak "".
Pre všetky otázky balíka zapíš záznam (aj `ok`). Pri `ok` nechaj `note` prázdne. Nevymýšľaj problémy – hlás len tie, ktoré vieš zdôvodniť.
Over počet kľúčov ako v sekcii A. Záverečná správa: počty podľa `v`.
