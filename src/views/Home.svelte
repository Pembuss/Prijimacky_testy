<script lang="ts">
  import { onMount } from 'svelte';
  import { app, startArea, startMistakes, startTest } from '../lib/state.svelte';
  import { flushPending, listMyAttempts, myHistory, pendingCount } from '../lib/api';
  import Progress from '../lib/Progress.svelte';
  import { catAccuracy, fmtDate, questionCount, wrongIds } from '../lib/test';
  import { computeBadges, streaks } from '../lib/badges';
  import InstallCard from '../lib/InstallCard.svelte';
  import { CAT_NAMES, CAT_ORDER, KIND_NAMES, MODES } from '../lib/types';
  import type { Attempt, Cat } from '../lib/types';

  let attempts = $state<Attempt[]>([]);
  let busy = $state(false);
  let weak = $state(false);
  let area = $state<Cat>('sj');
  let count = $state(10);
  let history = $state<Attempt[]>([]);
  const mistakes = $derived(wrongIds(app.qmap, history).length);
  let msg = $state('');
  let pending = $state(0);
  onMount(async () => {
    await flushPending();
    pending = await pendingCount();
    attempts = await listMyAttempts().catch(() => []);
    history = await myHistory().catch(() => []);
  });
  async function go(m: number) { busy = true; await startTest(m, weak); location.hash = '#/test'; busy = false; }
  async function train() { busy = true; await startArea(area, count); location.hash = '#/test'; busy = false; }
  async function fix() {
    busy = true; msg = '';
    if (await startMistakes(count)) location.hash = '#/test'; else msg = 'Zatiaľ nemáš žiadne chyby na opakovanie.';
    busy = false;
  }
  const avg = $derived(attempts.length ? Math.round(attempts.reduce((s, a) => s + (a.score / a.max_score) * 100, 0) / attempts.length) : null);
  const st = $derived(streaks(attempts));
  const badges = $derived(computeBadges(attempts));
  const earned = $derived(badges.filter((b) => b.earned).length);
  const acc = $derived(catAccuracy(attempts));
  const label = (a: Attempt) => (a.kind && a.kind !== 'test' ? KIND_NAMES[a.kind] + (a.area ? ` · ${CAT_NAMES[a.area]}` : '') : `Test ${a.mode} min`);
</script>

<div class="wrap">
  <h1>{app.profile ? `Ahoj, ${app.profile.display_name || app.profile.username}!` : 'Ahoj!'}</h1>
  <InstallCard />
  {#if app.notice}<div class="card">ℹ️ {app.notice}</div>{/if}
  {#if pending}<div class="card" style="border-color:var(--warn)">⚠ {pending} výsledok(ov) čaká na odoslanie. Odošle sa automaticky, keď bude internet.</div>{/if}
  {#if app.syncWarn}<div class="card" style="border-color:var(--warn)">⚠ Posledný výsledok sa nepodarilo odoslať. Odošle sa neskôr.</div>{/if}
  {#if attempts.length}
    <div class="card row sp">
      <div><span class="streak">🔥 {st.current}</span><br /><span class="muted small">{st.current ? 'dní po sebe' : 'Začni sériu dnes'}{#if st.best > st.current} · rekord {st.best}{/if}</span></div>
      <div><div class="streak">{attempts.length}</div><span class="muted small">pokusov</span></div>
      <div><div class="streak">{avg}%</div><span class="muted small">priemer</span></div>
      <div><div class="streak">🏅 {earned}</div><span class="muted small">z {badges.length} odznakov</span></div>
    </div>
  {/if}

  <h2>Časovaný test</h2>
  <div class="modes">
    {#each MODES as m}
      <button class="mode" class:full={m === 60} disabled={busy} onclick={() => go(m)}>
        <b>{m} min</b>
        <span class="muted">{questionCount(m)} otázok</span>
        {#if m === 60}<br /><span class="pill warn">Ako pravé prijímačky</span>{/if}
      </button>
    {/each}
  </div>
  <label style="display:flex;gap:8px;align-items:center;font-weight:400;margin-top:10px">
    <input type="checkbox" bind:checked={weak} disabled={!attempts.length} style="width:auto" />
    Zamerať test na moje slabé oblasti {#if !attempts.length}<span class="muted small">(po prvom odovzdanom teste)</span>{/if}
  </label>
  <p class="muted small">Po spustení beží časovač. Test môžeš odovzdať aj skôr. Po odovzdaní uvidíš správne odpovede a vysvetlenia.</p>

  <h2>Tréning bez časového limitu</h2>
  <div class="card">
    <div class="row" style="align-items:end">
      <div style="flex:2;min-width:200px"><label for="ar">Oblasť</label>
        <select id="ar" bind:value={area}>{#each CAT_ORDER as c}<option value={c}>{CAT_NAMES[c]}{acc[c] && acc[c].n >= 5 ? ` (${Math.round((acc[c].ok / acc[c].n) * 100)} %)` : ''}</option>{/each}</select></div>
      <div style="flex:1;min-width:100px"><label for="cn">Počet otázok</label>
        <select id="cn" bind:value={count}><option value={10}>10</option><option value={20}>20</option><option value={30}>30</option></select></div>
      <button class="btn" disabled={busy} onclick={train}>Trénovať oblasť</button>
    </div>
    <div class="row" style="margin-top:10px">
      <button class="btn alt" disabled={busy || !mistakes} onclick={fix}>🛠️ Opakovať moje chyby{mistakes ? ` (${mistakes})` : ''}</button>
      <a class="btn alt" href="#/plan">📅 Plán a pripomienky</a>
    </div>
    {#if msg}<div class="muted small" style="margin-top:6px">{msg}</div>{/if}
  </div>

  {#if attempts.length}
    <h2>Tvoj pokrok</h2>
    {#if history.length}<Progress attempts={history} />{/if}
    <div class="card">
      <h3 style="margin-top:0">Úspešnosť podľa oblastí</h3>
      {#each CAT_ORDER as c}
        {#if acc[c] && acc[c].n}
          {@const r = acc[c].ok / acc[c].n}
          <div style="margin:8px 0"><div class="row sp small"><span>{CAT_NAMES[c]}</span><b>{Math.round(r * 100)} %</b></div>
            <div class="bar"><i style="width:{r * 100}%;background:{r >= 0.7 ? 'var(--ok)' : r >= 0.4 ? 'var(--warn)' : 'var(--bad)'}"></i></div></div>
        {/if}
      {/each}
    </div>
    <div class="card">
      <h3 style="margin-top:0">Odznaky</h3>
      <div class="badges">
        {#each badges as b}<div class="badge" class:off={!b.earned} title={b.desc}><span class="ic">{b.icon}</span><b>{b.name}</b><div class="muted">{b.desc}</div></div>{/each}
      </div>
    </div>
    <div class="card scroll">
      <table>
        <thead><tr><th>Kedy</th><th>Druh</th><th>Výsledok</th></tr></thead>
        <tbody>
          {#each attempts.slice(0, 5) as a}
            <tr class="click" onclick={() => (location.hash = `#/attempt/${a.id}`)}>
              <td>{fmtDate(a.started_at)}</td><td>{label(a)}</td>
              <td><b>{a.score}/{a.max_score}</b> <span class="muted">({Math.round((a.score / a.max_score) * 100)}%)</span></td>
            </tr>
          {/each}
        </tbody>
      </table>
      <p style="margin:8px 0 0"><a href="#/history">Celá história →</a></p>
    </div>
  {/if}
</div>
