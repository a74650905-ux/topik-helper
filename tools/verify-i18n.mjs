#!/usr/bin/env node
// UI string parity: every language must define every key of the Korean dictionary.
// Usage: node tools/verify-i18n.mjs
import { DICT } from '../src/i18n.js';

const base = Object.keys(DICT.ko);
// Plural forms are stored as `<key>_one` / `<key>_other`; a language may define those
// instead of the base key (English does), so compare on the base name.
const baseOf = (k) => k.replace(/_(one|other)$/, '');
const baseSet = new Set(base.map(baseOf));
const problems = [];
for (const [lang, dict] of Object.entries(DICT)) {
  const keys = Object.keys(dict);
  const missing = base.filter((k) => !(k in dict) && !(baseOf(k) !== k || `${k}_one` in dict || `${k}_other` in dict));
  const extra = keys.filter((k) => !baseSet.has(baseOf(k)));
  if (missing.length) problems.push(`${lang}: missing ${missing.join(', ')}`);
  if (extra.length) problems.push(`${lang}: keys not in ko -> ${extra.join(', ')}`);
  const empty = keys.filter((k) => !String(dict[k]).trim());
  if (empty.length) problems.push(`${lang}: empty value for ${empty.join(', ')}`);
  console.log(`${lang}: ${keys.length} keys`);
}
console.log(`ko: ${base.length} keys`);
if (problems.length) {
  console.error('\nFAILED:');
  problems.forEach((p) => console.error(' - ' + p));
  process.exit(1);
}
console.log('\nOK: i18n parity');
