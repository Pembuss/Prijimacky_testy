<script lang="ts">
  import { onMount } from 'svelte';
  import { abandonTest, app, finishTest, persistActive } from '../lib/state.svelte';
  import { fmtTime } from '../lib/test';
  import { keepAwake } from '../lib/wakelock';
  import { KIND_NAMES } from '../lib/types';
  import { confirmTwice } from '../lib/confirm.svelte';

  const t = $derived(app.active!);
  let now = $state(Date.now());
  let confirm = $state(false);
  let navOpen = $state(false);
  let done = false;
  const limited = $derived(t.limitSec > 0);
  const elapsed = $derived(Math.max(0, (now - t.started) / 1000));
  const remaining = $derived(limited ? Math.max(0, t.limitSec - elapsed) : elapsed);
  const answered = $derived(t.answers.filter((a) => a !== null).length);
  const q = $derived(app.qmap.get(t.items[t.idx].id)!);
  const item = $derived(t.items[t.idx]);

  async function submit(auto: boolean) {
    if (done) return;
    done = true;
    const a = await finishTest(auto);
    done = !!a || !app.active;
    location.hash = a ? '#/result' : '#/';
  }

  onMount(() => {
    const id = setInterval(() => {
      now = Date.now();
      if (!done && t.limitSec > 0 && (now - t.started) / 1000 >= t.limitSec) void submit(true);
    }, 500);
    keepAwake(true);
    return () => { clearInterval(id); keepAwake(false); };
  });

  function pick(i: number) { t.answers[t.idx] = t.answers[t.idx] === i ? null : i; persistActive(); }
  function go(i: number) { t.idx = Math.max(0, Math.min(t.items.length - 1, i)); persistActive(); navOpen = false; window.scrollTo(0, 0); }
  function flag() { t.flags[t.idx] = !t.flags[t.idx]; persistActive(); }
  async function quit() {
    if (!(await confirmTwice({ title: 'Zrušiť test?', text: 'Test sa ukončí bez vyhodnotenia a odpovede sa zahodia.', again: 'Naozaj zahodiť rozbehnutý test?', yes: 'Áno, zrušiť test', danger: true }))) return;
    abandonTest();
    location.hash = '#/';
  }
  // druhé potvrdenie odovzdania
  async function handIn() {
    confirm = false;
    const left = t.items.length - answered;
    const ok = await confirmTwice({
      title: 'Odovzdať test?',
      text: left ? `Nezodpovedané otázky: ${left}. Budú sa rátať ako nesprávne.` : 'Všetky otázky sú zodpovedané. Po odovzdaní sa odpovede už nedajú meniť.',
      again: 'Naozaj odovzdať? Nedá sa to vrátiť.', yes: 'Áno, odovzdať'
    });
    if (ok) await submit(false);
  }
  const L = ['a', 'b', 'c', 'd'];
</script>

<div class="testbar">
  <div class="in">
    <span class="timer" class:low={limited && remaining < 300} class:crit={limited && remaining < 60} title={KIND_NAMES[t.kind ?? 'test']}>⏱ {fmtTime(remaining)}</span>
    <span class="muted small" style="margin-right:auto">{t.idx + 1}/{t.items.length} · zodpovedané {answered}</span>
    <button class="btn alt sm" onclick={() => (navOpen = !navOpen)}>☰ Prehľad</button>
    <button class="btn gold sm" onclick={() => (answered ? void handIn() : (confirm = true))}>Odovzdať</button>
  </div>
</div>

<div class="wrap">
  {#if navOpen}
    <div class="card">
      <div class="nav">
        {#each t.items as _, i}
          <button class:done={t.answers[i] !== null} class:cur={i === t.idx} class:flag={t.flags[i]} onclick={() => go(i)}>{i + 1}</button>
        {/each}
      </div>
      <p class="muted small" style="margin:8px 0 0">Modré = zodpovedané · ⚑ = označené na kontrolu</p>
      <div style="margin-top:8px"><button class="btn sm danger" onclick={quit}>Zrušiť test</button></div>
    </div>
  {/if}

  <div class="card" lang={q.lang}>
    <div class="row sp" style="margin-bottom:8px">
      <b>Otázka {t.idx + 1}</b>
      <button class="btn alt sm" onclick={flag}>{t.flags[t.idx] ? '⚑ Označená' : '⚐ Označiť'}</button>
    </div>
    {#if q.pid && app.bank?.passages[q.pid]}<div class="passage">{app.bank.passages[q.pid]}</div>{/if}
    <div class="qtext">{q.q}</div>
    {#each item.order as orig, i}
      <button class="opt" class:sel={t.answers[t.idx] === i} onclick={() => pick(i)}>
        <span class="l">{L[i]})</span><span>{q.opts[orig]}</span>
      </button>
    {/each}
  </div>

  <div class="row sp">
    <button class="btn alt" disabled={t.idx === 0} onclick={() => go(t.idx - 1)}>← Späť</button>
    {#if t.idx < t.items.length - 1}
      <button class="btn" onclick={() => go(t.idx + 1)}>Ďalej →</button>
    {:else}
      <button class="btn gold" onclick={() => (answered ? void handIn() : (confirm = true))}>Odovzdať test</button>
    {/if}
  </div>
</div>

{#if confirm}
  <div class="overlay">
    <div class="modal">
      <h2 style="margin-top:0">Ukončiť test?</h2>
      <p class="err">Nemáš ani jednu odpoveď, test sa nezapočíta.</p>
      <div class="row">
        <button class="btn" onclick={() => submit(false)}>Ukončiť bez hodnotenia</button>
        <button class="btn alt" onclick={() => (confirm = false)}>Pokračovať v teste</button>
      </div>
    </div>
  </div>
{/if}
