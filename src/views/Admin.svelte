<script lang="ts">
  import { onMount } from 'svelte';
  import * as api from '../lib/api';
  import { fmtDate } from '../lib/test';
  import { CAT_NAMES, CAT_ORDER, KIND_NAMES } from '../lib/types';
  import { exportProgress } from '../lib/export';
  import type { Attempt, Cat, Profile } from '../lib/types';

  let tab = $state<'progress' | 'users' | 'questions'>('progress');
  let reports = $state<api.Report[]>([]);
  let stats = $state<api.QStat[]>([]);
  let qLoaded = $state(false);
  let users = $state<Profile[]>([]);
  let attempts = $state<Attempt[]>([]);
  let loading = $state(true);
  let sel = $state<string>('');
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
    const at = attempts.filter((a) => a.user_id === u.id);
    const avg = at.length ? Math.round(at.reduce((s, a) => s + (a.score / a.max_score) * 100, 0) / at.length) : null;
    const counts: Record<number, number> = {};
    at.forEach((a) => (counts[a.mode] = (counts[a.mode] ?? 0) + 1));
    const cats: Partial<Record<Cat, [number, number]>> = {};
    at.forEach((a) => Object.entries(a.cat_scores ?? {}).forEach(([c, v]) => { const x = (cats[c as Cat] ??= [0, 0]); x[0] += v![0]; x[1] += v![1]; }));
    return { u, at, avg, counts, cats, last: at[0]?.started_at };
  }));
  const current = $derived(byUser.find((x) => x.u.id === sel));

  function genPw() {
    const w = 'abcdefghjkmnpqrstuvwxyz23456789';
    nu.password = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => w[b % w.length]).join('');
  }
  async function create(e: Event) {
    e.preventDefault(); busy = true; msg = ''; err = '';
    try {
      await api.adminCreateUser(nu.username, nu.password, nu.display_name);
      msg = `Účet „${nu.username}“ vytvorený. Heslo: ${nu.password} (zapíš si ho – znova sa už nezobrazí).`;
      nu = { username: '', display_name: '', password: '' };
      await load();
    } catch (e2) { err = (e2 as Error).message; }
    busy = false;
  }
  async function reset(u: Profile) {
    const pw = prompt(`Nové heslo pre ${u.username} (min. 6 znakov):`);
    if (!pw) return;
    try { await api.adminResetPassword(u.id, pw); msg = `Heslo pre ${u.username} zmenené.`; err = ''; } catch (e) { err = (e as Error).message; }
  }
  async function del(u: Profile) {
    if (!confirm(`Zmazať účet ${u.username} aj všetky jeho testy? Nedá sa vrátiť.`)) return;
    try { await api.adminDeleteUser(u.id); sel = ''; await load(); } catch (e) { err = (e as Error).message; }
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
  <h1>Administrácia</h1>
  <div class="tabs">
    <button class:on={tab === 'progress'} onclick={() => (tab = 'progress')}>Pokrok žiakov</button>
    <button class:on={tab === 'users'} onclick={() => (tab = 'users')}>Používatelia</button>
    <button class:on={tab === 'questions'} onclick={() => { tab = 'questions'; void loadQ(); }}>Podozrivé otázky{newReports ? ` (${newReports})` : ''}</button>
  </div>
  {#if err}<div class="err">{err}</div>{/if}
  {#if msg}<div class="card okmsg">{msg}</div>{/if}
  <div class="row no-print" style="margin-bottom:10px"><button class="btn alt sm" onclick={xlsx} disabled={loading}>⬇ Export do Excelu</button><button class="btn alt sm" onclick={() => window.print()}>🖨️ Tlač / PDF</button></div>
  {#if loading}<p class="muted">Načítavam…</p>

  {:else if tab === 'progress'}
    {#if !current}
      <div class="card scroll">
        <table>
          <thead><tr><th>Používateľ</th><th>Testy</th><th>Priemer</th><th>Posledný test</th></tr></thead>
          <tbody>
            {#each byUser as x}
              <tr class="click" onclick={() => (sel = x.u.id)}>
                <td><b>{x.u.display_name || x.u.username}</b><br /><span class="muted small">{x.u.username}</span></td>
                <td>{x.at.length}</td><td>{x.avg === null ? '—' : x.avg + '%'}</td><td>{x.last ? fmtDate(x.last) : '—'}</td>
              </tr>
            {:else}<tr><td colspan="4" class="muted">Zatiaľ žiadni používatelia. Vytvor ich v záložke „Používatelia“.</td></tr>{/each}
          </tbody>
        </table>
      </div>
    {:else}
      <button class="btn alt sm" onclick={() => (sel = '')}>← Všetci</button>
      <h2>{current.u.display_name || current.u.username}</h2>
      <div class="card row">
        <div><div class="scorebig">{current.at.length}</div><span class="muted small">testov</span></div>
        <div><div class="scorebig">{current.avg ?? '—'}{current.avg !== null ? '%' : ''}</div><span class="muted small">priemer</span></div>
        <div class="small">
          {#each Object.entries(current.counts).sort((a, b) => +a[0] - +b[0]) as [m, n]}<span class="pill" style="margin-right:4px">{m} min × {n}</span>{/each}
        </div>
      </div>
      <div class="card">
        <h3 style="margin-top:0">Úspešnosť podľa oblastí (spolu)</h3>
        {#each CAT_ORDER as c}
          {#if current.cats[c]}
            {@const [ok, n] = current.cats[c]!}
            <div style="margin:8px 0"><div class="row sp small"><span>{CAT_NAMES[c]}</span><b>{Math.round((ok / n) * 100)}% ({ok}/{n})</b></div>
              <div class="bar"><i style="width:{(ok / n) * 100}%"></i></div></div>
          {/if}
        {/each}
      </div>
      <div class="card scroll">
        <table>
          <thead><tr><th>Kedy</th><th>Druh</th><th>Výsledok</th><th></th></tr></thead>
          <tbody>
            {#each current.at as a}
              <tr class="click" onclick={() => (location.hash = `#/attempt/${a.id}`)}>
                <td>{fmtDate(a.started_at)}</td><td>{kindLabel(a)}</td><td><b>{a.score}/{a.max_score}</b> ({pct(a)}%)</td>
                <td>{#if a.auto_submitted}<span class="pill warn">čas vypršal</span>{/if}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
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
        <div style="flex:1;min-width:150px"><label for="nu">Meno (prihlasovacie)</label><input id="nu" type="text" autocapitalize="none" pattern="[a-zA-Z0-9._-]+" required bind:value={nu.username} /></div>
        <div style="flex:1;min-width:150px"><label for="nd">Zobrazované meno</label><input id="nd" type="text" bind:value={nu.display_name} /></div>
        <div style="flex:1;min-width:150px"><label for="np">Heslo (min. 6)</label><input id="np" type="text" minlength="6" required bind:value={nu.password} /></div>
        <button type="button" class="btn alt" onclick={genPw}>Vygenerovať</button>
        <button class="btn" disabled={busy}>Vytvoriť</button>
      </div>
    </form>
    <div class="card scroll">
      <table>
        <thead><tr><th>Meno</th><th>Zobrazené</th><th>Rola</th><th>Vytvorený</th><th></th></tr></thead>
        <tbody>
          {#each users as u}
            <tr><td>{u.username}</td><td>{u.display_name ?? ''}</td><td>{u.role}</td><td>{u.created_at ? fmtDate(u.created_at) : ''}</td>
              <td class="row">{#if u.role !== 'admin'}<button class="btn alt sm" onclick={() => reset(u)}>Zmeniť heslo</button><button class="btn danger sm" onclick={() => del(u)}>Zmazať</button>{/if}</td></tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</div>
