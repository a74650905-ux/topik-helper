#!/usr/bin/env node
// Copy check: the numbers people read (page description, exam CTA, exam headline) must
// match the data actually shipped. Usage: node tools/verify-copy.mjs   (exit 1 on mismatch)
//
// The bank and the word list are counted here straight from src/data, independently of
// src/data.js, so a copy edit can never silently disagree with the content again.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DICT } from '../src/i18n.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'src/data');
const EXAM = path.join(DATA, 'exam');

const problems = [];
const fail = (msg) => problems.push(msg);

/* ---------- what the data actually holds ---------- */
const COURSES = ['daily', 'people', 'school', 'work', 'travel', 'health'];
const STEPS = 10;
const PER_STEP = 10;

let words = 0;
for (const course of COURSES) {
  const own = fs.readdirSync(DATA).filter((f) => f.startsWith('vocab-') && f.endsWith(`-${course}.txt`));
  const lines = own.reduce(
    (sum, f) =>
      sum +
      fs
        .readFileSync(path.join(DATA, f), 'utf8')
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean).length,
    0
  );
  if (lines !== STEPS * PER_STEP) fail(`${course}: ${lines} words, expected ${STEPS * PER_STEP} (${own.join(', ')})`);
  words += lines;
}

const legacyFiles = ['q-v1.json', 'q-reading-1.json', 'q-reading-2.json', 'q-listening.json'];
const items = [];
for (const f of legacyFiles) items.push(...JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')));
for (const f of fs.readdirSync(EXAM).filter((x) => x.endsWith('.json'))) {
  items.push(...JSON.parse(fs.readFileSync(path.join(EXAM, f), 'utf8')));
}

const byTier = {};
for (const q of items) {
  if (!q.tier) fail(`item ${q.id || '(no id)'}: no tier`);
  const t = (byTier[q.tier] = byTier[q.tier] || { listen: 0, read: 0, total: 0 });
  t[q.area] = (t[q.area] || 0) + 1;
  t.total += 1;
}
const questions = items.length;
const listen = items.filter((q) => q.area === 'listen').length;
const read = items.filter((q) => q.area === 'read').length;
const tierLine = Object.entries(byTier)
  .map(([id, c]) => `${id} ${c.total}`)
  .join(', ');

/* ---------- index.html description ---------- */
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const desc = (html.match(/<meta\s[^>]*name="description"[^>]*content="([^"]*)"/s) || [])[1] || '';
if (!desc) {
  fail('index.html: no meta description');
} else {
  const wordClaim = Number((desc.match(/([\d,]+)\s*단어/) || [])[1]?.replace(/,/g, ''));
  const qClaim = Number((desc.match(/([\d,]+)\s*개/) || [])[1]?.replace(/,/g, ''));
  if (wordClaim !== words) fail(`index.html description claims ${wordClaim || '?'} 단어, data has ${words}`);
  if (qClaim !== questions) fail(`index.html description claims ${qClaim || '?'} 개, data has ${questions}`);
  const parts = desc.match(/듣기\s*([\d,]+)\s*·\s*읽기\s*([\d,]+)/);
  if (parts) {
    if (Number(parts[1].replace(/,/g, '')) !== listen) fail(`index.html description 듣기 ${parts[1]}, data has ${listen}`);
    if (Number(parts[2].replace(/,/g, '')) !== read) fail(`index.html description 읽기 ${parts[2]}, data has ${read}`);
  }
}

/* ---------- i18n counts must be computed, not typed ---------- */
for (const key of ['examCtaSub', 'examTotal']) {
  for (const [lang, dict] of Object.entries(DICT)) {
    const s = dict[key];
    if (typeof s !== 'string') {
      fail(`i18n ${lang}: missing ${key}`);
      continue;
    }
    if (!/\{n\}/.test(s)) fail(`i18n ${lang}.${key}: no {n} placeholder -> "${s}"`);
    if (/\d{2,}/.test(s)) fail(`i18n ${lang}.${key}: hardcoded number -> "${s}"`);
  }
}

console.log(`data: ${words} words (${COURSES.length} courses x ${STEPS} steps x ${PER_STEP}), ${questions} questions (${tierLine}; listen ${listen} + read ${read})`);
if (problems.length) {
  console.error('\nFAILED:');
  problems.forEach((p) => console.error(' - ' + p));
  process.exit(1);
}
console.log('OK: copy matches data');
