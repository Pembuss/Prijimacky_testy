<script lang="ts">
  import Bubble from './Bubble.svelte';
  import { fmtMin, kindLabel, pctOf, week } from './dash';
  import type { Attempt } from './types';
  let { attempts, names }: { attempts: Attempt[]; names?: Map<string, string> } = $props();
  let open = $state<number | null>(null);
  const clock = (iso: string) => new Date(iso).toLocaleTimeString('sk-SK', { hour: '2-digit', minute: '2-digit' });
  // krátky zápis nad stĺpcom, aby sa susedné časy nezliali
  const short = (sec: number) => { const m = Math.max(1, Math.round(sec / 60)); return m < 60 ? `${m}m` : `${(m / 60).toFixed(1).replace('.', ',')}h`; };
  const days = $derived(week(attempts));
  const max = $derived(Math.max(30 * 60, ...days.map((d) => d.sec)));
</script>

<div class="bars">
  {#each days as d, i}
    <button class="day" class:today={d.today} aria-label="{d.name}: {d.sec ? fmtMin(d.sec) : 'bez testovania'}" onclick={() => (open = i)}>
      <span class="tip">{d.sec ? short(d.sec) : ''}</span>
      <span class="slot"><i style="height:{d.sec ? Math.max(8, (d.sec / max) * 100) : 0}%"></i></span>
      <span class="n">{d.name}</span>
    </button>
  {/each}
  {#if open !== null}
    {@const d = days[open]}
    <Bubble onclose={() => (open = null)} style="left: clamp(0px, calc({((open + 0.5) / 7) * 100}% - 110px), calc(100% - 220px)); width: 220px; bottom: calc(100% - 6px)">
      <b>{d.name} {new Date(d.key + 'T12:00').toLocaleDateString('sk-SK', { day: 'numeric', month: 'numeric' })}</b> · {d.sec ? fmtMin(d.sec) : 'bez testovania'}
      {#each d.tests.slice(0, 6) as a (a.id)}
        <div>{clock(a.started_at)} {names?.get(a.user_id ?? '') ?? ''} <a href={'#/attempt/' + a.id}>{kindLabel(a)}</a> · {pctOf(a)} %</div>
      {/each}
      {#if d.tests.length > 6}<div>a ďalšie: {d.tests.length - 6}</div>{/if}
    </Bubble>
  {/if}
</div>

<style>
  .bars { position: relative; display: flex; justify-content: space-between; gap: 4px; }
  .day { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; font-size: .72rem; color: var(--muted); background: none; border: 0; box-shadow: none; padding: 0; cursor: pointer; }
  .tip { height: 1.3em; white-space: nowrap; }
  .slot { height: 90px; width: 9px; border-radius: 9px; background: var(--track); display: flex; align-items: flex-end; }
  i { display: block; width: 100%; border-radius: 9px; background: linear-gradient(var(--bar2, #3fd0ff), var(--bar1, #3b5bff)); box-shadow: 0 0 10px rgba(59, 110, 255, .7); }
  .today { color: var(--text); font-weight: 700; }
</style>
