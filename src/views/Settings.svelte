<script lang="ts">
  import { app, isAdmin, logout } from '../lib/state.svelte';
  import { configured, pendingCount } from '../lib/api';
  import { confirmTwice } from '../lib/confirm.svelte';
  import { install, isStandalone, showInstall } from '../lib/install.svelte';
  import InstallCard from '../lib/InstallCard.svelte';
  import { getTheme, setTheme, themeLabel, type Theme } from '../lib/theme';
  import Version from '../lib/Version.svelte';
  let theme = $state(getTheme());
  const themes: Theme[] = ['dark', 'soft', 'light', 'auto'];
  function pick(t: Theme) { theme = t; setTheme(t); }

  async function confirmLogout() {
    const waiting = await pendingCount().catch(() => 0);
    const text = 'Na ďalšie prihlásenie budeš potrebovať meno, heslo a internet.'
      + (app.online ? '' : ' Teraz si OFFLINE, takže sa nebudeš môcť hneď prihlásiť.')
      + (waiting ? ` Neodoslané výsledky (${waiting}) sa pošlú až po tvojom ďalšom prihlásení na tomto zariadení.` : '');
    if (await confirmTwice({ title: 'Odhlásiť sa?', text, again: 'Naozaj sa chceš odhlásiť?', yes: 'Áno, odhlásiť', danger: true })) await logout();
  }
</script>

<div class="wrap">
  <h1>Nastavenia</h1>
  <div class="card">
    <h3 style="margin-top:0">Vzhľad</h3>
    <div class="row">{#each themes as t}<button class="btn sm" class:alt={theme !== t} onclick={() => pick(t)}>{themeLabel(t)}</button>{/each}</div>
  </div>
  {#if configured}
    <div class="card">
      <h3 style="margin-top:0">Účet</h3>
      <p><b>{app.profile?.display_name || app.profile?.username}</b> <span class="muted">({app.profile?.username}{isAdmin() ? ', administrátor' : ''})</span></p>
      <button class="btn alt sm" onclick={confirmLogout}>Odhlásiť sa</button>
    </div>
  {/if}
  {#if configured}
    <div class="card">
      <h3 style="margin-top:0">Údaje</h3>
      <a class="btn alt sm" href="#/backup">Záloha a obnovenie</a>
    </div>
  {/if}
  {#if !isStandalone()}
    <InstallCard />
    {#if !install.open}<div class="card"><button class="linkbtn" onclick={showInstall}>📲 Návod na inštaláciu na plochu</button></div>{/if}
  {/if}
  <div class="card muted small">{#if !configured}Lokálny režim (bez prihlásenia)<br />{/if}<Version /></div>
</div>
