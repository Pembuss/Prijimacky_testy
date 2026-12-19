<script lang="ts">
  import { app, isAdmin } from '../lib/state.svelte';
  import { BANK, BUILDING, CHANGES, FAQ, GUIDE, HELP_VERSION, PRIVACY, SCORING } from '../lib/help';
  import { questionCount } from '../lib/test';
  import { CAT_NAMES, CAT_ORDER, CAT_WEIGHTS, FULL_Q, MODES } from '../lib/types';
  const mine = (x: { who?: 'admin' | 'user' }) => !x.who || x.who === (isAdmin() ? 'admin' : 'user');
</script>

<div class="wrap">
  <h1>Pomocník</h1>
  <h2>Časté otázky</h2>
  {#each FAQ.filter(mine) as f}
    <details class="card"><summary>{f.q}</summary><p>{f.a}</p></details>
  {/each}
  <h2>Návod</h2>
  {#each GUIDE.filter(mine) as s}
    <div class="card"><h3 style="margin-top:0">{s.title}</h3><ul class="steps">{#each s.steps as t}<li>{t}</li>{/each}</ul></div>
  {/each}
  <h2>O testoch a otázkach</h2>
  <details class="card"><summary>Banka otázok</summary>
    <ul class="steps">{#each BANK as t}<li>{t}</li>{/each}</ul>
    <table>
      <thead><tr><th>Oblasť</th><th>V banke</th><th>Zo {FULL_Q}</th></tr></thead>
      <tbody>{#each CAT_ORDER as c}<tr><td>{CAT_NAMES[c]}</td><td>{app.bank?.questions.filter((q) => q.cat === c).length}</td><td>{CAT_WEIGHTS[c]}</td></tr>{/each}</tbody>
    </table>
    <p class="muted small">Spolu {app.bank?.questions.length} otázok, verzia banky {app.bank?.meta?.version}.</p>
  </details>
  <details class="card"><summary>Ako sa zostavuje test</summary>
    <ul class="steps">{#each BUILDING as t}<li>{t}</li>{/each}</ul>
    <p class="small">{#each MODES as m}<span class="pill" style="margin:2px">{m} min · {questionCount(m)} otázok</span>{/each}</p>
  </details>
  <details class="card"><summary>Hodnotenie a štatistiky</summary><ul class="steps">{#each SCORING as t}<li>{t}</li>{/each}</ul></details>

  <h2>Údaje a súkromie</h2>
  {#each PRIVACY as p}
    <details class="card"><summary>{p.title}</summary><ul class="steps">{#each p.items as t}<li>{t}</li>{/each}</ul></details>
  {/each}

  <h2>Čo je nové vo verzii {HELP_VERSION}</h2>
  <div class="card"><ul class="steps">{#each CHANGES as c}<li>{c}</li>{/each}</ul></div>
</div>

<style>
  summary { cursor: pointer; font-weight: 600; }
  details p { margin: 8px 0 0; line-height: 1.5; }
  details ul, details table { margin-top: 10px; }
</style>
