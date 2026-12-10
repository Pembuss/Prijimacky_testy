<script lang="ts">
  import Version from '../lib/Version.svelte';
  import InstallCard from '../lib/InstallCard.svelte';
  import { install, isStandalone, showInstall } from '../lib/install.svelte';
  import { login } from '../lib/state.svelte';
  let user = $state('');
  let pw = $state('');
  let err = $state('');
  let busy = $state(false);
  async function go(e: Event) {
    e.preventDefault();
    busy = true; err = '';
    err = (await login(user, pw)) ?? '';
    busy = false;
  }
</script>

<div class="wrap" style="max-width:420px;padding-top:12vh">
  <div style="text-align:center;font-size:3rem">🎓</div>
  <h1 style="text-align:center">Prijímačky</h1>
  <p class="muted" style="text-align:center">Príprava na prijímacie skúšky</p>
  <form class="card" onsubmit={go}>
    <label for="u">Meno</label>
    <input id="u" type="text" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" bind:value={user} required />
    <label for="p">Heslo</label>
    <input id="p" type="password" autocomplete="current-password" bind:value={pw} required />
    {#if err}<div class="err">{err}</div>{/if}
    <div style="margin-top:14px"><button class="btn" style="width:100%" disabled={busy}>{busy ? 'Prihlasujem…' : 'Prihlásiť sa'}</button></div>
  </form>
  <p class="muted small" style="text-align:center">Účet ti vytvára administrátor.</p>
  <InstallCard />
  <div class="footer">{#if !install.open && !isStandalone()}<button class="linkbtn" onclick={showInstall}>📲 Návod na inštaláciu na plochu</button><br />{/if}<Version /></div>
</div>
