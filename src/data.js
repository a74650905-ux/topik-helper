// Content loaders: 600 words (6 courses x 10 steps x 10 words) and the exam bank.
//
// v4 runs three tracks instead of TOPIK I / TOPIK II:
//   b = 초급 (TOPIK I, 1~2급)        listening 1-30  reading 31-70   (70 items)
//   i = 중급 (TOPIK II, 3~4급)       listening 1-50  reading 51-100  (100 items)
//   a = 고급 (TOPIK II, 5~6급)       listening 1-50  reading 51-100  (100 items)
// `no` is the item number inside the track, so a full run keeps the real exam order.
import baseDaily from './data/vocab-base-daily.txt?raw';
import baseSchool from './data/vocab-base-school.txt?raw';
import baseWork from './data/vocab-base-work.txt?raw';
import baseTravel from './data/vocab-base-travel.txt?raw';
import baseHealth from './data/vocab-base-health.txt?raw';
import newDaily from './data/vocab-daily.txt?raw';
import newPeople from './data/vocab-people.txt?raw';
import newSchool from './data/vocab-school.txt?raw';
import newWork from './data/vocab-work.txt?raw';
import newTravel from './data/vocab-travel.txt?raw';
import newHealth from './data/vocab-health.txt?raw';
import qV1 from './data/q-v1.json';
import qReading1 from './data/q-reading-1.json';
import qReading2 from './data/q-reading-2.json';
import qListening from './data/q-listening.json';
import { NEW_BANK } from './data/exam/index.js';
import { pad2 } from './util.js';

/* ---------------- vocabulary ---------------- */
export const COURSES = [
  { id: 'daily', level: 1 },
  { id: 'people', level: 1 },
  { id: 'school', level: 1 },
  { id: 'work', level: 2 },
  { id: 'travel', level: 2 },
  { id: 'health', level: 2 },
];
export const STEPS_PER_COURSE = 10;
export const WORDS_PER_STEP = 10;

const SOURCES = {
  daily: [baseDaily, newDaily],
  people: [newPeople],
  school: [baseSchool, newSchool],
  work: [baseWork, newWork],
  travel: [baseTravel, newTravel],
  health: [baseHealth, newHealth],
};

function parseWords(course, level, texts) {
  const lines = texts
    .join('\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  return lines.map((line, i) => {
    const f = line.split('|');
    const step = Math.floor(i / WORDS_PER_STEP) + 1;
    const seq = (i % WORDS_PER_STEP) + 1;
    return {
      id: `${course}-${pad2(step)}-${pad2(seq)}`,
      course,
      step,
      level,
      ko: f[0],
      rom: f[1],
      pos: f[2],
      mean: { ko: f[3], en: f[4], ja: f[5], zh: f[6], vi: f[7] },
      ex: f[8],
    };
  });
}

export const WORDS = COURSES.flatMap((c) => parseWords(c.id, c.level, SOURCES[c.id]));
export const WORD_BY_ID = Object.fromEntries(WORDS.map((w) => [w.id, w]));
const BY_STEP = {};
WORDS.forEach((w) => {
  const k = `${w.course}:${w.step}`;
  (BY_STEP[k] = BY_STEP[k] || []).push(w);
});
export function stepWords(course, step) {
  return BY_STEP[`${course}:${step}`] || [];
}

/* ---------------- questions ---------------- */
export const READ_TYPES = [
  { code: 'vocab_blank', instr: '( )에 알맞은 말을 고르십시오.' },
  { code: 'grammar_blank', instr: '( )에 알맞은 것을 고르십시오.' },
  { code: 'synonym', instr: '밑줄 친 부분과 의미가 비슷한 것을 고르십시오.' },
  { code: 'antonym', instr: '밑줄 친 부분과 반대되는 것을 고르십시오.' },
  { code: 'topic', instr: '다음 글의 화제로 알맞은 것을 고르십시오.' },
  { code: 'main_idea', instr: '글쓴이의 중심 생각을 고르십시오.' },
  { code: 'detail_match', instr: '다음 글의 내용과 같은 것을 고르십시오.' },
  { code: 'order', instr: '(가)~(다)를 순서대로 바르게 배열한 것을 고르십시오.' },
  { code: 'insert', instr: '주어진 문장이 들어가기에 알맞은 곳을 고르십시오.' },
  { code: 'attitude', instr: '밑줄 친 부분에 나타난 인물의 심정으로 알맞은 것을 고르십시오.' },
  { code: 'practical', instr: '다음 안내문/광고/도표의 내용과 같은 것을 고르십시오.' },
  { code: 'long_set', instr: '' },
];
export const LISTEN_TYPES = ['l_place_infer', 'l_next_line', 'l_next_action', 'l_detail_match', 'l_main_idea', 'l_situation'];
export const READ_INSTR = Object.fromEntries(READ_TYPES.map((t) => [t.code, t.instr]));

// Tracks: exam = which TOPIK paper the item comes from, minutes = the real section time.
export const TIERS = [
  { id: 'b', exam: 1, listenMin: 40, readMin: 60 },
  { id: 'i', exam: 2, listenMin: 60, readMin: 70 },
  { id: 'a', exam: 2, listenMin: 60, readMin: 70 },
];
export const TIER_IDS = TIERS.map((t) => t.id);
export function tierOf(id) {
  return TIERS.find((t) => t.id === id) || null;
}

function normalizeLegacy(raw, area, prefix) {
  const counters = {};
  return raw.map((q) => {
    if (q.id) return { ...q, area };
    const type = area === 'listen' ? `l_${q.type}` : q.type;
    counters[type] = (counters[type] || 0) + 1;
    return {
      ...q,
      id: `${prefix}-${type}-${pad2(counters[type])}`,
      type,
      area,
    };
  });
}

// The legacy bank (101 items) already carries tier/area/no from tools/reclassify-legacy.py.
const LEGACY = [
  ...normalizeLegacy(qV1, 'read', 'v1'),
  ...normalizeLegacy(qReading1, 'read', 'r'),
  ...normalizeLegacy(qReading2, 'read', 'r'),
  ...normalizeLegacy(qListening, 'listen', 'l'),
];

export const QUESTIONS = [...LEGACY, ...NEW_BANK].map((q) => ({
  ...q,
  // Listening items are stored with the short type in the JSON (place_infer) and carry the
  // l_ prefix everywhere in the app, so both the old bank and the new files behave the same.
  type: q.area === 'listen' && !String(q.type).startsWith('l_') ? `l_${q.type}` : q.type,
  setId: q.setId || '',
  body: q.body || '',
  prompt: q.prompt || '',
  lines: q.lines || null,
  stem: q.stem || '',
}));
export const QUESTION_BY_ID = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

// Every item of a track, in real exam order (listening first, then reading).
export function tierPool(tier, area) {
  return TIER_IDS.includes(tier)
    ? QUESTIONS.filter((q) => q.tier === tier && (area ? q.area === area : true)).sort((a, b) => a.no - b.no)
    : [];
}

export function tierCounts(tier) {
  const pool = tierPool(tier);
  const listen = pool.filter((q) => q.area === 'listen').length;
  const read = pool.filter((q) => q.area === 'read').length;
  return { listen, read, total: listen + read };
}

// Type practice: same type, narrowed to a track when one is given.
export function typePool(code, tier) {
  return QUESTIONS.filter((q) => q.type === code && (!tier || q.tier === tier)).sort((a, b) => a.no - b.no);
}
