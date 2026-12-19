<script lang="ts">
  import { onMount } from 'svelte';
  import { app, isAdmin } from '../lib/state.svelte';
  import { getAttempt, reportQuestion } from '../lib/api';
  import { fmtDate, fmtTime, isCorrect } from '../lib/test';
  import { CAT_NAMES, CAT_ORDER, KIND_NAMES } from '../lib/types';
  import type { Attempt } from '../lib/types';

  let { attempt: given = null, id = '', fresh = false }: { attempt?: Attempt | null; id?: string; fresh?: boolean } = $props();
  let loaded = $state<Attempt | null>(null);
  let err = $state('');
  let only = $state<'all' | 'wrong'>('all');
  const a = $derived(given ?? loaded);
  // admin si pozerá test dieťaťa
  const other = $derived(!!a?.user_id && !!app.profile && a.user_id !== app.profile.id);
  onMount(async () => {
    if (!given && id) {
      try { loaded = await getAttempt(id); } catch { err = 'Tento test sa nepodarilo načítať. Mohol byť vymazaný, alebo ešte nie je uložený v tomto zariadení.'; }
    }
  });
  const pct = $derived(a ? Math.round((a.score / a.max_score) * 100) : 0);
  const rows = $derived(
    a?.items?.map((it, i) => {
      const q = app.qmap.get(it.id);
      const ans = a.answers?.[i] ?? null;
      return { i, it, q, ans, ok: q ? isCorrect(q, it, ans) : false };
    }) ?? []
  );
  const L = ['a', 'b', 'c', 'd'];
  let reporting = $state<string | null>(null);
  let note = $state('');
  let sent = $state<Record<string, boolean>>({});
  let repErr = $state('');
  async function sendReport(qid: string) {
    repErr = '';
    try { await reportQuestion(qid, note, a?.id); sent[qid] = true; reporting = null; note = ''; }
    catch { repErr = 'Nahlásenie sa nepodarilo, skús neskôr.'; }
  }
</script>

<div class="wrap">
  {#if err}<div class="card err">{err}<br /><a href="#/">← Späť domov</a></div>
  {:else if !a}<p class="muted">Načítavam…</p>
  {:else}
    {#if fresh && app.syncWarn}<div class="card" style="border-color:var(--warn)">⚠ Výsledok je uložený v tomto zariadení a odošle sa, keď bude internet.</div>{/if}
    {#if a.username}<p class="muted" style="margin:0">Používateľ: <b>{a.display_name || a.username}</b></p>{/if}
    <div class="card">
      <div class="row sp">
        <div>
          <div class="scorebig">{a.score}<span class="muted" style="font-size:1.2rem">/{a.max_score}</span></div>
          <div class="muted">{pct}% · {a.kind && a.kind !== 'test' ? KIND_NAMES[a.kind] + (a.area ? ' · ' + CAT_NAMES[a.area] : '') : 'test ' + a.mode + ' min'}</div>
        </div>
        <div style="text-align:right" class="small muted">
          {fmtDate(a.started_at)}<br />čas {fmtTime(a.duration_sec)}{#if a.time_limit_sec} / {fmtTime(a.time_limit_sec)}{:else} (bez limitu){/if}
          {#if a.auto_submitted}<br /><span class="pill warn">odovzdané automaticky</span>{/if}
        </div>
      </div>
      <div class="bar" style="margin-top:10px"><i style="width:{pct}%"></i></div>
    </div>

    <div class="card">
      <h3 style="margin-top:0">Podľa oblastí</h3>
      {#each CAT_ORDER as c}
        {#if a.cat_scores[c]}
          {@const [ok, n] = a.cat_scores[c]!}
          <div style="margin:8px 0">
            <div class="row sp small"><span>{CAT_NAMES[c]}</span><b>{ok}/{n}</b></div>
            <div class="bar"><i style="width:{(ok / n) * 100}%;background:{ok / n >= 0.7 ? 'var(--ok)' : ok / n >= 0.4 ? 'var(--warn)' : 'var(--bad)'}"></i></div>
          </div>
        {/if}
      {/each}
    </div>

    {#if rows.length}
      <div class="row sp"><h2 style="margin:6px 0">Otázky a správne odpovede</h2>
        <div class="tabs" style="margin:0"><button class:on={only === 'all'} onclick={() => (only = 'all')}>Všetky</button><button class:on={only === 'wrong'} onclick={() => (only = 'wrong')}>Len chybné</button></div>
      </div>
      <div class="card"><div class="nav">
        {#each rows as r}<button class:right={r.ok} class:wrong={!r.ok && r.ans !== null} class:skip={r.ans === null} onclick={() => document.getElementById('q' + r.i)?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>{r.i + 1}</button>{/each}
      </div></div>
      {#each rows as r}
        {#if r.q && (only === 'all' || !r.ok)}
          <div class="card" id={'q' + r.i} lang={r.q.lang}>
            <div class="row sp"><b>Otázka {r.i + 1}</b>
              {#if r.ok}<span class="pill ok">správne</span>{:else if r.ans === null}<span class="pill">nezodpovedané</span>{:else}<span class="pill bad">nesprávne</span>{/if}
            </div>
            {#if r.q.pid && app.bank?.passages[r.q.pid]}<div class="passage" style="margin-top:8px">{app.bank.passages[r.q.pid]}</div>{/if}
            <div class="qtext" style="margin-top:8px">{r.q.q}</div>
            {#each r.it.order as orig, k}
              <div class="opt" style="cursor:default" class:right={orig === r.q.a} class:wrong={r.ans === k && orig !== r.q.a}>
                <span class="l">{L[k]})</span><span>{r.q.opts[orig]}{#if r.ans === k} <b>← {other ? 'odpoveď dieťaťa' : 'tvoja odpoveď'}</b>{/if}{#if orig === r.q.a} ✓{/if}</span>
              </div>
            {/each}
            <div class="explain">💡 {r.q.why}</div>
            <div class="no-print" style="margin-top:6px">
              {#if sent[r.q.id]}<span class="muted small">✓ Ďakujeme, nahlásenie sme prijali.</span>
              {:else if reporting === r.q.id}
                <textarea rows="2" placeholder="Čo je v otázke zle? (voliteľné)" bind:value={note} style="width:100%;padding:8px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--text)"></textarea>
                {#if repErr}<div class="err small">{repErr}</div>{/if}
                <div class="row" style="margin-top:4px"><button class="btn sm" onclick={() => sendReport(r.q!.id)}>Odoslať</button><button class="btn alt sm" onclick={() => (reporting = null)}>Zrušiť</button></div>
              {:else}<button class="linkbtn small" onclick={() => { reporting = r.q!.id; note = ''; }}>⚑ Nahlásiť chybu v otázke</button>{/if}
            </div>
          </div>
        {/if}
      {/each}
    {:else}
      <div class="card muted">Detail otázok nie je k dispozícii.</div>
    {/if}
    <div class="row no-print">{#if !other}<a class="btn" href={isAdmin() ? '#/tests' : '#/'}>Ďalší test</a>{/if}<button class="btn alt" onclick={() => window.print()}>🖨️ Tlačiť / uložiť ako PDF</button>{#if !fresh}<button class="btn alt" onclick={() => history.back()}>← Späť</button>{/if}</div>
  {/if}
</div>
