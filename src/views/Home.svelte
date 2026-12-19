<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { app, startArea, startMistakes, startTest, sync, userKey } from '../lib/state.svelte';
  import { listMyAttempts, myHistory, pendingCount } from '../lib/api';
  import InstallCard from '../lib/InstallCard.svelte';
  import Progress from '../lib/Progress.svelte';
  import Hero from '../lib/Hero.svelte';
  import Ring from '../lib/Ring.svelte';
  import WeekBars from '../lib/WeekBars.svelte';
  import Recent from '../lib/Recent.svelte';
  import Categories from '../lib/Categories.svelte';
  import Icon from '../lib/Icon.svelte';
  import { average, fmtMin, kindLabel, pctOf, plan, weekSec, when, plural } from '../lib/dash';
  import { catAccuracy, questionCount, wrongIds } from '../lib/test';
  import { computeBadges, streaks } from '../lib/badges';
  import { CAT_NAMES, CAT_ORDER, MODES } from '../lib/types';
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
  async function load() {
    pending = await pendingCount();
    attempts = await listMyAttempts().catch(() => []);
    history = await myHistory().catch(() => []);
  }
  onMount(() => void sync());
  // po odoslaní čakajúcich výsledkov sa obrazovka obnoví
  $effect(() => { void app.synced; untrack(() => void load()); });
  async function go(m: number) { busy = true; await startTest(m, weak); location.hash = '#/test'; busy = false; }
  async function train() { busy = true; await startArea(area, count); location.hash = '#/test'; busy = false; }
  async function fix() {
    busy = true; msg = '';
    if (await startMistakes(count)) location.hash = '#/test'; else msg = 'Zatiaľ nemáš žiadne chyby na opakovanie.';
    busy = false;
  }
  const avg = $derived(average(attempts.slice(0, 5)));
  const trend = $derived(attempts.slice(0, 12).reverse());
  const { goalMin, daysLeft } = plan(userKey());
  const weekMin = $derived(Math.round(weekSec(attempts) / 60));
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  const st = $derived(streaks(attempts));
  const badges = $derived(computeBadges(attempts));
  const earned = $derived(badges.filter((b) => b.earned).length);
  const acc = $derived(catAccuracy(attempts));
</script>

<div class="wrap">
  <div class="dash">
    <Hero name={app.profile?.display_name || app.profile?.username || ''} items={trend} {daysLeft} line={!attempts.length ? 'Spusti prvý test a uvidíš tu svoj pokrok.' : st.current ? `Séria ${plural(st.current, 'deň', 'dni', 'dní')} po sebe. Len tak ďalej!` : 'Sústreď sa a zvládneš to. Začni dnes novú sériu.'} />
    {#if app.notice}<div class="card wide">ℹ️ {app.notice}</div>{/if}
    {#if pending}<div class="card wide" style="border-color:var(--warn)">⚠ {pending} výsledok(ov) čaká na odoslanie. Odošle sa automaticky, keď bude internet.</div>{/if}
    <div class="card center">
      <b>Úspešnosť</b>
      <Ring value={avg ?? 0} text={avg === null ? '—' : ''} label="posledných 5" info={attempts.slice(0, 5).map((a) => `${when(a.started_at)} · ${kindLabel(a)}: ${pctOf(a)} %`)} />
      <span class="small muted">{plural(attempts.length, 'pokus', 'pokusy', 'pokusov')} · {fmtMin(attempts.reduce((s, a) => s + (a.duration_sec || 0), 0))}</span>
    </div>
    <div class="card center">
      <b>Týždenný cieľ</b>
      <Ring warm value={(weekMin / goalMin) * 100} text={String(weekMin)} label="z {goalMin} min" info={[`Tento týždeň: ${weekMin} min`, `Cieľ z plánu: ${goalMin} min`, weekMin >= goalMin ? 'Cieľ je splnený.' : `Chýba: ${goalMin - weekMin} min`]} />
      <button class="btn sm" disabled={busy} onclick={() => go(MODES[0])}><Icon name="play" size={14} /> Test {MODES[0]} min</button>
    </div>
    <div class="card wide">
      <div class="row sp"><h3>Aktivita v týždni</h3><span class="small muted">🔥 {st.current} · rekord {st.best}</span></div>
      <WeekBars {attempts} />
    </div>
    <div class="card wide">
      <h3>Skratky</h3>
      <div class="shortcuts">
        <button onclick={() => jump('casovany')}><Icon name="test" />Testy</button>
        <button onclick={() => jump('trening')}><Icon name="target" />Tréning</button>
        <button disabled={busy || !mistakes} onclick={fix}><Icon name="redo" />Chyby{mistakes ? ` (${mistakes})` : ''}</button>
        <a href="#/history"><Icon name="clock" />História</a>
        <a href="#/plan"><Icon name="calendar" />Plán</a>
        <a href="#/help"><Icon name="help" />Pomocník</a>
      </div>
      {#if msg}<div class="muted small" style="margin-top:6px">{msg}</div>{/if}
    </div>
    {#if attempts.length}
      <div class="card wide">
        <h3>Úspešnosť podľa oblastí</h3>
        <Categories {acc} />
      </div>
      <div class="card wide">
        <div class="row sp"><h3>Posledné testy</h3><a class="small" href="#/history" style="color:var(--accent)">Celá história →</a></div>
        <Recent items={attempts.slice(0, 4).map((a) => ({ a }))} />
      </div>
    {/if}
    <div class="wide"><InstallCard /></div>
  </div>

  <h2 id="casovany">Časovaný test</h2>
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

  <h2 id="trening">Tréning bez časového limitu</h2>
  <div class="card">
    <div class="row" style="align-items:end">
      <div style="flex:2;min-width:200px"><label for="ar">Oblasť</label>
        <select id="ar" bind:value={area}>{#each CAT_ORDER as c}<option value={c}>{CAT_NAMES[c]}{acc[c] && acc[c].n >= 5 ? ` (${Math.round((acc[c].ok / acc[c].n) * 100)} %)` : ''}</option>{/each}</select></div>
      <div style="flex:1;min-width:100px"><label for="cn">Počet otázok</label>
        <select id="cn" bind:value={count}><option value={10}>10</option><option value={20}>20</option><option value={30}>30</option></select></div>
      <button class="btn" disabled={busy} onclick={train}>Trénovať oblasť</button>
    </div>
  </div>

  {#if attempts.length}
    <h2>Tvoj pokrok</h2>
    {#if history.length}<Progress attempts={history} />{/if}
    <div class="card">
      <h3 style="margin-top:0">Odznaky · {earned} z {badges.length}</h3>
      <div class="badges">
        {#each badges as b}<div class="badge" class:off={!b.earned} title={b.desc}><span class="ic">{b.icon}</span><b>{b.name}</b><div class="muted">{b.desc}</div></div>{/each}
      </div>
    </div>
  {/if}
</div>
