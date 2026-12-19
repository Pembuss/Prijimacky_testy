<script lang="ts">
  import { onMount } from 'svelte';
  import * as api from '../lib/api';
  import { fmtDate, fmtTime } from '../lib/test';
  import { CAT_NAMES, CAT_ORDER, KIND_NAMES } from '../lib/types';
  import { exportProgress } from '../lib/export';
  import type { Attempt, Cat, Profile } from '../lib/types';
  import Progress from '../lib/Progress.svelte';
  import Invite from '../lib/Invite.svelte';
  import Hero from '../lib/Hero.svelte';
  import Ring from '../lib/Ring.svelte';
  import Spark from '../lib/Spark.svelte';
  import WeekBars from '../lib/WeekBars.svelte';
  import Recent from '../lib/Recent.svelte';
  import Categories from '../lib/Categories.svelte';
  import Icon from '../lib/Icon.svelte';
  import { average, fmtMin, pctOf, plural, weekSec } from '../lib/dash';
  import { untrack } from 'svelte';
  import { confirmTwice } from '../lib/confirm.svelte';

  // initial: prehľad detí alebo správa; child: detail jedného dieťaťa (#/child/<id>)
  let { initial = 'progress', child = '' }: { initial?: 'progress' | 'users'; child?: string } = $props();
  let tab = $state<'progress' | 'users' | 'questions'>(untrack(() => initial));
  // prechod Prehľad ↔ Správa v spodnej lište nevytvára komponent nanovo
  $effect(() => { tab = initial; });
  let reports = $state<api.Report[]>([]);
  let stats = $state<api.QStat[]>([]);
  let qLoaded = $state(false);
  let users = $state<Profile[]>([]);
  let attempts = $state<Attempt[]>([]);
  let loading = $state(true);
  const sel = $derived(child);
  let msg = $state('');
  let err = $state('');
  let nu = $state({ username: '', display_name: '', password: '' });
  let busy = $state(false);

  async function load() {
    loading = true;
    try { [users, attempts] = await Promise.all([api.adminListUsers(), api.adminListAttempts()]); }
    catch (e) { err = (e as Error).message; }
    loading = false;
  }
  onMount(load);

  const byUser = $derived(users.filter((u) => u.role === 'user').map((u) => {
    const all = attempts.filter((a) => a.user_id === u.id);
    const at = all.filter((a) => !a.excluded); // štatistika bez vyradených testov
    const totalSec = at.reduce((s, a) => s + (a.duration_sec || 0), 0);
    const avg = average(at);
    const counts: Record<number, number> = {};
    at.forEach((a) => (counts[a.mode] = (counts[a.mode] ?? 0) + 1));
    const cats: Partial<Record<Cat, [number, number]>> = {};
    at.forEach((a) => Object.entries(a.cat_scores ?? {}).forEach(([c, v]) => { const x = (cats[c as Cat] ??= [0, 0]); x[0] += v![0]; x[1] += v![1]; }));
    const weakest = CAT_ORDER.filter((c) => cats[c]?.[1]).sort((a, b) => cats[a]![0] / cats[a]![1] - cats[b]![0] / cats[b]![1])[0];
    return { u, all, at, avg, counts, cats, totalSec, weakest, last: at[0] };
  }));
  const current = $derived(byUser.find((x) => x.u.id === sel));
  const name = (u: Profile) => u.display_name || u.username;
  const family = $derived(byUser.flatMap((x) => x.at).sort((a, b) => b.started_at.localeCompare(a.started_at)));
  const names = $derived(new Map(byUser.map((x) => [x.u.id, name(x.u)])));
  const trend = (list: Attempt[]) => list.slice(0, 12).reverse();
  const weekMin = (list: Attempt[]) => Math.round(weekSec(list) / 60);
  const active = $derived(byUser.filter((x) => weekSec(x.at) > 0).length);
  const accOf = (c: Partial<Record<Cat, [number, number]>>) => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, { ok: v![0], n: v![1] }]));
  // otázky a odpovede vybraného žiaka (pre graf a pokrytie)
  let hist = $state<{ uid: string; rows: Attempt[] } | null>(null);
  $effect(() => {
    const uid = sel;
    if (!uid) return;
    api.adminUserHistory(uid).then((rows) => { if (sel === uid) hist = { uid, rows }; }).catch((e) => (err = 'Načítanie histórie zlyhalo: ' + (e as Error).message));
  });
  const validHist = $derived.by(() => {
    if (!current || hist?.uid !== current.u.id) return null;
    const ok = new Set(current.at.map((a) => a.id));
    return hist.rows.filter((a) => ok.has(a.id));
  });
  let invite = $state<{ username: string; name: string; password: string } | null>(null);
  async function sendInvite(u: Profile) {
    if (!(await confirmTwice({ title: 'Poslať pozvánku?', text: `Pre ${u.username} sa vygeneruje NOVÉ heslo a doterajšie prestane platiť.`, again: `Naozaj zmeniť heslo účtu ${u.username}?`, yes: 'Áno, nové heslo' }))) return;
    const password = randomPw();
    try {
      await api.adminResetPassword(u.id, password);
      invite = { username: u.username, name: u.display_name || u.username, password }; err = '';
    } catch (e) { err = (e as Error).message; }
  }
  
  // ---- vyradenie / vymazanie testu s dvojitým potvrdením ----
  let pending = $state<{ a: Attempt; action: 'exclude' | 'delete'; step: 1 | 2 } | null>(null);
  function ask(e: Event, a: Attempt, action: 'exclude' | 'delete') {
    e.stopPropagation();
    pending = { a, action, step: 1 };
  }
  async function confirmAction() {
    if (!pending) return;
    if (pending.step === 1) { pending.step = 2; return; }
    const { a, action } = pending;
    pending = null; err = ''; msg = '';
    try {
      if (action === 'delete') {
        await api.adminDeleteAttempt(a.id);
        attempts = attempts.filter((x) => x.id !== a.id);
        msg = `Test z ${fmtDate(a.started_at)} bol natrvalo vymazaný.`;
      } else {
        await api.adminSetExcluded(a.id, true);
        attempts = attempts.map((x) => (x.id === a.id ? { ...x, excluded: true } : x));
        msg = `Test z ${fmtDate(a.started_at)} bol vyradený zo štatistiky.`;
      }
    } catch (e2) { err = (e2 as Error).message; }
  }
  async function restore(e: Event, a: Attempt) {
    e.stopPropagation();
    if (!confirm(`Vrátiť test z ${fmtDate(a.started_at)} späť do štatistiky?`)) return;
    try {
      await api.adminSetExcluded(a.id, false);
      attempts = attempts.map((x) => (x.id === a.id ? { ...x, excluded: false } : x));
      msg = 'Test je opäť započítaný v štatistike.'; err = '';
    } catch (e2) { err = (e2 as Error).message; }
  }

  function randomPw() {
    const w = 'abcdefghjkmnpqrstuvwxyz23456789';
    return Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => w[b % w.length]).join('');
  }
  const genPw = () => (nu.password = randomPw());
  async function create(e: Event) {
    e.preventDefault(); busy = true; msg = ''; err = '';
    try {
      await api.adminCreateUser(nu.username, nu.password, nu.display_name);
      const username = nu.username.trim().toLowerCase();
      msg = `Účet „${username}“ vytvorený.`;
      invite = { username, name: nu.display_name || username, password: nu.password };
      nu = { username: '', display_name: '', password: '' };
      await load();
    } catch (e2) { err = (e2 as Error).message; }
    busy = false;
  }
  async function reset(u: Profile) {
    const pw = prompt(`Nové heslo pre ${u.username} (min. 6 znakov):`);
    if (!pw) return;
    if (!(await confirmTwice({ title: 'Zmeniť heslo?', text: `Doterajšie heslo účtu ${u.username} prestane platiť.`, again: `Naozaj zmeniť heslo účtu ${u.username}?`, yes: 'Áno, zmeniť' }))) return;
    try { await api.adminResetPassword(u.id, pw); msg = `Heslo pre ${u.username} zmenené.`; err = ''; } catch (e) { err = (e as Error).message; }
  }
  async function del(u: Profile) {
    if (!(await confirmTwice({ title: `Zmazať účet ${u.username}?`, text: 'Zmaže sa účet aj všetky jeho testy a štatistiky.', again: 'Naozaj? Toto sa NEDÁ vrátiť späť.', yes: 'Áno, zmazať účet', danger: true }))) return;
    try { await api.adminDeleteUser(u.id); await load(); } catch (e) { err = (e as Error).message; }
  }
  async function xlsx() { try { await exportProgress(users, attempts); } catch (e) { err = 'Export zlyhal: ' + (e as Error).message; } }
  const kindLabel = (a: Attempt) => (a.kind && a.kind !== 'test' ? KIND_NAMES[a.kind] + (a.area ? ` · ${CAT_NAMES[a.area]}` : '') : `Test ${a.mode} min`);
  import { app } from '../lib/state.svelte';
  async function loadQ() {
    if (qLoaded) return;
    try { [reports, stats] = await Promise.all([api.adminListReports(), api.adminQuestionStats()]); qLoaded = true; }
    catch (e) { err = 'Načítanie zlyhalo: ' + (e as Error).message; }
  }
  async function setStatus(r: api.Report, st: api.Report['status']) {
    try { await api.adminSetReportStatus(r.id, st); r.status = st; reports = [...reports]; } catch (e) { err = (e as Error).message; }
  }
  const newReports = $derived(reports.filter((r) => r.status === 'new').length);
  /** Štatistické podozrenie: úspešnosť pod náhodou alebo jeden nesprávny dištraktor výrazne dominuje. */
  const suspicious = $derived(
    stats.map((s) => {
      const q = app.qmap.get(s.qid); if (!q) return null;
      const counts = [s.c0, s.c1, s.c2, s.c3]; const answered = s.shown - s.skipped; const ok = counts[q.a];
      if (answered < 5) return null;
      const rate = ok / answered; let bad = -1, badN = 0;
      counts.forEach((c, i) => { if (i !== q.a && c > badN) { bad = i; badN = c; } });
      const reason = rate < 0.15 ? `Úspešnosť ${Math.round(rate * 100)} % je pod náhodou (25 %)` : answered >= 8 && badN / answered >= 0.5 && badN > 2 * ok ? `Možnosť „${q.opts[bad]}“ volilo ${Math.round((badN / answered) * 100)} % žiakov` : '';
      return reason ? { q, counts, answered, rate, reason } : null;
    }).filter((x): x is NonNullable<typeof x> => !!x).sort((a, b) => a.rate - b.rate)
  );
  const pct = (a: Attempt) => Math.round((a.score / a.max_score) * 100);
</script>

<div class="wrap wide">
  {#if tab !== 'progress'}
    <h1>Správa</h1>
    <div class="tabs">
      <button class:on={tab === 'users'} onclick={() => (tab = 'users')}>Používatelia</button>
      <button class:on={tab === 'questions'} onclick={() => { tab = 'questions'; void loadQ(); }}>Podozrivé otázky{newReports ? ` (${newReports})` : ''}</button>
    </div>
  {:else if child}
    <h1>{current ? name(current.u) : 'Dieťa'}</h1>
  {/if}
  {#if !app.online}<div class="card" style="border-color:var(--warn)">📴 Administrácia potrebuje internet.</div>{/if}
  {#if err}<div class="err">{err}</div>{/if}
  {#if msg}<div class="card okmsg">{msg}</div>{/if}
  {#if loading}<p class="muted">Načítavam…</p>

  {:else if tab === 'progress'}
    {#if !child}
      <div class="dash">
        <Hero name={app.profile?.display_name || app.profile?.username || ''} items={trend(family)} {names} line={byUser.length ? `Prehľad pokroku: ${plural(byUser.length, 'dieťa', 'deti', 'detí')}, ${plural(family.length, 'odovzdaný test', 'odovzdané testy', 'odovzdaných testov')}.` : 'Začni pridaním účtu dieťaťa v Správe.'} />
        <div class="card center">
          <b>Priemer detí</b>
          <Ring value={average(family) ?? 0} text={family.length ? '' : '—'} label="všetky testy" info={byUser.map((x) => `${name(x.u)}: ${x.avg === null ? 'bez testov' : `${x.avg} % (testov: ${x.at.length})`}`)} />
        </div>
        <div class="card center">
          <b>Tento týždeň</b>
          <Ring warm value={byUser.length ? (active / byUser.length) * 100 : 0} text={String(weekMin(family))} label="minút" info={byUser.map((x) => `${name(x.u)}: ${weekMin(x.at)} min`)} />
          <span class="small muted">testovalo {active} z {byUser.length}</span>
        </div>
        <div class="card wide"><h3>Aktivita detí v týždni</h3><WeekBars attempts={family} {names} /></div>
        {#each byUser as x (x.u.id)}
          <div class="card wide child">
            <a class="childlink" href={'#/child/' + x.u.id}>
              <div class="row sp"><b class="name">{name(x.u)}</b><span class="muted small">Detail →</span></div>
              {#if x.at.length}
                <div class="row stats">
                  <Ring size={96} value={x.avg ?? 0} label="priemer" />
                  <div><b>{x.at.length}</b><span class="muted small">{x.at.length === 1 ? 'test' : x.at.length >= 2 && x.at.length <= 4 ? 'testy' : 'testov'}</span></div>
                  <div><b>{fmtMin(x.totalSec)}</b><span class="muted small">čas spolu</span></div>
                  <div><b>{weekMin(x.at)}</b><span class="muted small">min v týždni</span></div>
                </div>
              {/if}
            </a>
            {#if x.at.length}
              <Spark items={trend(x.at)} height={80} />
              <div class="small muted">Posledný test {fmtDate(x.last!.started_at)}: {x.last!.score}/{x.last!.max_score} ({pctOf(x.last!)}%){#if x.weakest}<br />Najslabšia oblasť: {CAT_NAMES[x.weakest]}{/if}</div>
            {:else}
              <div class="small muted">Zatiaľ žiadny odovzdaný test.</div>
            {/if}
          </div>
        {:else}
          <div class="card muted wide">Zatiaľ žiadne účty detí. Vytvor ich v Správe.</div>
        {/each}
        {#if family.length}
          <div class="card wide"><h3>Posledná aktivita</h3><Recent items={family.slice(0, 5).map((a) => ({ a, who: names.get(a.user_id ?? '') }))} /></div>
        {/if}
        <div class="card wide">
          <h3>Skratky</h3>
          <div class="shortcuts">
            <a href="#/admin"><Icon name="users" />Správa</a>
            <button onclick={xlsx}><Icon name="download" />Export Excel</button>
            <a href="#/tests"><Icon name="test" />Testy</a>
            <a href="#/backup"><Icon name="download" />Záloha</a>
          </div>
        </div>
      </div>
    {:else if !current}
      <div class="card muted">Tento účet už neexistuje. <a href="#/">Späť na prehľad</a></div>
    {:else}
      <div class="row no-print" style="margin-bottom:10px"><button class="btn alt sm" onclick={() => window.print()}>🖨️ Tlač / PDF</button></div>
      <div class="dash" style="margin-bottom:12px">
        <div class="card center">
          <b>Priemer</b>
          <Ring value={current.avg ?? 0} text={current.avg === null ? '—' : ''} label="všetky testy" info={current.at.length ? [`Najlepší test: ${Math.max(...current.at.map(pctOf))} %`, `Najslabší test: ${Math.min(...current.at.map(pctOf))} %`, `Posledný test: ${pctOf(current.last!)} %`] : []} />
          <span class="small muted">{plural(current.at.length, 'test', 'testy', 'testov')} · {fmtMin(current.totalSec)}</span>
        </div>
        <div class="card center">
          <b>Tento týždeň</b>
          <div class="big">{weekMin(current.at)} min</div>
          <span class="small">{#each Object.entries(current.counts).sort((a, b) => +a[0] - +b[0]) as [m, n]}<span class="pill" style="margin:2px">{+m ? `${m} min` : 'tréning'} × {n}</span>{/each}</span>
        </div>
        <div class="card wide"><h3>Aktivita v týždni</h3><WeekBars attempts={current.at} /></div>
        {#if current.at.length > 1}<div class="card wide"><h3>Vývoj úspešnosti</h3><Spark items={trend(current.at)} /></div>{/if}
      </div>
      {#if !validHist}<div class="card muted">Načítavam priebeh…</div>
      {:else if validHist.length}<Progress attempts={validHist} />{/if}
      <div class="card">
        <h3 style="margin-top:0">Úspešnosť podľa oblastí (spolu)</h3>
        <Categories acc={accOf(current.cats)} />
      </div>
      <div class="card scroll">
        <table>
          <thead><tr><th>Kedy</th><th>Druh</th><th>Výsledok</th><th>Čas</th><th></th><th class="no-print"></th></tr></thead>
          <tbody>
            {#each current.all as a (a.id)}
              <tr class="click" class:excl={a.excluded} onclick={() => (location.hash = `#/attempt/${a.id}`)}>
                <td>{fmtDate(a.started_at)}</td><td>{kindLabel(a)}</td><td><b>{a.score}/{a.max_score}</b> ({pct(a)}%)</td>
                <td>{fmtTime(a.duration_sec)}</td>
                <td>{#if a.excluded}<span class="pill">vyradený</span> {/if}{#if a.auto_submitted}<span class="pill warn">čas vypršal</span>{/if}</td>
                <td class="no-print"><div class="row" style="flex-wrap:nowrap;gap:4px">
                  {#if a.excluded}<button class="btn alt sm" onclick={(e) => restore(e, a)}>Vrátiť</button>
                  {:else}<button class="btn alt sm" title="Nezapočítavať do štatistiky" onclick={(e) => ask(e, a, 'exclude')}>Vyradiť</button>{/if}
                  <button class="btn danger sm" title="Natrvalo vymazať" onclick={(e) => ask(e, a, 'delete')}>Vymazať</button>
                </div></td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <p class="muted small">Vyradený test sa nezapočítava do priemeru, času, oblastí ani do štatistík žiaka (žiak ho už nevidí v histórii), ale dá sa vrátiť. Vymazanie je nevratné.</p>
    {/if}

  {:else if tab === 'questions'}
    {#if !qLoaded}<p class="muted">Načítavam…</p>{:else}
      <h2 style="margin-top:0">Nahlásenia od žiakov</h2>
      {#if !reports.length}<div class="card muted">Zatiaľ žiadne nahlásenia.</div>{/if}
      {#each reports as r}
        {@const q = app.qmap.get(r.question_id)}
        <div class="card" style={r.status !== 'new' ? 'opacity:.6' : ''}>
          <div class="row sp small muted"><span>{r.question_id} · {fmtDate(r.created_at)} · {users.find((u) => u.id === r.user_id)?.username ?? ''}</span>
            <span class="pill" class:warn={r.status === 'new'} class:ok={r.status === 'fixed'}>{r.status === 'new' ? 'nové' : r.status === 'fixed' ? 'vybavené' : 'zamietnuté'}</span></div>
          {#if q}<div class="qtext" style="font-size:.95rem;margin:6px 0">{q.q}</div>
            <div class="small">{#each q.opts as o, i}<div>{'abcd'[i]}) {o}{#if i === q.a} ✓{/if}</div>{/each}</div>{/if}
          {#if r.note}<div class="explain">💬 {r.note}</div>{/if}
          {#if r.status === 'new'}<div class="row" style="margin-top:8px"><button class="btn sm" onclick={() => setStatus(r, 'fixed')}>Vybavené</button><button class="btn alt sm" onclick={() => setStatus(r, 'dismissed')}>Zamietnuť</button></div>{/if}
        </div>
      {/each}
      <h2>Štatisticky podozrivé otázky</h2>
      <p class="muted small">Otázky s aspoň 5 odpoveďami, kde je úspešnosť pod náhodou (menej než 15 %), alebo jedna nesprávna možnosť dominuje. Môže ísť o chybný kľúč alebo nejednoznačnú otázku. Celkovo sleduje {stats.length} otázok.</p>
      {#if !suspicious.length}<div class="card muted">Zatiaľ nič podozrivé (alebo málo údajov).</div>{/if}
      {#each suspicious as x}
        <div class="card">
          <div class="row sp small muted"><span>{x.q.id}</span><span>{x.answered} odpovedí · úspešnosť {Math.round(x.rate * 100)} %</span></div>
          <div class="qtext" style="font-size:.95rem;margin:6px 0">{x.q.q}</div>
          <div class="small">{#each x.q.opts as o, i}<div>{'abcd'[i]}) {o} <span class="muted">({x.counts[i]}×)</span>{#if i === x.q.a} <b>✓ kľúč</b>{/if}</div>{/each}</div>
          <div class="err small">⚠ {x.reason}</div>
        </div>
      {/each}
    {/if}
  {:else}
    <form class="card" onsubmit={create}>
      <h3 style="margin-top:0">Nový používateľ</h3>
      <div class="row" style="align-items:end">
        <div style="flex:1;min-width:150px"><label for="nu">Meno (prihlasovacie)</label><input id="nu" type="text" autocapitalize="none" pattern="\s*[a-zA-Z0-9._\-]{'{'}2,30{'}'}\s*" title="2–30 znakov bez diakritiky a medzier: písmená, číslice, bodka, pomlčka, podčiarkovník" required bind:value={nu.username} /></div>
        <div style="flex:1;min-width:150px"><label for="nd">Zobrazované meno</label><input id="nd" type="text" bind:value={nu.display_name} /></div>
        <div style="flex:1;min-width:150px"><label for="np">Heslo (min. 6)</label><input id="np" type="text" minlength="6" required bind:value={nu.password} /></div>
        <button type="button" class="btn alt" onclick={genPw}>Vygenerovať</button>
        <button class="btn" disabled={busy}>Vytvoriť</button>
      </div>
    </form>
    <div class="card">
      {#each users as u}
        <div class="user">
          <div><b>{u.display_name || u.username}</b> <span class="muted small">{u.username} · {u.role}{u.created_at ? ' · ' + fmtDate(u.created_at) : ''}</span></div>
          {#if u.role !== 'admin'}<div class="row"><button class="btn sm" onclick={() => sendInvite(u)}>Poslať pozvánku</button><button class="btn alt sm" onclick={() => reset(u)}>Zmeniť heslo</button><button class="btn danger sm" onclick={() => del(u)}>Zmazať</button></div>{/if}
        </div>
      {/each}
    </div>
  {/if}
</div>

{#if invite}<Invite {...invite} onclose={() => (invite = null)} />{/if}

{#if pending}
  {@const a = pending.a}
  {@const isDel = pending.action === 'delete'}
  <div class="overlay" role="presentation" onclick={(e) => { if (e.target === e.currentTarget) pending = null; }}>
    <div class="modal" role="dialog" aria-modal="true">
      <div class="muted small">Potvrdenie {pending.step} z 2</div>
      <h3 style="margin:4px 0 10px">{isDel ? 'Vymazať test natrvalo?' : 'Vyradiť test zo štatistiky?'}</h3>
      <div class="card" style="margin:0 0 12px">
        <b>{current?.u.display_name || current?.u.username}</b><br />
        {fmtDate(a.started_at)} · {kindLabel(a)}<br />
        Výsledok {a.score}/{a.max_score} ({pct(a)} %) · čas {fmtTime(a.duration_sec)}{#if a.auto_submitted} · čas vypršal{/if}
      </div>
      {#if pending.step === 1}
        <p class="small">{isDel ? 'Test aj všetky jeho odpovede sa odstránia z databázy.' : 'Test sa prestane započítavať do priemeru, času testovania a štatistík. Neskôr ho môžeš vrátiť.'}</p>
        <div class="row sp"><button class="btn alt" onclick={() => (pending = null)}>Zrušiť</button><button class="btn" class:danger={isDel} onclick={confirmAction}>Pokračovať</button></div>
      {:else}
        <p class="small"><b>{isDel ? 'Naozaj? Toto sa NEDÁ vrátiť späť.' : 'Naozaj chceš tento test vyradiť?'}</b></p>
        <!-- tlačidlá sú prehodené, aby dvojklik omylom nepotvrdil oba kroky -->
        <div class="row sp"><button class="btn" class:danger={isDel} onclick={confirmAction}>{isDel ? 'Áno, natrvalo vymazať' : 'Áno, vyradiť'}</button><button class="btn alt" onclick={() => (pending = null)}>Zrušiť</button></div>
      {/if}
    </div>
  </div>
{/if}

<style>
  .childlink { display: block; }
  .child .name { font-size: 1.15rem; }
  .child .stats { gap: 20px; margin: 8px 0; }
  .child .stats b { display: block; font-size: 1.35rem; }
  .user { display: grid; gap: 8px; padding: 10px 0; border-bottom: 1px solid var(--line); }
  .user:last-child { border-bottom: 0; }
  tr.excl td { opacity: .5; text-decoration: line-through; }
  tr.excl td:nth-last-child(-n + 2) { opacity: 1; text-decoration: none; }
</style>
