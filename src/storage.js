// localStorage only. Every read is validated; broken data is silently reset.
const KEYS = {
  lang: 'topik.v1.lang',
  stats: 'topik.v1.stats',
  wrong: 'topik.v1.wrong',
};

export const GOAL = 10;

const p2 = (n) => String(n).padStart(2, '0');
export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}
function yesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return dayKey(d);
}

function safeGet(key) {
  try {
    return window.localStorage.getItem(key);
  } catch (e) {
    return null;
  }
}
function safeSet(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch (e) {
    /* storage unavailable: keep running in memory */
  }
}
function safeRemove(key) {
  try {
    window.localStorage.removeItem(key);
  } catch (e) {
    /* ignore */
  }
}

function readJson(key, fallback, isValid) {
  const raw = safeGet(key);
  if (raw === null) return fallback;
  try {
    const value = JSON.parse(raw);
    if (isValid(value)) return value;
  } catch (e) {
    /* fall through */
  }
  safeRemove(key);
  return fallback;
}

export function loadLang() {
  const v = safeGet(KEYS.lang);
  return ['ko', 'en', 'ja', 'zh', 'vi'].includes(v) ? v : null;
}
export function saveLang(code) {
  safeSet(KEYS.lang, code);
}

const emptyStats = () => ({ day: dayKey(), solved: 0, correct: 0, streak: 0, last: '' });

function validStats(s) {
  return (
    s &&
    typeof s === 'object' &&
    typeof s.day === 'string' &&
    Number.isInteger(s.solved) &&
    s.solved >= 0 &&
    Number.isInteger(s.correct) &&
    s.correct >= 0 &&
    Number.isInteger(s.streak) &&
    s.streak >= 0 &&
    typeof s.last === 'string'
  );
}

// Roll over to a new day: today's counters restart at midnight (local time).
function rollover(s) {
  const today = dayKey();
  if (s.day === today) return s;
  return { day: today, solved: 0, correct: 0, streak: s.streak, last: s.last };
}

export function loadStats() {
  return rollover(readJson(KEYS.stats, emptyStats(), validStats));
}

// The streak shown on screen: still alive only if the last study day is today or yesterday.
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
  const next = {
    day: today,
    solved: base.solved + 1,
    correct: base.correct + (ok ? 1 : 0),
    streak,
    last: today,
  };
  safeSet(KEYS.stats, JSON.stringify(next));
  return next;
}

function validWrong(w) {
  if (!w || typeof w !== 'object' || Array.isArray(w)) return false;
  return Object.keys(w).every((k) => {
    const e = w[k];
    return (
      e &&
      typeof e === 'object' &&
      e.qid === k &&
      Number.isInteger(e.level) &&
      Number.isInteger(e.picked) &&
      typeof e.at === 'number'
    );
  });
}

export function loadWrong() {
  return readJson(KEYS.wrong, {}, validWrong);
}
export function saveWrong(map) {
  safeSet(KEYS.wrong, JSON.stringify(map));
}

export function resetAll() {
  Object.values(KEYS).forEach(safeRemove);
}
