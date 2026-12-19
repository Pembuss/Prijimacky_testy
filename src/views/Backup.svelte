<script lang="ts">
  import { app, isAdmin } from '../lib/state.svelte';
  import { configured } from '../lib/api';
  import { confirmTwice } from '../lib/confirm.svelte';
  import { backupFile, makeBackup, readBackup, restoreBackup } from '../lib/backup';
  import { fmtDate } from '../lib/test';
  import { plural } from '../lib/dash';

  let busy = $state(false);
  let err = $state('');
  let msg = $state('');
  let ready = $state<File | null>(null);
  const shareable = $derived(!!ready && !!navigator.canShare?.({ files: [ready] }));

  function download(f: File) {
    const url = URL.createObjectURL(f);
    const a = document.createElement('a');
    a.href = url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  async function share(f: File) {
    try { await navigator.share({ files: [f] }); } catch { /* zrušené používateľom */ }
  }
  async function create() {
    busy = true; err = ''; msg = ''; ready = null;
    try {
      const b = await makeBackup(app.profile!);
      ready = backupFile(b);
      download(ready);
      msg = `Záloha je pripravená: ${plural(b.attempts.length, 'test', 'testy', 'testov')}. Súbor si ulož na bezpečné miesto.`;
    } catch (e) { err = (e as Error).message; }
    busy = false;
  }
  async function restore(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    busy = true; err = ''; msg = '';
    try {
      const b = await readBackup(file);
      const ok = await confirmTwice({
        title: 'Obnoviť zo zálohy?',
        text: `Záloha z ${fmtDate(b.created)} (vytvoril ${b.by}), testov: ${b.attempts.length}. Doplní sa iba to, čo na serveri chýba. Nič sa nezmaže ani neprepíše.`,
        again: 'Naozaj doplniť údaje zo zálohy?', yes: 'Áno, obnoviť'
      });
      if (ok) {
        const r = await restoreBackup(b, app.profile!);
        msg = `Obnovené: testy ${r.attempts}, nahlásenia ${r.reports}${r.plan ? ', plán učenia' : ''}.` + (r.attempts + r.reports === 0 && !r.plan && !r.missing.length ? ' Nič nechýbalo.' : '');
        if (r.missing.length) err = `Tieto účty neexistujú, preto sa ich testy neobnovili: ${r.missing.join(', ')}. Vytvor ich s rovnakým menom a obnovu spusti znova.`;
      }
    } catch (e2) { err = (e2 as Error).message; }
    busy = false;
  }
</script>

<div class="wrap">
  <h1>Záloha a obnovenie</h1>
  {#if !configured}
    <div class="card">Záloha je dostupná po prihlásení na server.</div>
  {:else}
    {#if !app.online}<div class="card" style="border-color:var(--warn)">📴 Na zálohu aj obnovu treba internet.</div>{/if}
    {#if err}<div class="card err">{err}</div>{/if}
    {#if msg}<div class="card okmsg">{msg}</div>{/if}
    <div class="card">
      <h3 style="margin-top:0">Vytvoriť zálohu</h3>
      <p class="small">{isAdmin() ? 'Do súboru sa uložia testy a nahlásenia všetkých žiakov a zoznam účtov (bez hesiel).' : 'Do súboru sa uložia tvoje testy, nahlásenia a plán učenia.'}</p>
      <div class="row">
        <button class="btn" disabled={busy || !app.online} onclick={create}>{busy ? 'Pracujem…' : '⬇ Stiahnuť zálohu'}</button>
        {#if ready && shareable}<button class="btn alt" onclick={() => share(ready!)}>Zdieľať / uložiť na Disk</button>{/if}
      </div>
      <p class="muted small">Súbor nie je šifrovaný a obsahuje mená a výsledky. Posielaj ho len ľuďom, ktorým patria.</p>
    </div>
    <div class="card">
      <h3 style="margin-top:0">Obnoviť zo zálohy</h3>
      <p class="small">Doplnia sa iba chýbajúce testy a nahlásenia, napríklad omylom vymazané. Účty a heslá sa neobnovujú{isAdmin() ? '; zmazaný účet najprv vytvor s rovnakým menom' : ''}.</p>
      <label for="bf">Vyber súbor zálohy</label>
      <input id="bf" type="file" accept=".json,application/json" disabled={busy || !app.online} onchange={restore} />
    </div>
  {/if}
</div>
