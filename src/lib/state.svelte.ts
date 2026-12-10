import * as api from './api';
import { answeredMap, buildArea, buildFromIds, buildTest, catAccuracy, score, weakWeights, wrongIds } from './test';
import type { ActiveTest, Attempt, Bank, Cat, Kind, Profile, Q } from './types';

export const app = $state({
  ready: false,
  error: '',
  bank: null as Bank | null,
  qmap: new Map<string, Q>(),
  profile: null as Profile | null,
  active: null as ActiveTest | null,
  lastAttempt: null as Attempt | null,
  syncWarn: false,
  notice: '',
  online: navigator.onLine,
  synced: 0 // zvýši sa po odoslaní čakajúcich výsledkov, obrazovky sa podľa toho obnovia
});

/** Pošle na server všetko, čo vzniklo bez internetu. */
export async function sync() {
  const sent = await api.flushPending().catch(() => 0);
  if (!(await api.pendingCount().catch(() => 1))) app.syncWarn = false;
  if (sent) app.synced++;
}

function watchConnection() {
  const net = () => { app.online = navigator.onLine; if (app.online) void sync(); };
  addEventListener('online', net);
  addEventListener('offline', net);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') net(); });
  // signál „online“ nemusí prísť (napr. wifi bez internetu), preto skúšame aj pravidelne
  setInterval(() => void sync(), 60_000);
}

/** Obnoví rozbehnutý test z telefónu; otázky, ktoré banka medzitým vyradila, z neho vypustí. */
function restoreActive(): ActiveTest | null {
  const a = api.activeStore.get();
  if (!a || a.userKey !== userKey()) return null;
  const keep = (a.items ?? []).map((it, i) => (app.qmap.has(it.id) ? i : -1)).filter((i) => i >= 0);
  if (!keep.length) { api.activeStore.clear(); return null; }
  if (keep.length === a.items.length) return a;
  const fixed = { ...a, items: keep.map((i) => a.items[i]), answers: keep.map((i) => a.answers[i]), flags: keep.map((i) => a.flags[i]), idx: Math.min(a.idx, keep.length - 1) };
  api.activeStore.set(fixed);
  return fixed;
}

/** Test v tomto okne už neplatí, ak ho iná karta odovzdala, zrušila alebo začala nový. */
function staleActive(): boolean {
  const t = app.active;
  if (!t || api.activeStore.get()?.started === t.started) return false;
  app.active = restoreActive();
  return true;
}

export async function loadBank() {
  const res = await fetch('./questions.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error('Banka otázok sa nepodarila načítať.');
  const bank = (await res.json()) as Bank;
  app.bank = bank;
  app.qmap = new Map(bank.questions.map((q) => [q.id, q]));
}

export async function init() {
  try {
    await loadBank();
    if (api.sb) {
      app.profile = await api.restoreProfile();
      api.sb.auth.onAuthStateChange(async (ev) => {
        if (ev === 'SIGNED_OUT') { api.forgetProfile(); app.profile = null; }
      });
      watchConnection();
      void sync();
      // požiada prehliadač, aby uložené údaje nemazal pri nedostatku miesta
      void navigator.storage?.persist?.().catch(() => {});
    }
    app.active = restoreActive();
    addEventListener('storage', (e) => { if (e.key === 'pm_active') staleActive(); });
  } catch (e) {
    app.error = (e as Error).message;
  } finally {
    app.ready = true;
  }
}

export const userKey = () => app.profile?.id ?? 'local';
export const isAdmin = () => app.profile?.role === 'admin';
export const needsLogin = () => api.configured && !app.profile;

export async function login(username: string, password: string): Promise<string | null> {
  const err = await api.signIn(username, password);
  if (err) return err;
  try {
    app.profile = await api.loadProfile();
  } catch {
    return 'Prihlásenie sa nedokončilo. Skús znova; ak to nepomôže, napíš administrátorovi.';
  }
  app.active = restoreActive();
  void sync();
  void api.myHistory().catch(() => {}); // hneď po prihlásení si stiahneme kópiu histórie na offline
  return null;
}

export async function logout() {
  await api.signOut();
  app.profile = null;
  app.active = null;
  app.lastAttempt = null;
  app.notice = '';
}

function begin(kind: Kind, items: ActiveTest['items'], mode: number, area: Cat | null = null) {
  const t: ActiveTest = {
    kind, area, mode, items, answers: items.map(() => null), flags: items.map(() => false), idx: 0,
    started: Date.now(), limitSec: mode * 60, userKey: userKey()
  };
  app.active = t;
  app.notice = '';
  api.activeStore.set(t);
}

const history = () => api.myHistory().catch(() => []);

/** Klasický časovaný test; weak = viac otázok zo slabých oblastí. */
export async function startTest(mode: number, weak = false) {
  const hist = answeredMap(app.qmap, await history());
  let weights;
  if (weak) weights = weakWeights(catAccuracy(await api.listMyAttempts().catch(() => [])));
  begin(weak ? 'weak' : 'test', buildTest(app.bank!, mode, hist, weights), mode);
}

/** Cvičenie z jednej oblasti, bez časového limitu. */
export async function startArea(area: Cat, count: number) {
  const hist = answeredMap(app.qmap, await history());
  begin('area', buildArea(app.bank!, area, count, hist), 0, area);
}

export async function startMistakes(count: number): Promise<boolean> {
  const ids = wrongIds(app.qmap, await history());
  if (!ids.length) return false;
  begin('mistakes', buildFromIds(app.bank!, ids, count), 0);
  return true;
}

export function persistActive() {
  if (app.active && !staleActive()) api.activeStore.set($state.snapshot(app.active) as ActiveTest);
}

export async function finishTest(auto: boolean): Promise<Attempt | null> {
  if (staleActive()) return null;
  const t = app.active;
  if (!t) return null;
  if (t.answers.every((a) => a === null)) {
    abandonTest();
    app.notice = 'Test bez jedinej odpovede sa nezapočítal.';
    return null;
  }
  const now = Date.now();
  const elapsed = t.limitSec ? Math.min(t.limitSec, Math.round((now - t.started) / 1000)) : Math.round((now - t.started) / 1000);
  const s = score(app.qmap, t.items, t.answers);
  const attempt: Attempt = {
    id: crypto.randomUUID(),
    user_id: app.profile?.id,
    kind: t.kind ?? 'test',
    area: t.area ?? null,
    mode: t.mode,
    started_at: new Date(t.started).toISOString(),
    finished_at: new Date(now).toISOString(),
    duration_sec: elapsed,
    time_limit_sec: t.limitSec,
    score: s.score,
    max_score: s.max,
    auto_submitted: auto,
    cat_scores: s.cats,
    items: $state.snapshot(t.items) as Attempt['items'],
    answers: $state.snapshot(t.answers) as Attempt['answers']
  };
  api.activeStore.clear();
  app.active = null;
  app.lastAttempt = attempt;
  // neodosielame „v popredí“: výsledok sa ukáže hneď, prenos beží na pozadí
  app.syncWarn = false;
  void api.saveAttempt(attempt).catch(() => (app.syncWarn = true));
  return attempt;
}

export function abandonTest() {
  if (staleActive()) return;
  api.activeStore.clear();
  app.active = null;
}
