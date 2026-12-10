# Doplnok k SPEC.md – rozšírenie banky (dávka 2 z 6)

Najprv si PREČÍTAJ `C:\Users\admin\prijimacky\content\SPEC.md` (formát, štýl, kritické pravidlá kvality – platia v plnom rozsahu).
Tento doplnok ich len upresňuje.

## Cieľ
Pridať NOVÉ otázky do banky (nenahrádzaš nič). Banka už obsahuje 1 657 otázok. Nové nesmú duplikovať existujúce:
prečítaj zoznam existujúcich otázok svojej oblasti `content\gen\exist-<cat>.txt` (a pri čítaní s porozumením aj
`content\gen\exist-passages.txt`). Nepíš otázku s rovnakým faktom, rovnakým číslom/príkladom ani rovnakou vetou ako existujúca.
Volaj iné fakty, iné príklady, iné slová, iné témy v rámci podoblasti. Pokrývaj aj podoblasti, ktoré sú v zozname slabo zastúpené.

## Náročnosť (zámerne vyššia než doteraz)
Zadávateľ chce viac náročných otázok. Cieľový pomer `diff` v dávke: **15 % ľahké (1), 45 % stredné (2), 40 % náročné (3)**.
- 1 = zvládne väčšina žiakov 9. ročníka; 2 = typická otázka prijímačiek na bilingválne gymnázium;
- 3 = rozlíši najlepších ~20 % žiakov: viackrokové uvažovanie, jemnejšie rozlíšenie pojmov/pravidiel, výnimky, menej známe, ale v 1.–9. ročníku
  prebrané učivo, náročnejší text a inferencia, dvojkroková úloha v matematike.
- Náročné neznamená nejednoznačné ani mimo osnov ZŠ. Stále musí existovať presne jedna správna odpoveď, overiteľná v učebnici/slovníku/výpočtom.
- Dištraktory pri náročných otázkach musia byť vierohodné (typické chyby), nie zjavne zlé.

## Technické
- Súbor: `C:\Users\admin\prijimacky\content\raw\<batch>.json` (názov batchu ti zadá zadávateľ). `"batch"` v súbore = názov batchu.
- `id` = `<batch>-001`, `<batch>-002`, … (3 číslice). Texty `passages` majú lokálne kľúče `p1`, `p2`, …
- Texty na čítanie sú tvoje PÔVODNÉ (nekopíruj z webu); 2–4 otázky na text; odpoveď odvoditeľná z textu. Fakty v texte musia byť pravdivé.
- Správne odpovede rovnomerne na pozíciách 0–3. Dĺžka správnej odpovede nesmie byť najdlhšia systematicky (správna je najdlhšia max. v ~25 % otázok).
  Dištraktory podobne dlhé a rovnakého štýlu ako správna odpoveď.
- Na konci spusti `node C:\Users\admin\prijimacky\scripts\validate.mjs <súbor>` a oprav chyby.
- Scratch súbory len v `C:\Users\admin\prijimacky\content\gen\tmp\<batch>\` (iní agenti pracujú paralelne – inde nezapisuj, cudzie súbory nemeň).
- Pri každej otázke, pri ktorej si faktom nie si na 100 %, ju radšej vyhoď. Fakty over cez WebSearch/WebFetch, ak je to možné
  (načítaj ich cez ToolSearch, ak sú odložené). Výpočty (matematika, fyzika, chémia) SKUTOČNE prepočítaj programom (`node -e`).
- Obsah musí byť vhodný pre SR (slovenské reálie, nie UK/USA reálie; angličtina testuje jazyk, nie britskú/americkú kultúru).

## Záverečná správa
Iba: počet otázok, počet textov, rozloženie `diff` a pozícií správnych odpovedí, a zoznam otázok, pri ktorých máš pochybnosť.

## Poučenia z overovania predošlej dávky (vyvaruj sa)
- Dištraktor, ktorý je v hovorovej alebo menej bežnej reči tiež správny (napr. „I'd rather you wouldn't“), je chyba.
- Možnosti musia mať rovnaký tvar (nemiešaj skratku „SR“ a plný názov, ani dokonavý a nedokonavý vid).
- Zadanie nesmie obsahovať slovo, ktoré prezrádza odpoveď (napr. „živnostenského oprávnenia“ → „živnostník“).
- Tvrdenia v textoch a v poli why musia byť presné aj v detailoch (žiadne „vyskytuje sa iba“, ak to nie je pravda).
- Príslovia a frazémy cituj v slovníkovom tvare (over na slovnik.juls.savba.sk).
- Náročných (diff 3) otázok minule vyšlo menej než cieľ; drž aspoň 40 % skutočne náročných.
