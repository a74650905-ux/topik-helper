// Content loaders: 600 words (6 courses x 10 steps x 10 words) and the question bank (reading + listening).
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
  { code: 'vocab_blank', instr: '( )에 알맞은 말을 고르십시오.', levels: [1, 2] },
  { code: 'grammar_blank', instr: '( )에 알맞은 것을 고르십시오.', levels: [1, 2] },
  { code: 'synonym', instr: '밑줄 친 부분과 의미가 비슷한 것을 고르십시오.', levels: [1, 2] },
  { code: 'antonym', instr: '밑줄 친 부분과 반대되는 것을 고르십시오.', levels: [2] },
  { code: 'topic', instr: '다음 글의 화제로 알맞은 것을 고르십시오.', levels: [2] },
  { code: 'main_idea', instr: '글쓴이의 중심 생각을 고르십시오.', levels: [2] },
  { code: 'detail_match', instr: '다음 글의 내용과 같은 것을 고르십시오.', levels: [1, 2] },
  { code: 'order', instr: '(가)~(다)를 순서대로 바르게 배열한 것을 고르십시오.', levels: [1, 2] },
  { code: 'insert', instr: '주어진 문장이 들어가기에 알맞은 곳을 고르십시오.', levels: [2] },
  { code: 'attitude', instr: '밑줄 친 부분에 나타난 인물의 심정으로 알맞은 것을 고르십시오.', levels: [2] },
  { code: 'practical', instr: '다음 안내문/광고/도표의 내용과 같은 것을 고르십시오.', levels: [1, 2] },
  { code: 'long_set', instr: '', levels: [2] },
];
export const LISTEN_TYPES = ['l_place_infer', 'l_next_line', 'l_next_action', 'l_detail_match', 'l_main_idea', 'l_situation'];
export const READ_INSTR = Object.fromEntries(READ_TYPES.map((t) => [t.code, t.instr]));

function normalize(raw, area, prefix) {
  const counters = {};
  return raw.map((q) => {
    if (q.id) return { ...q, area, levels: q.levels, setId: q.setId || '', prompt: q.prompt || '' };
    const type = area === 'listen' ? `l_${q.type}` : q.type;
    counters[type] = (counters[type] || 0) + 1;
    return {
      id: `${prefix}-${type}-${pad2(counters[type])}`,
      area,
      type,
      levels: q.levels,
      setId: q.setId || '',
      body: q.body || '',
      prompt: q.prompt || '',
      lines: q.lines || null,
      stem: q.stem || '',
      opts: q.opts,
      ans: q.ans,
      ex: q.ex,
    };
  });
}

const READ_ALL = [...normalize(qV1, 'read', 'v1'), ...normalize(qReading1, 'read', 'r'), ...normalize(qReading2, 'read', 'r')];
const LISTEN_ALL = normalize(qListening, 'listen', 'l');
export const QUESTIONS = [...READ_ALL, ...LISTEN_ALL];
export const QUESTION_BY_ID = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

export function poolFor(area, level) {
  return QUESTIONS.filter((q) => q.area === area && q.levels.includes(level));
}
