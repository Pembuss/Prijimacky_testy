<script lang="ts">
  import { app } from './state.svelte';
  const built = new Date(__BUILD_TIME__).toLocaleString('sk-SK', { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const meta = $derived(app.bank?.meta);
</script>

<div class="version">
  <b>Verzia {__APP_VERSION__}</b> · zostavené {built} · {__COMMIT__}
  {#if app.bank}<br />Banka otázok: {app.bank.questions.length}{#if meta?.version} · v{meta.version}{/if}{/if}
</div>
