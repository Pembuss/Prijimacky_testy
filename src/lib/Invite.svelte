<script lang="ts">
  import { APP_URL } from '../config';

  let { username, name, password, onclose }: { username: string; name: string; password: string; onclose: () => void } = $props();
  // svelte-ignore state_referenced_locally
  let text = $state(`Ahoj ${name}! Pozývam ťa do aplikácie Prijímačky.

1. Otvor v telefóne: ${APP_URL}
2. Pridaj si ju na plochu:
   Android (Chrome): ⋮ → Pridať na plochu / Inštalovať aplikáciu
   iPhone (Safari): Zdieľať → Pridať na plochu
3. Prihlás sa:
   meno: ${username}
   heslo: ${password}`);
  let note = $state('');
  const canShare = typeof navigator.share === 'function';
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const sms = $derived(`sms:${ios ? '&' : '?'}body=${encodeURIComponent(text)}`);

  async function share() {
    try { await navigator.share({ text }); } catch { /* zrušené používateľom */ }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(text); note = 'Skopírované.'; }
    catch { note = 'Kopírovanie zlyhalo – označ text a skopíruj ho ručne.'; }
  }
</script>

<div class="overlay">
  <div class="modal" role="dialog" aria-modal="true" aria-label="Pozvánka pre žiaka">
    <h3 style="margin:0 0 6px">Pozvánka pre {name}</h3>
    <p class="small muted" style="margin:0 0 8px">Heslo sa po zatvorení okna už nezobrazí. Text môžeš pred odoslaním upraviť.</p>
    <textarea rows="11" bind:value={text}></textarea>
    <div class="row" style="margin-top:10px">
      {#if canShare}<button class="btn" onclick={share}>Zdieľať</button>{/if}
      <a class="btn alt" href={sms}>SMS</a>
      <button class="btn alt" onclick={copy}>Kopírovať</button>
      <button class="btn alt" onclick={onclose} style="margin-left:auto">Zavrieť</button>
    </div>
    {#if note}<div class="small muted" style="margin-top:6px">{note}</div>{/if}
  </div>
</div>

<style>
  textarea { width: 100%; font: inherit; font-size: .9rem; padding: 10px; border: 1px solid var(--line); border-radius: 10px; background: var(--card); color: inherit; resize: vertical; }
  a.btn { text-decoration: none; }
</style>
