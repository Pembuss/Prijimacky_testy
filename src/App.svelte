<script lang="ts">
  import { onMount } from 'svelte';
  import { app, init, isAdmin, logout, needsLogin } from './lib/state.svelte';
  import { configured } from './lib/api';
  import Login from './views/Login.svelte';
  import Home from './views/Home.svelte';
  import Test from './views/Test.svelte';
  import Review from './views/Review.svelte';
  import History from './views/History.svelte';
  import Admin from './views/Admin.svelte';
  import Version from './lib/Version.svelte';
  import UpdateBanner from './lib/UpdateBanner.svelte';
  import ConfirmTwice from './lib/ConfirmTwice.svelte';
  import { confirmTwice } from './lib/confirm.svelte';
  import { pendingCount } from './lib/api';
  import { install, isStandalone, showInstall } from './lib/install.svelte';
  import Plan from './views/Plan.svelte';
  import { applyTheme, getTheme, nextTheme, setTheme, themeLabel } from './lib/theme';

  let hash = $state(location.hash);
  let theme = $state(getTheme());
  applyTheme();
  function cycleTheme() { theme = nextTheme(theme); setTheme(theme); }
  onMount(() => {
    void init();
    const f = () => (hash = location.hash);
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  });

  async function confirmLogout() {
    const waiting = await pendingCount().catch(() => 0);
    const text = 'Na ďalšie prihlásenie budeš potrebovať meno, heslo a internet.'
      + (app.online ? '' : ' Teraz si OFFLINE, takže sa nebudeš môcť hneď prihlásiť.')
      + (waiting ? ` Neodoslané výsledky (${waiting}) sa pošlú až po tvojom ďalšom prihlásení na tomto zariadení.` : '');
    if (await confirmTwice({ title: 'Odhlásiť sa?', text, again: 'Naozaj sa chceš odhlásiť?', yes: 'Áno, odhlásiť', danger: true })) await logout();
  }

  const parts = $derived(hash.replace(/^#\/?/, '').split('/'));
  const view = $derived(parts[0] || 'home');
  const testing = $derived(!!app.active && view !== 'attempt');
</script>

<UpdateBanner />
<ConfirmTwice />
{#if !app.ready}
  <div class="wrap"><p class="muted">Načítavam…</p></div>
{:else if app.error}
  <div class="wrap"><div class="card err">{app.error}</div></div>
{:else if needsLogin()}
  <Login />
{:else if testing}
  <Test />
{:else}
  <div class="topbar">
    <div class="in">
      <a class="brand" href="#/">🎓 Prijímačky <small style="opacity:.7;font-weight:400">v{__APP_VERSION__}</small></a>
      <a href="#/">Testy</a>
      <a href="#/history">História</a>
      <a href="#/plan">Plán</a>
      {#if isAdmin()}<a href="#/admin">Admin</a>{/if}
      <button class="lnk" onclick={cycleTheme} title="Vzhľad">{themeLabel(theme)}</button>
      {#if configured}<button class="lnk" onclick={confirmLogout} title={app.profile?.username}>Odhlásiť</button>{/if}
    </div>
  </div>
  {#if !app.online}<div class="wrap" style="padding-bottom:0"><div class="card small" style="border-color:var(--warn)">📴 Si offline. Testy fungujú ďalej, výsledky sa odošlú po pripojení.</div></div>{/if}
  {#if view === 'history'}
    <History />
  {:else if view === 'plan'}
    <Plan />
  {:else if view === 'attempt'}
    <Review id={parts[1]} />
  {:else if view === 'result' && app.lastAttempt}
    <Review attempt={app.lastAttempt} fresh />
  {:else if view === 'admin' && isAdmin()}
    <Admin />
  {:else}
    <Home />
  {/if}
  <div class="footer">{#if !install.open && !isStandalone()}<button class="linkbtn" onclick={showInstall}>📲 Návod na inštaláciu na plochu</button><br />{/if}{#if !configured}Lokálny režim (bez prihlásenia)<br />{/if}<Version /></div>
{/if}
