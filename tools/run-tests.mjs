#!/usr/bin/env node
// Bundles the pure-logic test with esbuild so the Vite-only `?raw` imports also resolve,
// then runs it. Usage: node tools/run-tests.mjs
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

const out = path.join(root, '.tmp/self-test.mjs');
await build({
  entryPoints: [path.join(root, 'tools/self-test.mjs')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: out,
  plugins: [rawPlugin],
  logLevel: 'error',
});
await import(pathToFileURL(out).href);
