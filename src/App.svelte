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

  function confirmLogout() {
    if (window.confirm('Naozaj sa chceš odhlásiť? Na ďalšie prihlásenie budeš potrebovať meno a heslo.')) void logout();
  }

  const parts = $derived(hash.replace(/^#\/?/, '').split('/'));
  const view = $derived(parts[0] || 'home');
  const testing = $derived(!!app.active && view !== 'attempt');
</script>

<UpdateBanner />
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
