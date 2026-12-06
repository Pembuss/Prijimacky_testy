<script lang="ts">
  import { onMount } from 'svelte';
  import { listMyAttempts } from '../lib/api';
  import { fmtDate, fmtTime } from '../lib/test';
  import type { Attempt } from '../lib/types';
  let attempts = $state<Attempt[] | null>(null);
  onMount(async () => (attempts = await listMyAttempts().catch(() => [])));
</script>
<div class="wrap">
  <h1>História testov</h1>
  {#if !attempts}<p class="muted">Načítavam…</p>
  {:else if !attempts.length}<div class="card">Zatiaľ si neodovzdal žiadny test.</div>
  {:else}
    <div class="card scroll">
      <table>
        <thead><tr><th>Kedy</th><th>Test</th><th>Čas</th><th>Výsledok</th></tr></thead>
        <tbody>
          {#each attempts as a}
            <tr class="click" onclick={() => (location.hash = `#/attempt/${a.id}`)}>
              <td>{fmtDate(a.started_at)}</td><td>{a.mode} min</td>
              <td>{fmtTime(a.duration_sec)}{#if a.auto_submitted} <span class="pill warn">čas vypršal</span>{/if}</td>
              <td><b>{a.score}/{a.max_score}</b> ({Math.round((a.score / a.max_score) * 100)}%)</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</div>
