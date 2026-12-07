export type Cat = 'sj' | 'bio' | 'real' | 'en' | 'sci' | 'mat' | 'civ';

export interface Q {
  id: string;
  cat: Cat;
  sub?: string;
  lang: 'sk' | 'en';
  diff: 1 | 2 | 3;
  pid?: string;
  q: string;
  opts: string[];
  a: number;
  why: string;
  grp?: string; // otázky z jednej skupiny sa v teste neobjavia spolu
  ver?: string; // stav overenia z auditu
}

export interface Bank {
  meta?: { version: string; count: number };
  passages: Record<string, string>;
  questions: Q[];
}

/** Jedna otázka v teste: order[i] = index pôvodnej možnosti zobrazenej na pozícii i */
export interface TestItem {
  id: string;
  order: number[];
}

export type CatScores = Partial<Record<Cat, [number, number]>>;

export type Kind = 'test' | 'area' | 'mistakes' | 'weak';
export const KIND_NAMES: Record<Kind, string> = { test: 'Test', area: 'Tréning oblasti', mistakes: 'Opakovanie chýb', weak: 'Test na slabé oblasti' };

export interface Attempt {
  id: string;
  kind?: Kind;
  area?: Cat | null;
  user_id?: string;
  username?: string;
  display_name?: string | null;
  mode: number; // minúty: 10, 15, 20, 30, 40, 60
  started_at: string;
  finished_at: string;
  duration_sec: number;
  time_limit_sec: number;
  score: number;
  max_score: number;
  auto_submitted: boolean;
  excluded?: boolean; // vyradený adminom zo štatistiky
  cat_scores: CatScores;
  items?: TestItem[];
  answers?: (number | null)[]; // zobrazený index, null = nezodpovedané
}

export interface ActiveTest {
  kind?: Kind;
  area?: Cat | null;
  mode: number; // 0 = tréning bez časového limitu
  items: TestItem[];
  answers: (number | null)[];
  flags: boolean[];
  idx: number;
  started: number; // epoch ms
  limitSec: number; // 0 = bez limitu
  userKey: string;
}

export interface Profile {
  id: string;
  username: string;
  display_name: string | null;
  role: 'user' | 'admin';
  created_at?: string;
}

export const CAT_NAMES: Record<Cat, string> = {
  sj: 'Slovenský jazyk a literatúra',
  bio: 'Biológia',
  real: 'Slovenské reálie',
  en: 'English (grammar & reading)',
  sci: 'Geografia, chémia, fyzika',
  mat: 'Mathematics',
  civ: 'Občianska náuka a všeobecné znalosti'
};

/** Poradie a váhy podľa predlohy (spolu 70) */
export const CAT_ORDER: Cat[] = ['sj', 'bio', 'real', 'en', 'sci', 'mat', 'civ'];
export const CAT_WEIGHTS: Record<Cat, number> = { sj: 20, bio: 5, real: 5, en: 20, sci: 10, mat: 5, civ: 5 };
export const MODES = [10, 15, 20, 30, 40, 60] as const;
export const FULL_Q = 70;
export const FULL_MIN = 60;
