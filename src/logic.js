// Learning-state and session logic (pure functions).
import { COURSES, STEPS_PER_COURSE, WORDS, stepWords, QUESTIONS, QUESTION_BY_ID, poolFor } from './data.js';
import { hashStr, rng, shuffle } from './util.js';

export const PASS_SCORE = 8; // Step check quiz: 8/10 or more completes the cell.

export const MODES = [
  { id: 'I-read', level: 1, area: 'read', n: 20, minutes: 30, realQ: 40, realMin: 60 },
  { id: 'I-listen', level: 1, area: 'listen', n: 10, minutes: 13, realQ: 30, realMin: 40 },
  { id: 'II-read', level: 2, area: 'read', n: 20, minutes: 28, realQ: 50, realMin: 70 },
  { id: 'II-listen', level: 2, area: 'listen', n: 10, minutes: 12, realQ: 50, realMin: 60 },
];

/* ---------------- steps ---------------- */
export function stepKey(course, step) {
  return `${course}:${step}`;
}

// kind: new / learning / ready (all 10 words viewed, quiz pending) / done
export function stepState(db, course, step) {
  const rec = db.steps[stepKey(course, step)];
  const words = stepWords(course, step);
  const seen = words.filter((w) => db.vocab[w.id] && db.vocab[w.id].seen > 0).length;
  if (rec && rec.done) return { kind: 'done', seen: 10, best: rec.quizBest };
  if (seen >= words.length && words.length > 0) return { kind: 'ready', seen, best: rec ? rec.quizBest : 0 };
  if (seen > 0) return { kind: 'learning', seen, best: rec ? rec.quizBest : 0 };
  return { kind: 'new', seen: 0, best: rec ? rec.quizBest : 0 };
}

// Cards already judged in this step's pass (0-10). Stored per step so a half-done step reopens where it stopped.
export function learnPos(db, course, step) {
  const n = db.learn ? db.learn[stepKey(course, step)] : 0;
  return Number.isInteger(n) && n > 0 ? Math.min(n, 10) : 0;
}

// Card index (0-based) a learn session should open on.
// A step still in progress resumes after the last judged card; a finished step (stamp earned)
// is reviewed from card 1 again.
export function resumeIndex(db, course, step) {
  const pos = learnPos(db, course, step);
  if (pos <= 0 || pos >= 10) return 0;
  if (stepState(db, course, step).kind === 'done') return 0;
  return pos;
}

export function courseDoneCount(db, course) {
  let n = 0;
  for (let s = 1; s <= STEPS_PER_COURSE; s += 1) if (stepState(db, course, s).kind === 'done') n += 1;
  return n;
}

export function totalDone(db) {
  return COURSES.reduce((n, c) => n + courseDoneCount(db, c.id), 0);
}

// Recommended next step: the step you touched last (if unfinished), otherwise the next unfinished one.
export function nextStep(db) {
  let lastAt = -1;
  let last = null;
  Object.keys(db.vocab).forEach((id) => {
    const e = db.vocab[id];
    const w = WORDS.find((x) => x.id === id);
    if (w && e.last > lastAt) {
      lastAt = e.last;
      last = { course: w.course, step: w.step };
    }
  });
  Object.keys(db.steps).forEach((k) => {
    const e = db.steps[k];
    if (e.at > lastAt) {
      const [course, step] = k.split(':');
      lastAt = e.at;
      last = { course, step: Number(step) };
    }
  });
  const isDone = (c, s) => stepState(db, c, s).kind === 'done';
  if (last && !isDone(last.course, last.step)) return last;
  const startCourse = last ? COURSES.findIndex((c) => c.id === last.course) : 0;
  const startStep = last ? last.step + 1 : 1;
  for (let ci = 0; ci < COURSES.length; ci += 1) {
    const c = COURSES[(startCourse + ci) % COURSES.length];
    for (let s = ci === 0 ? startStep : 1; s <= STEPS_PER_COURSE; s += 1) {
      if (!isDone(c.id, s)) return { course: c.id, step: s };
    }
  }
  for (let ci = 0; ci < COURSES.length; ci += 1) {
    for (let s = 1; s <= STEPS_PER_COURSE; s += 1) {
      if (!isDone(COURSES[ci].id, s)) return { course: COURSES[ci].id, step: s };
    }
  }
  return null;
}

/* ---------------- step check quiz (choose the meaning) ---------------- */
export function meaningOf(word, lang) {
  return word.mean[lang] || word.mean.ko;
}

export function buildStepQuiz(course, step, lang, seed) {
  const words = stepWords(course, step);
  const pool = WORDS.filter((w) => w.course === course);
  return words.map((w) => {
    const rand = rng(seed ^ hashStr(w.id));
    const correct = meaningOf(w, lang);
    const others = shuffle(
      pool.filter((x) => x.id !== w.id && meaningOf(x, lang) !== correct),
      rand
    );
    const samePos = others.filter((x) => x.pos === w.pos);
    const picks = [];
    const seen = new Set([correct]);
    [...samePos, ...others].forEach((x) => {
      const m = meaningOf(x, lang);
      if (picks.length < 3 && !seen.has(m)) {
        seen.add(m);
        picks.push(m);
      }
    });
    const opts = shuffle([correct, ...picks], rand);
    return { wordId: w.id, opts, ans: opts.indexOf(correct) };
  });
}

/* ---------------- exam sessions ---------------- */
function permFor(q, seed) {
  if (q.type === 'insert') return [0, 1, 2, 3]; // options are tied to the marks in the passage
  return shuffle([0, 1, 2, 3], rng(seed ^ hashStr(q.id)));
}

function toUnits(list) {
  const units = [];
  const used = {};
  list.forEach((q) => {
    if (q.setId) {
      if (used[q.setId]) return;
      used[q.setId] = true;
      units.push(list.filter((x) => x.setId === q.setId));
    } else {
      units.push([q]);
    }
  });
  return units;
}

// kind: 'exam' (mode) | 'type' (single type) | 'wrong' (explicit list)
export function buildSession({ kind, mode, type, list, wrong, seed }) {
  let pool = [];
  let n = 0;
  let level = 1;
  let area = 'read';
  if (kind === 'exam') {
    const m = MODES.find((x) => x.id === mode);
    level = m.level;
    area = m.area;
    n = m.n;
    pool = poolFor(area, level);
  } else if (kind === 'type') {
    pool = QUESTIONS.filter((q) => q.type === type);
    area = pool.length ? pool[0].area : 'read';
    level = pool.some((q) => q.levels.includes(1)) ? 1 : 2;
    n = Math.min(10, pool.length);
  } else {
    pool = list;
    n = list.length;
    area = list.length ? list[0].area : 'read';
    level = list.length && list.every((q) => q.levels.includes(1)) ? 1 : 2;
  }
  let chosen = pool;
  if (kind !== 'wrong') {
    const rand = rng(seed);
    const units = shuffle(toUnits(pool), rand);
    // Questions you missed before come first (stable sort keeps the shuffled order inside each group).
    const flagged = units.map((u, i) => ({ u, i, w: u.some((q) => wrong[q.id]) ? 0 : 1 }));
    flagged.sort((a, b) => a.w - b.w || a.i - b.i);
    chosen = [];
    for (let i = 0; i < flagged.length && chosen.length < n; i += 1) chosen.push(...flagged[i].u);
  }
  return {
    kind,
    mode: mode || null,
    type: type || null,
    area,
    level,
    seed,
    items: chosen.map((q) => ({ qid: q.id, perm: permFor(q, seed) })),
    idx: 0,
    picked: null,
    done: false,
    answers: [],
    plays: {},
    startedAt: Date.now(),
  };
}

export function displayOptions(q, item) {
  return item.perm.map((i) => q.opts[i]);
}

export function displayAnswer(q, item) {
  return item.perm.indexOf(q.ans);
}

export function questionOf(item) {
  return QUESTION_BY_ID[item.qid];
}

export function typeStats(answers) {
  const out = {};
  answers.forEach((a) => {
    const q = QUESTION_BY_ID[a.qid];
    if (!q) return;
    const o = out[q.type] || { total: 0, ok: 0 };
    o.total += 1;
    if (a.ok) o.ok += 1;
    out[q.type] = o;
  });
  return out;
}
