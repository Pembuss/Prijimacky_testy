<script lang="ts">
  import { detectPlatform, hideInstall, install, isStandalone } from './install.svelte';
  let tab = $state<'ios' | 'android'>(detectPlatform());
  const standalone = isStandalone();

  async function doInstall() {
    const d = install.deferred;
    if (!d) return;
    await d.prompt();
    await d.userChoice;
    install.deferred = null;
  }
</script>

{#if install.open && !standalone}
  <div class="card no-print" style="border-color:var(--gold)">
    <div class="row sp" style="margin-bottom:6px">
      <b>📲 Pridaj si appku na plochu</b>
      <button class="btn alt sm" onclick={hideInstall}>Skryť</button>
    </div>
    <p class="muted small" style="margin:0 0 8px">Otvorí sa ako obyčajná aplikácia na celú obrazovku a funguje aj offline.</p>
    <div class="tabs" style="margin-bottom:8px">
      <button class:on={tab === 'ios'} onclick={() => (tab = 'ios')}>iPhone / iPad</button>
      <button class:on={tab === 'android'} onclick={() => (tab = 'android')}>Android</button>
    </div>

    {#if tab === 'ios'}
      <ol class="steps">
        <li>Otvor túto stránku v prehliadači <b>Safari</b> (v iných prehliadačoch to nemusí byť dostupné).</li>
        <li>Klikni na tlačidlo <b>Zdieľať</b> (štvorec so šípkou nahor) v dolnej lište.</li>
        <li>Posuň zoznam a zvoľ <b>Pridať na plochu</b>.</li>
        <li>Ak je tam prepínač <b>Otvoriť ako webovú aplikáciu</b>, nechaj ho zapnutý, a potvrď <b>Pridať</b>.</li>
        <li>Ikona <b>Prijímačky</b> sa objaví na ploche. Odteraz ju otváraj odtiaľ.</li>
      </ol>
    {:else}
      {#if install.deferred}
        <button class="btn" style="width:100%;margin-bottom:8px" onclick={doInstall}>📲 Nainštalovať appku</button>
        <p class="muted small" style="margin:0 0 6px">Ak sa nič nezobrazí, použi ručný postup:</p>
      {/if}
      <ol class="steps">
        <li>Otvor túto stránku v prehliadači <b>Chrome</b>.</li>
        <li>Klikni na menu <b>⋮</b> (tri bodky) vpravo hore.</li>
        <li>Zvoľ <b>Inštalovať aplikáciu</b> alebo <b>Pridať na plochu</b> a potvrď <b>Inštalovať</b>.</li>
        <li>Ikona <b>Prijímačky</b> sa objaví na ploche alebo v zozname aplikácií.</li>
      </ol>
      <p class="muted small" style="margin:6px 0 0">V <b>Samsung Internet</b>: menu ☰ → <b>Pridať stránku do</b> → <b>Plocha</b>.</p>
    {/if}
    <p class="muted small" style="margin:8px 0 0">Návod nájdeš kedykoľvek aj dole na stránke.</p>
  </div>
{/if}
