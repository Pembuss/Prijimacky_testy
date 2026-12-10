<script lang="ts">
  import { onMount } from 'svelte';
  let newVersion = $state('');

  async function check() {
    try {
      const r = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!r.ok) return;
      const j = (await r.json()) as { version: string; build: string };
      if (j.build !== __BUILD_TIME__) newVersion = j.version;
    } catch { /* offline */ }
  }
  async function reload() {
    if (!navigator.onLine) return; // bez internetu ostávame na uloženej verzii
    try {
      for (const reg of await navigator.serviceWorker?.getRegistrations?.() ?? []) await reg.update();
    } catch { /* ignore */ }
    location.reload();
  }
  onMount(() => {
    if (!import.meta.env.PROD) return;
    void check();
    const id = setInterval(check, 5 * 60 * 1000);
    const vis = () => document.visibilityState === 'visible' && check();
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', vis); };
  });
</script>

{#if newVersion}
  <div class="banner no-print">Nová verzia {newVersion} je pripravená. <button class="btn sm" onclick={reload}>Obnoviť</button></div>
{/if}
