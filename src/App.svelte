<script lang="ts">
  import { onMount } from 'svelte';
  import { app, init, isAdmin, needsLogin } from './lib/state.svelte';
  import Login from './views/Login.svelte';
  import Home from './views/Home.svelte';
  import Test from './views/Test.svelte';
  import Review from './views/Review.svelte';
  import History from './views/History.svelte';
  import Admin from './views/Admin.svelte';
  import UpdateBanner from './lib/UpdateBanner.svelte';
  import ConfirmTwice from './lib/ConfirmTwice.svelte';
  import Icon from './lib/Icon.svelte';
  import Help from './views/Help.svelte';
  import Settings from './views/Settings.svelte';
  import Backup from './views/Backup.svelte';
  import Plan from './views/Plan.svelte';
  import Version from './lib/Version.svelte';
  import { applyTheme } from './lib/theme';

  let hash = $state(location.hash);
  applyTheme();

  // prejdené obrazovky tohto účtu – pre tlačidlo Späť
  let trail: string[] = [];
  let trailOwner = '';
  let canBack = $state(false);
  function track() {
    const owner = app.profile?.id ?? '';
    const h = location.hash || '#/';
    if (owner !== trailOwner) { trailOwner = owner; trail = []; }
    if (trail.at(-2) === h) trail.pop();
    else if (trail.at(-1) !== h) trail.push(h);
    // test a jeho výsledok nie sú miesta, kam sa dá vracať
    trail = trail.filter((x, i) => i === trail.length - 1 || (x !== '#/test' && x !== '#/result'));
    canBack = trail.length > 1 || (h !== '#/' && h !== '#');
  }
  function back() {
    trail.pop();
    location.hash = trail.pop() ?? '#/';
  }
  $effect(() => { void app.profile?.id; void hash; track(); });
  onMount(() => {
    void init();
    const f = () => (hash = location.hash);
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  });

  const parts = $derived(hash.replace(/^#\/?/, '').split('/'));
  const view = $derived(parts[0] || 'home');
  const testing = $derived(!!app.active && view !== 'attempt');
  const at = (v: string) => (view === v ? 'page' : undefined);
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
      <button class="ic" disabled={!canBack} onclick={back} title="Späť" aria-label="Späť"><Icon name="back" /></button>
      <a class="ic" href="#/help" aria-current={at('help')} title="Pomocník" aria-label="Pomocník"><Icon name="help" size={24} /></a>
      <a class="ic" href="#/settings" aria-current={at('settings')} title="Nastavenia" aria-label="Nastavenia"><Icon name="gear" /></a>
    </div>
  </div>
  {#if !app.online}<div class="wrap" style="padding-bottom:0"><div class="card small" style="border-color:var(--warn)">📴 Si offline. Testy fungujú ďalej, výsledky sa odošlú po pripojení.</div></div>{/if}
  {#if view === 'help'}
    <Help />
  {:else if view === 'settings'}
    <Settings />
  {:else if view === 'backup'}
    <Backup />
  {:else if view === 'history'}
    <History />
  {:else if view === 'plan'}
    <Plan />
  {:else if view === 'attempt'}
    {#key parts[1]}<Review id={parts[1]} />{/key}
  {:else if view === 'result' && app.lastAttempt}
    <Review attempt={app.lastAttempt} fresh />
  {:else if isAdmin() && view === 'admin'}
    <Admin initial="users" />
  {:else if isAdmin() && view !== 'tests'}
    <Admin initial="progress" child={view === 'child' ? (parts[1] ?? '') : ''} />
  {:else}
    <Home />
  {/if}
  <nav class="bottombar">
    <a href="#/" aria-current={view === 'home' || view === 'child' ? 'page' : undefined}><Icon name="home" />{isAdmin() ? 'Prehľad' : 'Testy'}</a>
    {#if isAdmin()}
      <a href="#/admin" aria-current={at('admin')}><Icon name="users" />Správa</a>
      <a href="#/tests" aria-current={at('tests')}><Icon name="test" />Testy</a>
    {/if}
    <a href="#/history" aria-current={at('history')}><Icon name="clock" />História</a>
    <a href="#/plan" aria-current={at('plan')}><Icon name="calendar" />Plán</a>
  </nav>
{/if}
