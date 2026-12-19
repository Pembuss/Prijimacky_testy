<script lang="ts">
  import Bubble from './Bubble.svelte';
  // info: riadky do bubliny po ťuknutí
  let { value = 0, label = '', text = '', size = 128, warm = false, info }: { value?: number; label?: string; text?: string; size?: number; warm?: boolean; info?: string[] } = $props();
  let open = $state(false);
  const id = $props.id();
  const C = 2 * Math.PI * 52;
  const v = $derived(Math.max(0, Math.min(100, value)));
</script>

{#snippet ring()}<div class="ring" style="width:{size}px;height:{size}px">
  <svg viewBox="0 0 120 120" aria-hidden="true">
    <defs><linearGradient {id} x1="0" y1="1" x2="1" y2="0">
      <stop offset="0" style="stop-color:{warm ? 'var(--ring-warm1, #ff8a3d)' : 'var(--ring1, #a855f7)'}" /><stop offset=".5" style="stop-color:{warm ? 'var(--ring-warm2, #ffb36b)' : 'var(--ring2, #4361ff)'}" /><stop offset="1" style="stop-color:{warm ? 'var(--ring-warm3, #ffe0bd)' : 'var(--ring3, #3fd0ff)'}" />
    </linearGradient></defs>
    <circle cx="60" cy="60" r="52" class="track" />
    {#if v > 0}<circle cx="60" cy="60" r="52" class="val" class:warm stroke="url(#{id})" stroke-dasharray="{(v / 100) * C} {C}" />{/if}
  </svg>
  <div class="in"><b>{text || Math.round(v) + '%'}</b>{#if label}<span>{label}</span>{/if}</div>
</div>{/snippet}

{#if info?.length}
  <div class="wrapr">
    <button class="hit" aria-label="Podrobnosti" onclick={() => (open = true)}>{@render ring()}</button>
    {#if open}
      <Bubble onclose={() => (open = false)} style="left: 50%; transform: translateX(-50%); top: calc(100% + 4px); max-width: 240px">
        {#each info as line}<div>{line}</div>{/each}
      </Bubble>
    {/if}
  </div>
{:else}{@render ring()}{/if}

<style>
  .wrapr { position: relative; flex: none; }
  .hit { display: block; background: none; border: 0; box-shadow: none; padding: 0; color: inherit; cursor: pointer; }
  .ring { position: relative; flex: none; }
  svg { width: 100%; height: 100%; transform: rotate(-90deg); overflow: visible; }
  circle { fill: none; stroke-width: 9; stroke-linecap: round; }
  .track { stroke: var(--track); }
  .val { filter: drop-shadow(0 0 5px rgba(72, 140, 255, .7)); }
  .val.warm { filter: drop-shadow(0 0 5px rgba(255, 150, 70, .7)); }
  .in { position: absolute; inset: 0; display: grid; place-content: center; text-align: center; }
  b { font-size: 1.6rem; line-height: 1.1; }
  span { font-size: .72rem; color: var(--muted); }
</style>
