#!/usr/bin/env node
// Renders the app screens once with react-dom/server and a small window/localStorage stub,
// so a startup crash shows its real stack without a browser. Usage: node tools/render-check.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rawPlugin = {
  name: 'vite-raw',
  setup(b) {
    b.onResolve({ filter: /\?raw$/ }, (args) => ({
      path: path.resolve(args.resolveDir, args.path.replace(/\?raw$/, '')),
      namespace: 'raw-text',
    }));
    b.onLoad({ filter: /.*/, namespace: 'raw-text' }, async (args) => ({
      contents: await fs.readFile(args.path, 'utf8'),
      loader: 'text',
    }));
  },
};

const entry = `
import React from 'react';
import { renderToString } from 'react-dom/server';
import App from '../src/App.jsx';
import { AppContext } from '../src/ui.jsx';
import { makeI18n } from '../src/i18n.js';
import * as store from '../src/storage.js';
import { QUESTION_BY_ID, WORD_BY_ID, tierCounts } from '../src/data.js';
import { buildSession, displayAnswer, displayOptions } from '../src/logic.js';
import Home from '../src/screens/Home.jsx';
import { CourseList, CourseDetail, Learn } from '../src/screens/Learn.jsx';
import { ExamSelect, QuestionScreen, ResultScreen } from '../src/screens/Exam.jsx';
import WrongNotes from '../src/screens/Wrong.jsx';
import Settings from '../src/screens/Settings.jsx';

const known = { qid: (id) => Boolean(QUESTION_BY_ID[id]), word: (id) => Boolean(WORD_BY_ID[id]), question: (id) => QUESTION_BY_ID[id] };
const db = store.loadAll(known);
const i18n = makeI18n('ko');
const base = {
  ...i18n, lang: 'ko', db, commit() {}, go() {}, back() {}, goHome() {},
  speech: { supported: true, hasKo: true }, session: null, setSession() {}, route: { name: 'home' },
};
const wrap = (el, extra) => React.createElement(AppContext.Provider, { value: { ...base, ...(extra || {}) } }, el);

const sess = buildSession({ kind: 'exam', tier: 'b', mode: 'read', wrong: {}, seed: 5 });
sess.idx = 0;
sess.answers = sess.items.slice(0, 3).map((it, i) => ({ qid: it.qid, picked: displayAnswer(QUESTION_BY_ID[it.qid], it), ok: i !== 1 }));

const cases = [
  ['App', () => React.createElement(App)],
  ['Home', () => wrap(React.createElement(Home))],
  ['ExamSelect', () => wrap(React.createElement(ExamSelect))],
  ['CourseList', () => wrap(React.createElement(CourseList))],
  ['CourseDetail', () => wrap(React.createElement(CourseDetail, { course: 'daily' }))],
  ['Learn', () => wrap(React.createElement(Learn, { course: 'daily', step: 1 }))],
  ['WrongNotes', () => wrap(React.createElement(WrongNotes))],
  ['Settings', () => wrap(React.createElement(Settings))],
  ['QuestionScreen', () => wrap(React.createElement(QuestionScreen), { session: sess, setSession() {} })],
  ['ResultScreen', () => wrap(React.createElement(ResultScreen), { session: sess, setSession() {} })],
];

let failed = 0;
for (const [name, make] of cases) {
  try {
    const html = renderToString(make());
    console.log('ok   ' + name + ' (' + html.length + ' bytes)');
  } catch (e) {
    failed += 1;
    console.error('FAIL ' + name + ': ' + (e && e.stack ? e.stack.split('\\n').slice(0, 4).join('\\n') : e));
  }
}
if (failed) process.exit(1);
`;

await fs.mkdir(path.join(root, '.tmp'), { recursive: true });
await fs.writeFile(path.join(root, '.tmp/render-entry.jsx'), entry);
await build({
  entryPoints: [path.join(root, '.tmp/render-entry.jsx')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  jsx: 'automatic',
  packages: 'external',
  outfile: path.join(root, '.tmp/render-entry.mjs'),
  plugins: [rawPlugin],
  logLevel: 'error',
});

const storeMap = new Map();
globalThis.window = {
  localStorage: {
    getItem: (k) => (storeMap.has(k) ? storeMap.get(k) : null),
    setItem: (k, v) => storeMap.set(k, String(v)),
    removeItem: (k) => storeMap.delete(k),
  },
  location: { hash: '' },
  addEventListener() {},
  removeEventListener() {},
  scrollTo() {},
  matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
  history: { replaceState() {}, pushState() {} },
  navigator: { language: 'ko-KR' },
  setTimeout: () => 0,
  clearTimeout: () => {},
  setInterval: () => 0,
  clearInterval: () => {},
};
globalThis.document = { documentElement: {}, querySelector: () => null };
globalThis.localStorage = window.localStorage;

await import(pathToFileURL(path.join(root, '.tmp/render-entry.mjs')).href);
