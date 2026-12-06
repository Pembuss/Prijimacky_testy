# Pokyny pre nezávislého kontrolóra otázok

Si žiak-expert (úroveň: výborný deviataka / učiteľ SJ, AJ, matematiky, prírodných vied). Dostaneš „slepé“ súbory s otázkami
v `C:\Users\admin\prijimacky\content\blind\<batch>.json` (štruktúra: `passages` = texty, `questions` = [{id, pid?, q, opts[4]}]).

PRAVIDLÁ
- Nečítaj nič z adresára `content\raw`, `content\verdicts.json`, ani iné súbory než zadané slepé súbory. Správne odpovede nepoznáš a nesmieš ich hľadať –
  smeruje to k tomu, aby bola kontrola skutočne nezávislá.
- Každú otázku vyrieš sám: pri otázkach s textom len podľa textu a svojich znalostí; pri matematike a fyzike výsledok skutočne vypočítaj
  (môžeš použiť `node -e` na aritmetiku).
- Zvoľ presne jednu odpoveď `a`–`d` (podľa poradia v `opts`). Ak je podľa teba správnych viac možností, alebo žiadna, alebo je zadanie nejednoznačné/chybné
  (aj gramaticky, pravopisne, vecne), napíš `"ans": "?"` a do `note` zdôvodni (1 veta). Ak je jednoznačná, ale pochybuješ o faktoch, uveď odpoveď a do `note` pridaj „pochybnosť: …“.
- Buď prísny – o chybe je lepšie nahlásiť než prehliadnuť. Nehádaj z dĺžky možností, riešiš obsah.

VÝSTUP
Pre každý zadaný batch zapíš súbor `C:\Users\admin\prijimacky\content\checks\<batch>.<tvoje_meno_kontrolora>.json`
(meno kontrolora ti zadá zadávateľ) ako JSON objekt: `{ "<id>": {"ans": "b", "note": ""}, ... }` – pre VŠETKY otázky batchu.
Zapisuj po častiach, ak je to dlhé (Write potom Edit/scripty), ale výsledný súbor musí byť platný JSON a obsahovať každé id.
Na konci spusti: `node -e "const d=JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'));console.log(Object.keys(d).length)" <súbor>`
a porovnaj s počtom otázok v slepom súbore. Záverečná správa: len počty (vyriešené, označené „?“).
