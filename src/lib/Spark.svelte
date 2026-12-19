<script lang="ts">
  import Bubble from './Bubble.svelte';
  import { dur, kindLabel, pctOf, when } from './dash';
  import type { Attempt } from './types';
  /** items: testy od najstaršieho po najnovší; names: meno podľa user_id (súhrn viacerých detí) */
  let { items, names, height = 110, caption = 'Úspešnosť posledných testov (od najstaršieho po najnovší)' }: { items: Attempt[]; names?: Map<string, string>; height?: number; caption?: string } = $props();
  const id = $props.id();
  const W = 300;
  const values = $derived(items.map(pctOf));
  const pts = $derived(values.map((v, i) => [values.length === 1 ? W / 2 : 8 + (i * (W - 16)) / (values.length - 1), 24 + (1 - v / 100) * (height - 32)]));
  const line = $derived(pts.reduce((d, [x, y], i) => {
    if (!i) return `M${x} ${y}`;
    const [px, py] = pts[i - 1], mx = (px + x) / 2;
    return `${d} C${mx} ${py} ${mx} ${y} ${x} ${y}`;
  }, ''));
  let open = $state<number | null>(null);
  // na úzkom grafe popíš len každý n-tý bod (najnovší vždy)
  let width = $state(300);
  const every = $derived(Math.max(1, Math.ceil((32 * values.length) / (width || 300))));
  const sel = $derived(open === null ? undefined : items[open]);
  const at = $derived(open === null ? undefined : pts[open]);
</script>

{#if values.length > 1}
  <div class="small muted">{caption}. Ťukni na bod pre podrobnosti.</div>
  <div class="plot" bind:clientWidth={width}>
    <svg viewBox="0 0 {W} {height}" preserveAspectRatio="none" style:height="{height}px" aria-hidden="true">
      <defs><linearGradient {id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b82f6" stop-opacity=".45" /><stop offset="1" stop-color="#3b82f6" stop-opacity="0" /></linearGradient></defs>
      <path d="{line} L{W - 8} {height} L8 {height} Z" fill="url(#{id})" />
      <path d={line} class="line" />
      {#each pts as [x, y], i}<path d="M{x} {y}h.01" class="dot" class:on={open === i} />{/each}
    </svg>
    {#each pts as [x, y], i}
      {#if (values.length - 1 - i) % every === 0}<span class="val" aria-hidden="true" style:left="{(x / W) * 100}%" style:top="{y - 21}px">{values[i]}%</span>{/if}
      <button class="hit" style:left="{(x / W) * 100}%" style:width="{94 / values.length}%" aria-label="Test {when(items[i].started_at)}: {values[i]} %" onclick={() => (open = i)}></button>
    {/each}
    {#if sel && at}
      <Bubble onclose={() => (open = null)} style="left: clamp(0px, calc({(at[0] / W) * 100}% - 100px), calc(100% - 200px)); width: 200px; bottom: {height - at[1] + 26}px">
        {#if names?.get(sel.user_id ?? '')}<b>{names.get(sel.user_id ?? '')}</b><br />{/if}
        {when(sel.started_at)}<br />
        {kindLabel(sel)}<br />
        <b>{sel.score}/{sel.max_score} ({pctOf(sel)} %)</b> · čas {dur(sel.duration_sec)}<br />
        <a href={'#/attempt/' + sel.id}>Odpovede a vysvetlenia →</a>
      </Bubble>
    {/if}
  </div>
{/if}

<style>
  .plot { position: relative; margin-top: 4px; }
  .val { position: absolute; transform: translateX(-50%); font-size: .7rem; font-weight: 700; line-height: 1.3; white-space: nowrap; }
  svg { width: 100%; display: block; }
  .line { fill: none; stroke: #4d8dff; stroke-width: 2; vector-effect: non-scaling-stroke; filter: drop-shadow(0 0 4px #3b82f6); }
  .dot { fill: none; stroke: #7fd4ff; stroke-width: 6; stroke-linecap: round; vector-effect: non-scaling-stroke; }
  .dot.on { stroke-width: 11; }
  .hit { position: absolute; top: 0; bottom: 0; transform: translateX(-50%); background: none; border: 0; box-shadow: none; padding: 0; cursor: pointer; }
</style>
