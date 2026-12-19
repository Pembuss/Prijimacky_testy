<script lang="ts">
  import type { Snippet } from 'svelte';
  // bublina s podrobnosťami; zavrie ju ťuknutie mimo nej alebo Esc
  let { style = '', onclose, children }: { style?: string; onclose: () => void; children: Snippet } = $props();
  let el: HTMLDivElement;
  // posuň bublinu tak, aby nevyčnievala z obrazovky
  $effect(() => {
    const r = el.getBoundingClientRect(), w = document.documentElement.clientWidth;
    const dx = r.left < 8 ? 8 - r.left : r.right > w - 8 ? w - 8 - r.right : 0;
    if (dx) el.style.translate = `${dx}px 0`;
    el.scrollIntoView({ block: 'nearest' });
  });
  const outside = (e: Event) => { if (!el.contains(e.target as Node)) onclose(); };
</script>

<svelte:window onpointerdown={outside} onkeydown={(e) => e.key === 'Escape' && onclose()} onhashchange={onclose} />

<div class="bubble" role="status" bind:this={el} {style}>{@render children()}</div>

<style>
  .bubble { position: absolute; z-index: 30; width: max-content; max-width: min(320px, 100%); max-height: 55vh; overflow-y: auto; scroll-margin: 64px 0 90px; background: var(--bg); color: var(--text); border: 1px solid var(--accent); border-radius: 12px; padding: 10px 12px; font-size: .82rem; font-weight: 400; line-height: 1.45; text-align: left; box-shadow: 0 10px 30px rgba(0, 0, 0, .45); }
</style>
