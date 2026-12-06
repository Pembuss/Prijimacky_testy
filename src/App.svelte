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

  let hash = $state(location.hash);
  onMount(() => {
    void init();
    const f = () => (hash = location.hash);
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  });

  const parts = $derived(hash.replace(/^#\/?/, '').split('/'));
  const view = $derived(parts[0] || 'home');
  const testing = $derived(!!app.active && view !== 'attempt');
</script>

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
      <a class="brand" href="#/">🎓 Prijímačky</a>
      <a href="#/">Testy</a>
      <a href="#/history">História</a>
      {#if isAdmin()}<a href="#/admin">Admin</a>{/if}
      {#if configured}<button class="lnk" onclick={logout} title={app.profile?.username}>Odhlásiť</button>{/if}
    </div>
  </div>
  {#if view === 'history'}
    <History />
  {:else if view === 'attempt'}
    <Review id={parts[1]} />
  {:else if view === 'result' && app.lastAttempt}
    <Review attempt={app.lastAttempt} fresh />
  {:else if view === 'admin' && isAdmin()}
    <Admin />
  {:else}
    <Home />
  {/if}
  <div class="footer">Banka: {app.bank?.questions.length} otázok{#if !configured} · lokálny režim (bez prihlásenia){/if}</div>
{/if}
