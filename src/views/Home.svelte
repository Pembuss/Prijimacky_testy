<script lang="ts">
  import { onMount } from 'svelte';
  import { app, startTest } from '../lib/state.svelte';
  import { listMyAttempts, pendingCount, flushPending } from '../lib/api';
  import { fmtDate, questionCount } from '../lib/test';
  import { MODES } from '../lib/types';
  import type { Attempt } from '../lib/types';

  let attempts = $state<Attempt[]>([]);
  let busy = $state(false);
  let pending = $state(pendingCount());
  onMount(async () => {
    if (pending) { await flushPending(); pending = pendingCount(); }
    attempts = await listMyAttempts().catch(() => []);
  });
  async function go(m: number) { busy = true; await startTest(m); location.hash = '#/test'; busy = false; }
  const avg = $derived(attempts.length ? Math.round(attempts.reduce((s, a) => s + (a.score / a.max_score) * 100, 0) / attempts.length) : null);
</script>

<div class="wrap">
  <h1>{app.profile ? `Ahoj, ${app.profile.display_name || app.profile.username}!` : 'Ahoj!'}</h1>
  {#if pending}<div class="card" style="border-color:var(--warn)">⚠ {pending} výsledok(ov) čaká na odoslanie (si offline). Odošle sa po pripojení.</div>{/if}
  {#if app.syncWarn}<div class="card" style="border-color:var(--warn)">⚠ Posledný výsledok sa nepodarilo odoslať. Odošle sa neskôr.</div>{/if}

  <h2>Vyber test</h2>
  <div class="modes">
    {#each MODES as m}
      <button class="mode" class:full={m === 60} disabled={busy} onclick={() => go(m)}>
        <b>{m} min</b>
        <span class="muted">{questionCount(m)} otázok</span>
        {#if m === 60}<br /><span class="pill warn">Ako pravé prijímačky</span>{/if}
      </button>
    {/each}
  </div>
  <p class="muted small">Po spustení beží časovač. Test môžeš odovzdať aj skôr. Po odovzdaní uvidíš správne odpovede a vysvetlenia.</p>

  {#if attempts.length}
    <h2>Tvoj pokrok</h2>
    <div class="card row sp">
      <div><div class="scorebig">{attempts.length}</div><span class="muted small">odovzdaných testov</span></div>
      <div><div class="scorebig">{avg}%</div><span class="muted small">priemerná úspešnosť</span></div>
    </div>
    <div class="card scroll">
      <table>
        <thead><tr><th>Kedy</th><th>Test</th><th>Výsledok</th></tr></thead>
        <tbody>
          {#each attempts.slice(0, 5) as a}
            <tr class="click" onclick={() => (location.hash = `#/attempt/${a.id}`)}>
              <td>{fmtDate(a.started_at)}</td><td>{a.mode} min</td>
              <td><b>{a.score}/{a.max_score}</b> <span class="muted">({Math.round((a.score / a.max_score) * 100)}%)</span></td>
            </tr>
          {/each}
        </tbody>
      </table>
      <p style="margin:8px 0 0"><a href="#/history">Celá história →</a></p>
    </div>
  {/if}
</div>
