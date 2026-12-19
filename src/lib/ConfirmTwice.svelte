<script lang="ts">
  import { answer, dialog } from './confirm.svelte';
  // druhý krok sa chvíľu nedá potvrdiť, aby ho dvojité ťuknutie neprešlo
  let ready = $state(true);
  $effect(() => {
    if (dialog.step !== 2) { ready = true; return; }
    ready = false;
    const t = setTimeout(() => (ready = true), 700);
    return () => clearTimeout(t);
  });
</script>

<!-- prechod na inú obrazovku (aj tlačidlom Späť) otázku zruší -->
<svelte:window onhashchange={() => dialog.ask && answer(false)} />

{#if dialog.ask}
  {@const a = dialog.ask}
  <div class="overlay" role="presentation" style="z-index:60" onclick={(e) => { if (e.target === e.currentTarget) answer(false); }}>
    <div class="modal" role="alertdialog" aria-modal="true">
      <div class="muted small">Potvrdenie {dialog.step} z 2</div>
      <h3 style="margin:4px 0 10px">{a.title}</h3>
      {#if dialog.step === 1}
        <p class="small">{a.text}</p>
        <div class="row sp"><button class="btn alt" onclick={() => answer(false)}>Zrušiť</button><button class="btn" class:danger={a.danger} onclick={() => answer(true)}>Pokračovať</button></div>
      {:else}
        <p class="small"><b>{a.again}</b></p>
        <!-- tlačidlá sú prehodené oproti prvému kroku -->
        <div class="row sp"><button class="btn" class:danger={a.danger} disabled={!ready} onclick={() => answer(true)}>{a.yes}</button><button class="btn alt" onclick={() => answer(false)}>Zrušiť</button></div>
      {/if}
    </div>
  </div>
{/if}
