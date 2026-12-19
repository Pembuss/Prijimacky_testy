<script lang="ts">
  import { pctOf } from './dash';
  import { fmtTime } from './test';
  import { CAT_NAMES, KIND_NAMES } from './types';
  import type { Attempt } from './types';
  let { items }: { items: { a: Attempt; who?: string }[] } = $props();
  const kind = (a: Attempt) => (a.kind && a.kind !== 'test' ? KIND_NAMES[a.kind] + (a.area ? ` · ${CAT_NAMES[a.area]}` : '') : `Test ${a.mode} min`);
  const color = (p: number) => (p >= 70 ? 'var(--ok)' : p >= 40 ? 'var(--warn)' : 'var(--bad)');
</script>

{#each items as { a, who } (a.id)}
  {@const d = new Date(a.started_at)}
  <button class="event" onclick={() => (location.hash = `#/attempt/${a.id}`)}>
    <span class="d"><b>{d.getDate()}</b><span>{d.toLocaleDateString('sk-SK', { month: 'short' })}</span></span>
    <span class="t"><b>{who ? who + ' · ' : ''}{kind(a)}</b><br /><span class="muted small">{d.toLocaleTimeString('sk-SK', { hour: '2-digit', minute: '2-digit' })} · {fmtTime(a.duration_sec)} · {a.score}/{a.max_score}</span></span>
    <b class="small">{pctOf(a)}%</b><span class="dot" style="background:{color(pctOf(a))}"></span>
  </button>
{/each}
