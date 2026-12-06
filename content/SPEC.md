# Špecifikácia generovania otázok – prijímačky na bilingválne gymnázium

Cieľ: banka otázok na prípravu 14–15-ročných žiakov (9. ročník ZŠ, SR) na vedomostný prijímací test
na súkromné bilingválne gymnázium. Predloha: `content/predloha.pdf` (Súkromné gymnázium, Oravská, Žilina:
70 otázok / 60 min / 1 bod, 4 možnosti a)–d), práve jedna správna).

## Zloženie predlohy (a teda aj banky)
| Kód | Oblasť | Podiel v teste | Jazyk |
|---|---|---|---|
| sj | Slovenský jazyk a literatúra | 20/70 | slovensky |
| bio | Biológia človeka a prírodopis | 5/70 | slovensky (občas anglicky) |
| real | Slovenské reálie (geografia, história, tradície, osobnosti) | 5/70 | mix sk/en |
| en | Anglická gramatika, slovná zásoba, reading | 20/70 | anglicky |
| sci | Geografia, chémia, fyzika | 10/70 | mix: slovensky aj anglicky |
| mat | Matematika (slovné úlohy, geometria, trojčlenka…) | 5/70 | prevažne anglicky, niekedy slovensky |
| civ | Občianska náuka SR, všeobecné znalosti | 5/70 | mix |

## Formát výstupu – jeden JSON súbor na dávku
Zapíš do `content/raw/<batch>.json` (UTF-8, platný JSON, žiadne komentáre):

```json
{
  "batch": "sj-lex",
  "passages": {
    "p1": "Krátky text (2–6 viet) ..."
  },
  "questions": [
    {
      "id": "sj-lex-001",
      "cat": "sj",
      "sub": "synonymá",
      "lang": "sk",
      "diff": 2,
      "pid": "p1",
      "q": "Znenie otázky",
      "opts": ["možnosť A", "možnosť B", "možnosť C", "možnosť D"],
      "a": 2,
      "why": "Stručné zdôvodnenie správnej odpovede (1–2 vety, v jazyku otázky alebo po slovensky)."
    }
  ]
}
```
- `pid` je voliteľné (otázky nadväzujúce na text). Na jeden text daj 2–4 otázky. Všetky texty musia byť pôvodné
  (vlastné, nie z cudzích zdrojov), prípadne všeobecne známe fakty.
- `a` je index správnej odpovede (0–3). Rozmiestni správne odpovede rovnomerne (cca 25 % na každú pozíciu).
- `diff`: 1 ľahká, 2 stredná (typická pre prijímačky), 3 ťažká. Pomer približne 25 / 50 / 25.
- `id` unikátne v rámci dávky a začína prefixom dávky.
- `lang`: `sk` alebo `en` (jazyk, v ktorom je otázka napísaná).

## Štýl a kvalita (KRITICKÉ)
1. Presne **jedna** jednoznačne správna odpoveď. Ak si nie si 100 % istý faktom, otázku NEPÍŠ.
2. Žiadne možnosti „všetky vyššie“, „žiadna z uvedených“, „a aj b“. Možnosti sú samostatné a približne rovnako dlhé;
   odpoveď nesmie byť odhaliteľná podľa dĺžky alebo štýlu.
3. Dištraktory musia byť vierohodné (typické chyby žiakov), nie absurdné.
4. Žiadne otázky závislé od aktuálneho roka alebo od dát, ktoré sa menia (počty obyvateľov, aktuálne funkcie, ceny).
5. Slovenčina musí byť gramaticky bezchybná a v súlade s aktuálnymi pravidlami pravopisu (PSP 2013 a novšie).
   Anglická angličtina (British) je hlavná, americké varianty len pri otázkach o USA.
6. Nepoužívaj nič, čo je v predlohe zle (preklepy „Harward“, „Regan“, „Cantenbury“ a pod.). Predlohu nekopíruj doslova,
   ale **môžeš** používať rovnaké typy zadaní a podobné znenia.
7. Typy otázok napodobňuj štýlu predlohy: „Označ nesprávnu dvojicu…“, „Ktoré zo slov je utvorené rovnakým spôsobom ako…“,
   „Doplň.“ (s `......` v vete), „Ktorý z uvedených frazeologizmov vyjadruje myšlienku, že…“ atď.
8. Pri otázkach „čítanie s porozumením“ musí byť odpoveď **odvoditeľná z textu** (nie len z encyklopedických znalostí),
   a otázky majú testovať: hlavnú myšlienku, detail, inferenciu, význam slova v kontexte, postoj autora, poradie dejov.
9. Matematika: číselné údaje vyber tak, aby výsledky boli „pekné“; **vždy si výsledok prepočítaj** a over
   (rovnako aj, že dištraktory nie sú zhodou náhodou tiež správne). Žiadne obrázky – všetko v texte.
10. Žiadne duplicitné alebo takmer-duplicitné otázky v rámci dávky.
11. Bez emoji, bez markdownu v otázkach (iba čistý text; pre indexy použi Unicode, napr. cm², x²).

## Čo si presne pýtaš od seba
Napíš **celú dávku** do súboru pomocou nástroja Write, potom spusti
`node C:\Users\admin\prijimacky\scripts\validate.mjs <súbor>` (ak existuje) a oprav hlásené chyby štruktúry.
V záverečnej správe uveď len: počet otázok, počet textov a prípadné pochybnosti o konkrétnych otázkach.
