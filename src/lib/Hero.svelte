<script lang="ts">
  import { greeting, plural } from './dash';
  import Spark from './Spark.svelte';
  import type { Attempt } from './types';
  let { name, line, items = [], names, daysLeft = null }: { name: string; line: string; items?: Attempt[]; names?: Map<string, string>; daysLeft?: number | null } = $props();
  const now = new Date();
</script>

<div class="card hero wide">
  <div class="row sp" style="align-items:flex-start;flex-wrap:nowrap">
    <div>
      <div class="muted">{greeting()}</div>
      <h1>{name}</h1>
    </div>
    <div class="date">
      <b>{now.toLocaleDateString('sk-SK', { day: 'numeric', month: 'long' })}</b>
      <span class="muted small">{now.toLocaleDateString('sk-SK', { weekday: 'long' })}</span>
    </div>
  </div>
  <p class="small muted">{line}</p>
  <Spark {items} {names} />
  {#if daysLeft !== null}<span class="pill warn">🎯 Do prijímačiek: {plural(daysLeft, 'deň', 'dni', 'dní')}</span>{/if}
</div>

<style>
  h1 { font-size: 1.9rem; margin: 0; overflow-wrap: anywhere; }
  p { margin: 6px 0; }
  .date { text-align: right; flex: none; }
  .date b, .date span { display: block; }
  .hero { background: linear-gradient(150deg, var(--hero1), var(--hero2)); }
</style>
