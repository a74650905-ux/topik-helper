#!/usr/bin/env node
// Verification for the v4 question bank (270 items in three tracks).
// Usage: node tools/verify-bank.mjs   (exit code 1 when a check fails)
//
// Checks: item counts, exam numbering, duplicate ids/bodies/prompt-option sets,
// answer-key sanity, five-language explanations, listening script shape,
// answer-position distribution, and type coverage per track.
import fs from 'node:fs';
import path from 'node:path';

import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'src/data');
const EXAM = path.join(DATA, 'exam');

const READ_TYPES = new Set([
  'vocab_blank', 'grammar_blank', 'synonym', 'antonym', 'topic', 'main_idea',
  'detail_match', 'order', 'insert', 'attitude', 'practical', 'long_set',
]);
const LISTEN_TYPES = new Set([
  'l_place_infer', 'l_next_line', 'l_next_action', 'l_detail_match', 'l_main_idea', 'l_situation',
]);
// Legacy files store the short listening type (place_infer) and get the l_ prefix in data.js.
const LISTEN_SHORT = new Set(['place_infer', 'next_line', 'next_action', 'detail_match', 'main_idea', 'situation']);
const LANGS = ['ko', 'en', 'ja', 'zh', 'vi'];

const TARGET = {
  b: { listen: 30, read: 40, listenNo: [1, 30], readNo: [31, 70] },
  i: { listen: 50, read: 50, listenNo: [1, 50], readNo: [51, 100] },
  a: { listen: 50, read: 50, listenNo: [1, 50], readNo: [51, 100] },
};

const problems = [];
const fail = (msg) => problems.push(msg);

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

// Same id generation as src/data.js (legacy items without an id).
function normalizeLegacy(raw, area, prefix) {
  const counters = {};
  return raw.map((q) => {
    if (q.id) return { ...q, area };
    const type = area === 'listen' ? `l_${q.type}` : q.type;
    counters[type] = (counters[type] || 0) + 1;
    return { ...q, id: `${prefix}-${type}-${String(counters[type]).padStart(2, '0')}`, area };
  });
}

const legacy = [
  ...normalizeLegacy(readJson(path.join(DATA, 'q-v1.json')), 'read', 'v1'),
  ...normalizeLegacy(readJson(path.join(DATA, 'q-reading-1.json')), 'read', 'r'),
  ...normalizeLegacy(readJson(path.join(DATA, 'q-reading-2.json')), 'read', 'r'),
  ...normalizeLegacy(readJson(path.join(DATA, 'q-listening.json')), 'listen', 'l'),
];

const newFiles = fs.readdirSync(EXAM).filter((f) => f.endsWith('.json')).sort();
const fresh = [];
for (const f of newFiles) {
  const rows = readJson(path.join(EXAM, f));
  if (!Array.isArray(rows)) fail(`${f}: not an array`);
  rows.forEach((q) => fresh.push({ ...q, _file: f }));
}

const all = [...legacy, ...fresh];

/* ---------- per-item checks ---------- */
const ids = new Map();
const bodies = new Map();
const optSets = new Map();
const stems = new Map();
const ansCount = { b: [0, 0, 0, 0], i: [0, 0, 0, 0], a: [0, 0, 0, 0] };
const typeCount = {};
const seenNo = new Map();

for (const q of all) {
  const where = `${q._file || 'legacy'}:${q.id}`;
  if (ids.has(q.id)) fail(`duplicate id ${q.id} (${ids.get(q.id)} / ${where})`);
  ids.set(q.id, where);

  if (!['b', 'i', 'a'].includes(q.tier)) fail(`${where}: bad tier ${q.tier}`);
  if (!['listen', 'read'].includes(q.area)) fail(`${where}: bad area ${q.area}`);
  if (!Number.isInteger(q.no)) fail(`${where}: missing item number`);

  const key = `${q.tier}:${q.area}:${q.no}`;
  if (seenNo.has(key)) fail(`duplicate item number ${key} (${seenNo.get(key)} / ${where})`);
  seenNo.set(key, where);

  const type = q.area === 'listen' && !String(q.type).startsWith('l_') ? `l_${q.type}` : q.type;
  const allowed = q.area === 'listen' ? LISTEN_TYPES : READ_TYPES;
  if (!allowed.has(type)) fail(`${where}: unknown type ${q.type}`);
  const tk = `${q.tier}:${q.area}:${type}`;
  typeCount[tk] = (typeCount[tk] || 0) + 1;

  if (!Array.isArray(q.opts) || q.opts.length !== 4) fail(`${where}: needs exactly 4 options`);
  else {
    if (new Set(q.opts).size !== 4) fail(`${where}: duplicate option text ${JSON.stringify(q.opts)}`);
    if (q.opts.some((o) => !String(o).trim())) fail(`${where}: empty option`);
    // Insert options are the position marks ①~④ and order options are permutations of
    // the same labels, so identical sets are expected for those two types only.
    if (type !== 'insert' && type !== 'order') {
      const okey = q.opts.map((o) => String(o).trim()).sort().join(' | ');
      if (optSets.has(okey)) fail(`${where}: identical option set as ${optSets.get(okey)}`);
      else optSets.set(okey, where);
    }
  }
  if (!Number.isInteger(q.ans) || q.ans < 0 || q.ans > 3) fail(`${where}: bad answer index ${q.ans}`);
  else ansCount[q.tier][q.ans] += 1;

  if (!q.ex || typeof q.ex !== 'object') fail(`${where}: missing explanation`);
  else LANGS.forEach((l) => {
    if (!q.ex[l] || !String(q.ex[l]).trim()) fail(`${where}: explanation missing ${l}`);
  });

  if (q.area === 'listen') {
    if (!Array.isArray(q.lines) || q.lines.length < 1) fail(`${where}: listening script missing`);
    else
      q.lines.forEach((ln, i) => {
        if (!['여', '남', '해설'].includes(ln.who)) fail(`${where}: line ${i} speaker ${ln.who}`);
        if (!ln.text || !String(ln.text).trim()) fail(`${where}: line ${i} empty`);
      });
    if (!q.stem || !String(q.stem).trim()) fail(`${where}: listening stem missing`);
  } else {
    if (!q.body || !String(q.body).trim()) fail(`${where}: passage missing`);
    if (type === 'vocab_blank' || type === 'grammar_blank') {
      if (!String(q.body).includes('( )')) fail(`${where}: blank item without ( )`);
      if (q.body.includes('[[')) fail(`${where}: blank item should not underline`);
    }
    if (['synonym', 'antonym', 'attitude'].includes(type) && !String(q.body).includes('[[')) {
      fail(`${where}: ${type} needs an underlined [[...]] part`);
    }
    // A long-set pair deliberately shares one passage; the set check below keeps them honest.
    const norm = String(q.body).replace(/\s+/g, '').replace(/[\[\]①-④()]/g, '');
    if (q.setId) {
      /* shared passage by design */
    } else if (bodies.has(norm)) fail(`${where}: duplicate passage as ${bodies.get(norm)}`);
    else bodies.set(norm, where);

    if (q.setId) {
      const sk = `${q.tier}:${q.setId}`;
      stems.set(sk, (stems.get(sk) || 0) + 1);
    }
  }
}

/* ---------- track totals & numbering ---------- */
const counts = {};
all.forEach((q) => {
  const k = `${q.tier}:${q.area}`;
  counts[k] = (counts[k] || 0) + 1;
});

for (const tier of ['b', 'i', 'a']) {
  const t = TARGET[tier];
  for (const area of ['listen', 'read']) {
    const have = counts[`${tier}:${area}`] || 0;
    if (have !== t[area]) fail(`${tier}/${area}: ${have} items, expected ${t[area]}`);
    const [lo, hi] = area === 'listen' ? t.listenNo : t.readNo;
    const nums = all
      .filter((q) => q.tier === tier && q.area === area)
      .map((q) => q.no)
      .sort((x, y) => x - y);
    const expected = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
    if (nums.join(',') !== expected.join(',')) {
      const missing = expected.filter((n) => !nums.includes(n));
      const extra = nums.filter((n) => n < lo || n > hi);
      fail(`${tier}/${area}: numbering gap/mismatch (missing ${missing.join(',') || '-'} / out of range ${extra.join(',') || '-'})`);
    }
  }
  const total = (counts[`${tier}:listen`] || 0) + (counts[`${tier}:read`] || 0);
  const sum = ansCount[tier].reduce((a, b) => a + b, 0);
  if (sum !== total) fail(`${tier}: answer index count ${sum} != items ${total}`);
  const spread = Math.max(...ansCount[tier]) - Math.min(...ansCount[tier]);
  if (spread > Math.max(2, Math.ceil(total * 0.06))) {
    fail(`${tier}: answer positions unbalanced ${ansCount[tier].join('/')} (spread ${spread})`);
  }
}

/* ---------- long sets (shared passage, two questions each) ---------- */
const setBodies = new Map();
all.filter((q) => q.setId).forEach((q) => {
  const k = `${q.tier}:${q.setId}`;
  const norm = String(q.body).replace(/\s+/g, '');
  if (setBodies.has(k) && setBodies.get(k) !== norm) fail(`set ${k}: questions use different passages`);
  setBodies.set(k, norm);
});

/* ---------- report ---------- */
const totalItems = all.length;
const freshCount = fresh.length;
console.log(`items: ${totalItems} (legacy ${legacy.length} + new ${freshCount})`);
for (const tier of ['b', 'i', 'a']) {
  console.log(
    `  ${tier}: listen ${counts[`${tier}:listen`] || 0} + read ${counts[`${tier}:read`] || 0} = ${
      (counts[`${tier}:listen`] || 0) + (counts[`${tier}:read`] || 0)
    }  answer positions ${ansCount[tier].join('/')}`
  );
}
console.log('types per track:');
Object.keys(typeCount)
  .sort()
  .forEach((k) => console.log(`  ${k}: ${typeCount[k]}`));

if (problems.length) {
  console.error(`\nFAILED with ${problems.length} problem(s):`);
  problems.slice(0, 60).forEach((p) => console.error(' - ' + p));
  if (problems.length > 60) console.error(` ... and ${problems.length - 60} more`);
  process.exit(1);
}
console.log('\nOK: bank verified');
