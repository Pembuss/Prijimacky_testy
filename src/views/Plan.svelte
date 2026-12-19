<script lang="ts">
  import { buildIcs } from '../lib/export';
  import { loadPlan, planKey } from '../lib/dash';
  import { userKey } from '../lib/state.svelte';
  const saved = loadPlan(userKey());
  let savedMsg = $state(false);
  let days = $state<number[]>(saved.days ?? [0, 2, 4]);
  let time = $state<string>(saved.time ?? '16:00');
  let minutes = $state<number>(saved.minutes ?? 30);
  let until = $state<string>(saved.until ?? '');
  let alarm = $state<number>(saved.alarm ?? 10);
  const names = ['Po', 'Ut', 'St', 'Št', 'Pi', 'So', 'Ne'];
  const toggle = (d: number) => (days = days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort());
  const weekly = $derived(days.length * minutes);

  $effect(() => { void [days, time, minutes, until, alarm]; savedMsg = false; });
  function save() {
    localStorage.setItem(planKey(userKey()), JSON.stringify({ days, time, minutes, until, alarm, at: Date.now() }));
    savedMsg = true;
  }
  function download() {
    save();
    const ics = buildIcs({ days, time, minutes, until: until || undefined, title: 'Prijímačky – učenie', alarmMin: alarm });
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'prijimacky-ucenie.ics'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
</script>

<div class="wrap">
  <h1>Plán učenia a pripomienky</h1>
  <p class="muted">Vyber dni a čas. Stiahne sa kalendárový súbor (.ics) s opakovanou udalosťou a upozornením. Otvor ho v telefóne a pridaj do kalendára.</p>
  <div class="card">
    <label for="x">Dni v týždni</label>
    <div class="row">{#each names as n, i}<button class="btn sm" class:alt={!days.includes(i)} onclick={() => toggle(i)}>{n}</button>{/each}</div>
    <div class="row" style="margin-top:6px">
      <div style="flex:1;min-width:120px"><label for="t">Čas</label><input id="t" type="time" bind:value={time} style="width:100%;padding:11px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:var(--text)" /></div>
      <div style="flex:1;min-width:120px"><label for="m">Dĺžka</label><select id="m" bind:value={minutes}><option value={20}>20 min</option><option value={30}>30 min</option><option value={45}>45 min</option><option value={60}>60 min</option><option value={90}>90 min</option></select></div>
      <div style="flex:1;min-width:120px"><label for="a">Upozornenie</label><select id="a" bind:value={alarm}><option value={0}>V čase udalosti</option><option value={10}>10 min pred</option><option value={30}>30 min pred</option></select></div>
    </div>
    <label for="u">Do dátumu (napr. deň prijímačiek, voliteľné)</label>
    <input id="u" type="date" bind:value={until} style="width:100%;padding:11px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:var(--text)" />
    <p class="muted small">Spolu {weekly} min týždenne{weekly >= 120 ? '' : ' (odporúčanie: aspoň 2 hodiny týždenne)'}.</p>
    <div class="row">
      <button class="btn" disabled={!days.length} onclick={save}>Uložiť plán</button>
      <button class="btn alt" disabled={!days.length} onclick={download}>📅 Stiahnuť pripomienky (.ics)</button>
    </div>
    {#if savedMsg}<div class="okmsg">✓ Plán je uložený v tomto zariadení.</div>{/if}
  </div>
  <div class="card muted small">
    <b>Tip na týždeň:</b> jeden 60-minútový test v týždni, dvakrát tréning slabej oblasti a jedno opakovanie chýb.
  </div>
</div>
