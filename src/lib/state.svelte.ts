import * as api from './api';
import { buildArea, buildFromIds, buildTest, catAccuracy, score, weakWeights, wrongIds } from './test';
import type { ActiveTest, Attempt, Bank, Cat, Kind, Profile, Q } from './types';

export const app = $state({
  ready: false,
  error: '',
  bank: null as Bank | null,
  qmap: new Map<string, Q>(),
  profile: null as Profile | null,
  active: null as ActiveTest | null,
  lastAttempt: null as Attempt | null,
  syncWarn: false
});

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
      const { data } = await api.sb.auth.getSession();
      if (data.session) app.profile = await api.loadProfile().catch(() => null);
      api.sb.auth.onAuthStateChange(async (ev) => {
        if (ev === 'SIGNED_OUT') app.profile = null;
      });
      await api.flushPending();
    }
    const a = api.activeStore.get();
    if (a && a.userKey === userKey()) app.active = a;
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
    return 'Účet nemá profil. Kontaktuj administrátora.';
  }
  const a = api.activeStore.get();
  app.active = a && a.userKey === userKey() ? a : null;
  void api.flushPending();
  return null;
}

export async function logout() {
  await api.signOut();
  app.profile = null;
  app.active = null;
}

function begin(kind: Kind, items: ActiveTest['items'], mode: number, area: Cat | null = null) {
  const t: ActiveTest = {
    kind, area, mode, items, answers: items.map(() => null), flags: items.map(() => false), idx: 0,
    started: Date.now(), limitSec: mode * 60, userKey: userKey()
  };
  app.active = t;
  api.activeStore.set(t);
}

/** Klasický časovaný test; weak = viac otázok zo slabých oblastí. */
export async function startTest(mode: number, weak = false) {
  const seen = await api.seenQuestionIds().catch(() => new Set<string>());
  let weights;
  if (weak) weights = weakWeights(catAccuracy(await api.listMyAttempts().catch(() => [])));
  begin(weak ? 'weak' : 'test', buildTest(app.bank!, mode, seen, weights), mode);
}

/** Cvičenie z jednej oblasti, bez časového limitu. */
export async function startArea(area: Cat, count: number) {
  const seen = await api.seenQuestionIds().catch(() => new Set<string>());
  begin('area', buildArea(app.bank!, area, count, seen), 0, area);
}

/** Počet otázok, ktoré používateľ naposledy zodpovedal zle. */
export async function mistakeCount(): Promise<number> {
  const at = await api.recentAttemptsFull().catch(() => []);
  return wrongIds(app.qmap, at).length;
}

export async function startMistakes(count: number): Promise<boolean> {
  const at = await api.recentAttemptsFull().catch(() => []);
  const ids = wrongIds(app.qmap, at);
  if (!ids.length) return false;
  begin('mistakes', buildFromIds(app.bank!, ids, count), 0);
  return true;
}

export function persistActive() {
  if (app.active) api.activeStore.set($state.snapshot(app.active) as ActiveTest);
}

export async function finishTest(auto: boolean): Promise<Attempt | null> {
  const t = app.active;
  if (!t) return null;
  const now = Date.now();
  const elapsed = t.limitSec ? Math.min(t.limitSec, Math.round((now - t.started) / 1000)) : Math.round((now - t.started) / 1000);
  const s = score(app.qmap, t.items, t.answers);
  const attempt: Attempt = {
    id: crypto.randomUUID(),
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
  try {
    await api.saveAttempt(attempt);
    app.syncWarn = false;
  } catch {
    app.syncWarn = true; // uložené vo fronte, odošle sa neskôr
  }
  return attempt;
}

export function abandonTest() {
  api.activeStore.clear();
  app.active = null;
}
