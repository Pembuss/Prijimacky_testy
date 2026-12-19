<script lang="ts">
  import Bubble from './Bubble.svelte';
  import { app } from './state.svelte';
  import { coverage, daily, dayTests } from './stats';
  import type { Day } from './stats';
  import { CAT_NAMES, KIND_NAMES } from './types';
  import type { Attempt } from './types';
  import { fmtTime } from './test';

  /** attempts: testy jedného používateľa s otázkami a odpoveďami, od najnovších */
  let { attempts }: { attempts: Attempt[] } = $props();
  let range = $state(14);
  let picked = $state('');
  const days = $derived(daily(attempts, app.qmap, range));
  const cov = $derived(coverage(attempts, app.bank!, app.qmap));
  const all = (d: Day) => d.ok + d.bad + d.none;
  const max = $derived(Math.max(10, ...days.map(all)));
  const sum = $derived(days.reduce((s, d) => ({ active: s.active + (all(d) ? 1 : 0), ok: s.ok + d.ok, bad: s.bad + d.bad, sec: s.sec + d.sec }), { active: 0, ok: 0, bad: 0, sec: 0 }));
  const sel = $derived(days.find((d) => d.key === picked));
  const tests = $derived(sel ? dayTests(attempts, app.qmap, sel.key) : []);
  const clock = (iso: string) => new Date(iso).toLocaleTimeString('sk-SK', { hour: '2-digit', minute: '2-digit' });
  const kind = (a: Attempt) => (a.kind && a.kind !== 'test' ? KIND_NAMES[a.kind] + (a.area ? ` · ${CAT_NAMES[a.area]}` : '') : `Test ${a.mode} min`);
  const rate = (ok: number, bad: number) => (ok + bad ? Math.round((ok / (ok + bad)) * 100) + ' %' : '—');
  const total = $derived(cov.reduce((s, c) => ({ answered: s.answered + c.answered, total: s.total + c.total }), { answered: 0, total: 0 }));
  const fmtMin = (sec: number) => {
    const m = Math.round(sec / 60);
    return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`;
  };
  const detail = (d: Day) => (all(d) ? `${d.label} ${d.ok} správne, ${d.bad} nesprávne, ${d.none} bez odpovede · ${fmtMin(d.sec)}` : `${d.label} bez testovania`);
  const step = $derived(Math.max(1, Math.ceil(days.length / 7)));
</script>

<div class="card">
  <div class="row sp">
    <h3 style="margin:0">Denný priebeh testovania</h3>
    <div class="ranges no-print">
      {#each [[14, '14 dní'], [30, '30 dní'], [0, 'Všetko']] as [v, l]}
        <button class:on={range === v} aria-pressed={range === v} onclick={() => (range = v as number)}>{l}</button>
      {/each}
    </div>
  </div>
  <div class="tiles">
    <div><span>Aktívne dni</span><b>{sum.active} / {days.length}</b></div>
    <div><span>Zodpovedané</span><b>{sum.ok + sum.bad}</b></div>
    <div><span>Úspešnosť</span><b>{sum.ok + sum.bad ? Math.round((sum.ok / (sum.ok + sum.bad)) * 100) + ' %' : '—'}</b></div>
    <div><span>Čas</span><b>{fmtMin(sum.sec)}</b></div>
  </div>
  <div class="legend small muted"><span><i style="background:var(--s-ok)"></i>správne</span><span><i style="background:var(--s-bad)"></i>nesprávne</span><span><i style="background:var(--s-none)"></i>bez odpovede</span><span>najviac {Math.max(0, ...days.map(all))} otázok za deň</span></div>
  <div class="scroll">
    <div class="plot" style="min-width:{days.length * 8}px">
      {#each days as d, i (d.key)}
        <button class="col" class:on={picked === d.key} title={detail(d)} aria-label={detail(d)} aria-pressed={picked === d.key} onclick={() => (picked = d.key)}>
          <span class="stack">
            {#each [['none', d.none], ['bad', d.bad], ['ok', d.ok]] as [k, v]}
              {#if v}<i style="height:{((v as number) / max) * 100}%;background:var(--s-{k})"></i>{/if}
            {/each}
          </span>
          <span class="x">{(days.length - 1 - i) % step === 0 ? d.label : ''}</span>
        </button>
      {/each}
    </div>
  </div>
  {#if !sel}<p class="small muted" style="margin:6px 0 0">Ťukni na stĺpec pre detail dňa.</p>
  {:else}
  <div class="anchor"><Bubble onclose={() => (picked = '')} style="left:0; right:0; top:4px; margin:0 auto; width:min(380px, 100%); max-width:100%">
    <h3 style="margin:0 0 4px">{new Date(sel.key + 'T12:00').toLocaleDateString('sk-SK', { weekday: 'long', day: 'numeric', month: 'numeric', year: 'numeric' })}</h3>
    {#if !tests.length}<p class="small muted" style="margin:0">V tento deň sa netestovalo.</p>
    {:else}
      <p class="small" style="margin:0 0 6px">Testov: <b>{tests.length}</b> · správne <b>{sel.ok}</b> · nesprávne <b>{sel.bad}</b> · bez odpovede <b>{sel.none}</b> · úspešnosť <b>{rate(sel.ok, sel.bad)}</b> · čas <b>{fmtTime(sel.sec)}</b></p>
      <div class="scroll">
        <table>
          <thead><tr><th>Čas</th><th>Druh</th><th title="správne / nesprávne / bez odpovede">✓ / ✗ / –</th><th>Trvanie</th></tr></thead>
          <tbody>
            {#each tests as t (t.a.id)}
              <tr class="click" onclick={() => (location.hash = `#/attempt/${t.a.id}`)}>
                <td>{clock(t.a.started_at)}</td><td>{kind(t.a)}</td><td>{t.ok} / {t.bad} / {t.none}</td><td>{fmtTime(t.a.duration_sec)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </Bubble></div>
  {/if}
</div>

<div class="card">
  <h3 style="margin-top:0">Prejdená časť banky</h3>
  <p class="small muted" style="margin:0 0 8px">Zodpovedané rôzne otázky: {total.answered} z {total.total}. Nezodpovedané sa nerátajú.</p>
  {#each cov as c}
    <div style="margin:10px 0">
      <div class="row sp small"><span>{CAT_NAMES[c.cat]}</span><span><b>{c.answered} / {c.total}</b> <span class="muted">({Math.round((c.answered / c.total) * 100)} %){c.answered ? ` · naposledy správne ${c.ok}` : ''}</span></span></div>
      <div class="bar"><i style="width:{(c.answered / c.total) * 100}%;background:var(--s-ok)"></i></div>
    </div>
  {/each}
</div>

<style>
  .anchor { position: relative; }
  .ranges { display: flex; gap: 4px; }
  .ranges button { border: 1px solid var(--line); background: var(--card); color: inherit; border-radius: 99px; padding: 4px 10px; cursor: pointer; font-size: .85rem; }
  .ranges button.on { background: var(--navy2); border-color: var(--navy2); color: #fff; }
  .tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 8px; margin: 12px 0; }
  .tiles div { background: var(--soft2); border-radius: 10px; padding: 8px 10px; }
  .tiles span { display: block; font-size: .8rem; color: var(--muted); }
  .tiles b { font-size: 1.25rem; }
  .legend { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 8px; }
  .legend i { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 4px; }
  .plot { display: flex; gap: 2px; align-items: stretch; padding: 0 14px; }
  .col { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; background: none; border: 0; padding: 0; cursor: pointer; color: inherit; border-radius: 4px; }
  .col.on { background: var(--hover); }
  .stack { height: 150px; width: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 2px; border-bottom: 1px solid var(--line); }
  .stack i { display: block; width: 100%; max-width: 24px; flex-shrink: 1; }
  .stack i:first-child { border-radius: 4px 4px 0 0; }
  .x { height: 18px; font-size: .7rem; color: var(--muted); white-space: nowrap; width: 100%; display: flex; justify-content: center; overflow: visible; }
</style>
