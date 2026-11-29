#!/usr/bin/env node
// Session building sanity checks (no browser needed): node tools/self-test.mjs
import { QUESTIONS, QUESTION_BY_ID, tierCounts, TIER_IDS, READ_TYPES, LISTEN_TYPES, typePool } from '../src/data.js';
import { buildSession, displayAnswer, displayOptions, modeCount, makeQueue, queueJudge, REVIEW_MAX_CYCLE } from '../src/logic.js';
import { DICT } from '../src/i18n.js';

let failed = 0;
function check(name, cond, extra = '') {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${name} ${extra}`);
  } else {
    console.log(`ok   ${name}`);
  }
}

check('270 questions', QUESTIONS.length === 270, `got ${QUESTIONS.length}`);
check('unique ids', new Set(QUESTIONS.map((q) => q.id)).size === QUESTIONS.length);
const badType = QUESTIONS.filter((q) => !Object.prototype.hasOwnProperty.call(DICT.ko, 'type_' + q.type));
check('every type has a UI label', badType.length === 0, badType.slice(0, 3).map((q) => q.id + ':' + q.type).join(', '));
check('listening types are prefixed', QUESTIONS.filter((q) => q.area === 'listen').every((q) => q.type.startsWith('l_')));
check('reading types are not prefixed', QUESTIONS.filter((q) => q.area === 'read').every((q) => !q.type.startsWith('l_')));

const expect = { b: [30, 40, 70], i: [50, 50, 100], a: [50, 50, 100] };
for (const tier of TIER_IDS) {
  const c = tierCounts(tier);
  check(`counts ${tier}`, c.listen === expect[tier][0] && c.read === expect[tier][1] && c.total === expect[tier][2], JSON.stringify(c));

  for (const [mode, n] of [['listen', c.listen], ['read', c.read], ['all', c.total]]) {
    const s = buildSession({ kind: 'exam', tier, mode, wrong: {}, seed: 12345 });
    check(`${tier}/${mode} size ${n}`, s.items.length === n, `got ${s.items.length}`);
    const nos = s.items.map((it) => QUESTION_BY_ID[it.qid].no);
    const sorted = [...nos].sort((x, y) => x - y);
    check(`${tier}/${mode} exam order`, nos.join(',') === sorted.join(','));
    if (mode === 'all') {
      const areas = s.items.map((it) => QUESTION_BY_ID[it.qid].area);
      check(`${tier}/all listening first`, areas.indexOf('read') === -1 || areas.lastIndexOf('listen') < areas.indexOf('read'));
    }
    check(`${tier}/${mode} modeCount`, modeCount(tier, mode) === n);
  }

  const quick = buildSession({ kind: 'exam', tier, mode: 'quick', wrong: {}, seed: 999 });
  check(`${tier}/quick 10`, quick.items.length === 10);
  let sizeBad = 0;
  for (let seed = 1; seed <= 120; seed += 1) {
    const q = buildSession({ kind: 'exam', tier, mode: 'quick', wrong: {}, seed });
    if (q.items.length !== 10) sizeBad += 1;
  }
  check(`${tier}/quick stays 10 for 120 seeds`, sizeBad === 0, `${sizeBad} seeds off`);
  check(`${tier}/quick unique`, new Set(quick.items.map((i) => i.qid)).size === 10);
  check(`${tier}/quick same track`, quick.items.every((i) => QUESTION_BY_ID[i.qid].tier === tier));
}

// Every question can be displayed: the permutation must contain the answer index.
let permBad = 0;
QUESTIONS.forEach((q) => {
  const s = buildSession({ kind: 'wrong', list: [q], wrong: {}, seed: 7 });
  const item = s.items[0];
  const shown = displayOptions(q, item);
  const ans = displayAnswer(q, item);
  if (shown.length !== 4 || ans < 0 || shown[ans] !== q.opts[q.ans]) permBad += 1;
});
check('every item renders its answer', permBad === 0, `${permBad} broken`);

// Type practice is available for every type in every track that has it.
let typeBad = 0;
for (const tier of TIER_IDS) {
  for (const { code } of READ_TYPES) {
    const pool = typePool(code, tier);
    if (pool.length === 0) continue;
    const s = buildSession({ kind: 'type', tier, type: code, wrong: {}, seed: 3 });
    if (s.items.length === 0 || s.items.length > 10) typeBad += 1;
  }
  for (const code of LISTEN_TYPES) {
    const pool = typePool(code, tier);
    if (pool.length === 0) continue;
    const s = buildSession({ kind: 'type', tier, type: code, wrong: {}, seed: 3 });
    if (s.items.length === 0 || s.items.length > 10) typeBad += 1;
  }
}
check('type practice sessions', typeBad === 0, `${typeBad} broken`);

// Wrong-note retry keeps the given list.
const sample = QUESTIONS.filter((q) => q.tier === 'a').slice(0, 5);
const w = buildSession({ kind: 'wrong', list: sample, wrong: {}, seed: 1 });
check('wrong retry list', w.items.length === sample.length && w.items.every((it, i) => it.qid === sample[i].id));

/* ---------- "다시" review queue ---------- */
{
  const words = Array.from({ length: 10 }, (_, i) => ({ id: 'w' + i }));
  let q = makeQueue(words);
  let pos = 0;
  const againAt = new Set([1, 4]);
  let cards = 0;
  let replayed = [];
  while (pos < q.length && cards < 40) {
    const cur = q[pos];
    if (cur.cycle > 1) replayed.push(cur.word.id);
    // The first pass marks two words as 다시; on their review card they are known.
    const known = cur.cycle > 1 ? true : !againAt.has(words.indexOf(cur.word));
    const r = queueJudge(q, pos, known);
    q = r.queue;
    pos = r.pos;
    cards += 1;
    if (r.done) break;
  }
  check('review queue: 2 다시 -> 12 cards', q.length === 12, `len ${q.length}`);
  check('review queue: both words come back once', replayed.join(',') === 'w1,w4', replayed.join(','));
  check('review queue: session ends', pos >= q.length);

  // Pressing 다시 on a review card requeues it, but the third appearance is the last.
  let q2 = makeQueue([{ id: 'x' }, { id: 'y' }]);
  let p2 = 0;
  const steps = [];
  for (let i = 0; i < 6; i += 1) {
    const cur = q2[p2];
    const r = queueJudge(q2, p2, false); // always "다시"
    steps.push(cur.cycle);
    q2 = r.queue;
    p2 = r.pos;
    if (r.done) break;
  }
  check('review queue: max appearances', Math.max(...steps) === REVIEW_MAX_CYCLE && steps.length === 2 * REVIEW_MAX_CYCLE, steps.join(','));
}

if (failed) {
  console.error(`\nFAILED: ${failed}`);
  process.exit(1);
}
console.log('\nOK: sessions');
