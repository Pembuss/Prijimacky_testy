<script lang="ts">
  import { CAT_NAMES, CAT_ORDER } from './types';
  import type { Cat } from './types';
  let { acc }: { acc: Partial<Record<Cat, { ok: number; n: number }>> } = $props();
</script>

{#each CAT_ORDER as c}
  {#if acc[c]?.n}
    {@const r = acc[c]!.ok / acc[c]!.n}
    <div style="margin:10px 0"><div class="row sp small" style="flex-wrap:nowrap"><span>{CAT_NAMES[c]}</span><b style="white-space:nowrap">{Math.round(r * 100)} %</b></div>
      <div class="bar"><i style="width:{r * 100}%;background:{r >= 0.7 ? 'var(--ok)' : r >= 0.4 ? 'var(--warn)' : 'var(--bad)'}"></i></div></div>
  {/if}
{/each}
