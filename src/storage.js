// localStorage schema v2 (topik.v2.*) + one-time, non-destructive migration from v1 (topik.v1.* is never deleted).
// Every read is validated; a broken value only resets its own key. If storage is unavailable the app keeps running in memory.
import { dayKey, yesterdayKey } from './util.js';

const P = 'topik.v2.';
export const KEYS = {
  lang: `${P}lang`,
  stats: `${P}stats`,
  wrong: `${P}wrong`,
  steps: `${P}steps`,
  learn: `${P}learn`,
  vocab: `${P}vocab`,
  settings: `${P}settings`,
  meta: `${P}meta`,
};
const V1 = { lang: 'topik.v1.lang', stats: 'topik.v1.stats', wrong: 'topik.v1.wrong' };

export const LANG_CODES = ['ko', 'en', 'ja', 'zh', 'vi'];
export const GOALS = [5, 10, 20];
export const RATES = [0.8, 0.9, 1.0];

const status = { storageOk: true, corrupt: [] };
export function storageStatus() {
  return { storageOk: status.storageOk, corrupt: status.corrupt.slice() };
}

function lsGet(key) {
  try {
    return window.localStorage.getItem(key);
  } catch (e) {
    status.storageOk = false;
    return null;
  }
}
function lsSet(key, value) {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch (e) {
    status.storageOk = false;
    return false;
  }
}
function lsRemove(key) {
  try {
    window.localStorage.removeItem(key);
  } catch (e) {
    /* ignore */
  }
}

function probe() {
  try {
    const k = `${P}probe`;
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
  } catch (e) {
    status.storageOk = false;
  }
}

const isInt = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

function validLang(v) {
  return typeof v === 'string' && LANG_CODES.includes(v);
}
function validStats(s) {
  return (
    isObj(s) &&
    typeof s.day === 'string' &&
    DAY_RE.test(s.day) &&
    isInt(s.solved, 0, 1e6) &&
    isInt(s.correct, 0, 1e6) &&
    isInt(s.streak, 0, 1e5) &&
    typeof s.last === 'string' &&
    (s.last === '' || DAY_RE.test(s.last)) &&
    GOALS.includes(s.goal)
  );
}
function validWrong(w, isKnownQid) {
  if (!isObj(w)) return false;
  return Object.keys(w).every((k) => {
    const e = w[k];
    return (
      isObj(e) &&
      e.qid === k &&
      isInt(e.level, 1, 2) &&
      (// v4 adds the track; older records without it stay valid and are read from the bank.
        e.tier === undefined || e.tier === 'b' || e.tier === 'i' || e.tier === 'a') &&
      (e.area === 'read' || e.area === 'listen') &&
      typeof e.type === 'string' &&
      isInt(e.picked, 0, 3) &&
      typeof e.at === 'number' &&
      (e.reviewAt === null || typeof e.reviewAt === 'number') &&
      (!isKnownQid || isKnownQid(k))
    );
  });
}
function validSteps(s) {
  if (!isObj(s)) return false;
  return Object.keys(s).every((k) => {
    const e = s[k];
    return /^[a-z]+:\d{1,2}$/.test(k) && isObj(e) && isInt(e.seen, 0, 10) && isInt(e.quizBest, 0, 10) && typeof e.done === 'boolean' && typeof e.at === 'number';
  });
}
// How many cards of a step's 10-card pass were already judged (0-10), so a half-done step reopens where it stopped.
function validLearn(l) {
  if (!isObj(l)) return false;
  return Object.keys(l).every((k) => /^[a-z]+:\d{1,2}$/.test(k) && isInt(l[k], 0, 10));
}
function validVocab(v, isKnownWord) {
  if (!isObj(v)) return false;
  return Object.keys(v).every((k) => {
    const e = v[k];
    return isObj(e) && isInt(e.seen, 0, 1e4) && typeof e.known === 'boolean' && typeof e.last === 'number' && (!isKnownWord || isKnownWord(k));
  });
}
function validSettings(s) {
  return isObj(s) && GOALS.includes(s.goal) && RATES.includes(s.rate) && (s.showScript === 'after' || s.showScript === 'hidden');
}
function validMeta(m) {
  return isObj(m) && typeof m.v1Done === 'boolean' && typeof m.v1Failed === 'boolean';
}

function readJson(name, fallback, isValid) {
  const raw = lsGet(KEYS[name]);
  if (raw === null) return fallback;
  try {
    const value = JSON.parse(raw);
    if (isValid(value)) return value;
  } catch (e) {
    /* fall through */
  }
  lsRemove(KEYS[name]);
  status.corrupt.push(name);
  return fallback;
}

export const defaultStats = () => ({ day: dayKey(), solved: 0, correct: 0, streak: 0, last: '', goal: 10 });
export const defaultSettings = () => ({ goal: 10, rate: 0.9, showScript: 'after' });

// New day: today's counters restart at local midnight.
function rollover(s) {
  const today = dayKey();
  if (s.day === today) return s;
  return { day: today, solved: 0, correct: 0, streak: s.streak, last: s.last, goal: s.goal };
}

export function visibleStreak(s) {
  if (s.last === dayKey() || s.last === yesterdayKey()) return s.streak;
  return 0;
}

export function recordAnswer(stats, ok) {
  const base = rollover(stats);
  const today = dayKey();
  let streak = 1;
  if (base.last === today) streak = Math.max(1, base.streak);
  else if (base.last === yesterdayKey()) streak = base.streak + 1;
  return { day: today, solved: base.solved + 1, correct: base.correct + (ok ? 1 : 0), streak, last: today, goal: base.goal };
}

// Copy v1 lang/stats/wrong into v2 once. v1 keys are left untouched.
function migrateV1(db, isKnownQid) {
  const failed = { v: false };
  const readV1 = (key, ok) => {
    const raw = lsGet(key);
    if (raw === null) return undefined;
    try {
      const v = JSON.parse(raw);
      if (ok(v)) return v;
    } catch (e) {
      /* fall through */
    }
    failed.v = true;
    return undefined;
  };
  // v1 stored the language as a plain string (not JSON).
  const rawLang = lsGet(V1.lang);
  if (rawLang && LANG_CODES.includes(rawLang) && !db.hasLang) db.lang = rawLang;

  const s1 = readV1(
    V1.stats,
    (s) => isObj(s) && DAY_RE.test(String(s.day)) && isInt(s.solved, 0, 1e6) && isInt(s.correct, 0, 1e6) && isInt(s.streak, 0, 1e5) && typeof s.last === 'string'
  );
  if (s1 && !db.hasStats) {
    db.stats = rollover({ day: s1.day, solved: s1.solved, correct: s1.correct, streak: s1.streak, last: s1.last === '' || DAY_RE.test(s1.last) ? s1.last : '', goal: 10 });
  }

  const w1 = readV1(V1.wrong, (w) => isObj(w));
  if (w1 && !db.hasWrong) {
    const out = {};
    Object.keys(w1).forEach((k) => {
      const e = w1[k];
      if (isObj(e) && e.qid === k && isInt(e.picked, 0, 3) && typeof e.at === 'number' && isKnownQid(k)) {
        out[k] = { qid: k, level: e.level === 1 ? 1 : 2, area: 'read', type: '', picked: e.picked, at: e.at, reviewAt: null };
      }
    });
    db.wrong = out;
  }
  return failed.v;
}

// Load everything. `known` = { qid(id) -> {area,type}|undefined, word(id) -> bool }.
export function loadAll(known) {
  probe();
  const hasLangRaw = lsGet(KEYS.lang) !== null;
  const lang = readJson('lang', null, validLang);
  const statsRaw = readJson('stats', null, validStats);
  const wrongRaw = readJson('wrong', null, (w) => validWrong(w, known.qid));
  const db = {
    lang,
    hasLang: hasLangRaw && lang !== null,
    stats: statsRaw ? rollover(statsRaw) : defaultStats(),
    hasStats: statsRaw !== null,
    wrong: wrongRaw || {},
    hasWrong: wrongRaw !== null,
    steps: readJson('steps', {}, validSteps),
    learn: readJson('learn', {}, validLearn),
    vocab: readJson('vocab', {}, (v) => validVocab(v, known.word)),
    settings: readJson('settings', defaultSettings(), validSettings),
    meta: readJson('meta', null, validMeta),
  };

  let meta = db.meta;
  if (!meta || !meta.v1Done) {
    let failed = false;
    try {
      failed = migrateV1(db, known.qid);
    } catch (e) {
      failed = true;
    }
    // Fill type/area for migrated wrong entries from the question bank.
    Object.keys(db.wrong).forEach((k) => {
      const q = known.question(k);
      if (q) db.wrong[k] = { ...db.wrong[k], area: q.area, type: q.type };
    });
    meta = { v1Done: true, v1Failed: failed };
    lsSet(KEYS.meta, JSON.stringify(meta));
    lsSet(KEYS.stats, JSON.stringify(db.stats));
    lsSet(KEYS.wrong, JSON.stringify(db.wrong));
    if (db.lang) lsSet(KEYS.lang, JSON.stringify(db.lang));
  }
  db.meta = meta;
  return db;
}

export function save(name, value) {
  return lsSet(KEYS[name], JSON.stringify(value));
}

// Remove only v2 keys (learning records). v1 keys are never touched.
export function resetV2() {
  Object.values(KEYS).forEach(lsRemove);
  // Mark v1 as already handled so a reset does not pull the old v1 records back in.
  lsSet(KEYS.meta, JSON.stringify({ v1Done: true, v1Failed: false }));
}
