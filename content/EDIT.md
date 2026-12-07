# Protokol opráv banky otázok (editor)

Kontext: banka otázok pre 14–15-ročných žiakov (SR) na prijímacie skúšky na bilingválne gymnázium. Formát otázok a pravidlá kvality: `content\SPEC.md`.
Audit našiel v otázkach nedostatky. Tvojou úlohou je **opraviť presne vymenované otázky** v zdrojových súboroch `content\raw\<dávka>.json`.

## Vstup
Zoznam nálezov: `content\audit\issues\<dávka>.json` – pole {id, current{q,opts,a,why,passage?}, issues[{type,sev,note,fix}]}.
Typy nálezov: `bad_stem` (jazyk/jasnosť zadania, možností alebo `why`), `ambiguous` (viac správnych/žiadna), `hint` (odpoveď sa dá uhádnuť zo štýlu/dĺžky/obsahu zadania),
`level` (náročnosť), `dated` (môže zastarať), `blind_unclear`, `length_bias` (správna je výrazne najdlhšia), `DIRECTIVE` (záväzné rozhodnutie zadávateľa – splň ho presne).
Pole `fix` je návrh audítora – použi ho, ak je dobrý; inak urob lepšiu opravu.

## Pravidlá úprav
1. Edituj len otázky zo zoznamu (a texty `passages`, ak to nález vyžaduje; potom skontroluj, že ostatné otázky viazané na ten istý `pid` ostanú správne a jednoznačné).
2. Raw súbor: `{batch, passages:{p1:"..."}, questions:[{id,cat,sub,lang,diff,pid?,q,opts[4],a(0–3),why}]}`. Kľúč pid v raw je lokálny (napr. `p3`). Zachovaj štruktúru a ostatné polia.
3. **Správna odpoveď musí ostať správna a jednoznačná.** Zachovaj index `a`, ak sa nemení obsah správnej odpovede. Pri zmene čísel/faktov všetko prepočítaj programom a over (výpočty `node -e`).
4. Opravy jazyka: slovenčina podľa aktuálnych pravidiel pravopisu, angličtina britská, žiadne gramatické chyby v zadaní, možnostiach ani `why`. Vysvetlenie (`why`) musí byť **vecne pravdivé** – nesmie učiť nesprávne pravidlo (kontroluj to najmä pri pravopise a tvaroslovi).
5. `hint`/`length_bias`: prepíš dištraktory tak, aby boli vierohodné, **podobne dlhé a rovnakého štýlu** ako správna odpoveď (rozdiel dĺžky do cca ±25 %), ale jednoznačne nesprávne. Správna odpoveď nesmie byť jediná s inou štruktúrou (zátvorka, spojka, slovo zo zadania). Alebo skráť správnu odpoveď, ak je zbytočne rozvláčna. Neprezraď odpoveď zadaním.
6. `ambiguous`: zabezpeč, aby žiadny dištraktor nebol obhájiteľný (zmeň dištraktor alebo zadanie).
7. Ak otázku nemožno rozumne opraviť, nastav na nej `"drop": true` (zostane v súbore, do banky sa nedostane) a zdôvodni v súbore zmien.
8. Nemeň `id`. Nepridávaj nové otázky. Nedotýkaj sa otázok mimo zoznamu. Pracuj iba so súbormi svojej skupiny (iný editor upravuje iné súbory).
9. Po úprave spusti `node C:\Users\admin\prijimacky\scripts\validate.mjs C:\Users\admin\prijimacky\content\raw\<dávka>.json` a oprav hlásené chyby (pozor: validácia hlási aj duplicitné možnosti a zakázané „všetky/žiadna z uvedených“).
10. Scratch súbory len v `content\audit\out\tmp-edit-<tvoja_skupina>\`. Edituj JSON skriptom (node) – zachovaj UTF-8 a diakritiku; po zápise skontroluj `JSON.parse`.

## Výstup
Pre každú dávku zapíš `content\audit\out\<dávka>.edits.json`: `{ "<id>": {"changed": ["q","opts","why","a","passage","drop"], "note": "čo a prečo (1 veta)"} }` pre všetky upravené otázky.
Záverečná správa: počet upravených otázok, počet vyradených (`drop`) s dôvodom a otázky, pri ktorých si si nie si istý.
