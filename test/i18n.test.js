const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I18n = require('../src/js/i18n.js');

const SRC = path.join(__dirname, '..', 'src');
function sources() {
  const out = [];
  (function walk(dir) {
    fs.readdirSync(dir, { withFileTypes: true }).forEach(function (e) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { if (e.name !== 'locales') walk(p); }
      else if (/\.(js|html)$/.test(e.name) && e.name !== 'i18n.js') out.push(fs.readFileSync(p, 'utf8'));
    });
  })(SRC);
  return out.join('\n');
}

// Keys the code asks for: t('a.b'), tNodes('a.b', …), data-i18n="a.b", data-i18n-attr="x:a.b".
// t('a.' + x) counts as using every key that starts with 'a.'.
function usedKeys() {
  const code = sources();
  const exact = new Set(), prefixes = new Set();
  for (const m of code.matchAll(/\btIn\([^,]+,\s*'([\w.]+)'/g)) exact.add(m[1]);
  for (const m of code.matchAll(/\b(?:t|tNodes)\('([\w.]+)'(\s*\+)?/g)) (m[2] ? prefixes : exact).add(m[1]);
  for (const m of code.matchAll(/\b(?:t|tNodes)\([^?()]*\?\s*'([\w.]+)'\s*:\s*'([\w.]+)'/g)) { exact.add(m[1]); exact.add(m[2]); } // t(c ? 'a' : 'b', …)
  for (const m of code.matchAll(/data-i18n="([\w.]+)"/g)) exact.add(m[1]);
  for (const m of code.matchAll(/data-i18n-attr="([^"]+)"/g)) m[1].split(';').forEach(function (p) { exact.add(p.split(':')[1].trim()); });
  return { exact, prefixes };
}
const base = (k) => k.replace(/\.(zero|one|two|few|many|other)$/, '');

test('every key the code uses is in en.js', () => {
  const have = new Set(I18n.keys('en').map(base).concat(I18n.keys('en')));
  const { exact, prefixes } = usedKeys();
  const missing = [...exact].filter((k) => !have.has(k));
  assert.deepEqual(missing, [], 'missing in locales/en.js');
  for (const p of prefixes) assert.ok(I18n.keys('en').some((k) => k.startsWith(p)), 'no keys for prefix ' + p);
});

test('en.js has no unused keys', () => {
  const { exact, prefixes } = usedKeys();
  const unused = I18n.keys('en').filter((k) => !exact.has(k) && !exact.has(base(k)) && ![...prefixes].some((p) => k.startsWith(p)));
  assert.deepEqual(unused, [], 'unused in locales/en.js');
});

const placeholders = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
const enBases = new Set(I18n.keys('en').map(base));

test('every language has every English string, with the same {placeholders}', () => {
  for (const lang of I18n.locales().filter((l) => l !== 'en')) {
    const keys = I18n.keys(lang);
    assert.deepEqual(keys.filter((k) => !enBases.has(base(k))), [], lang + ': keys that en.js does not have');
    assert.deepEqual([...enBases].filter((b) => !keys.some((k) => base(k) === b)), [], lang + ': untranslated keys');
    for (const k of keys) {
      const enKey = I18n.keys('en').find((e) => base(e) === base(k) && e.endsWith(k.slice(base(k).length))) ||
        I18n.keys('en').find((e) => base(e) === base(k));
      I18n.setLocale('en'); const enText = I18n.t(enKey) ; I18n.setLocale(lang);
      assert.equal(placeholders(I18n.t(k)), placeholders(enText), lang + ' ' + k + ': placeholders differ from English');
    }
    I18n.setLocale('en');
  }
});

test('t(): placeholders, plurals, fallbacks', () => {
  assert.equal(I18n.t('hear.yoursTitle', { answer: 'Cm' }), 'Hear Cm');
  assert.equal(I18n.t('opt.octaves', { count: 1, from: 'C4', to: 'B4' }), '1 octave (C4–B4)');
  assert.equal(I18n.t('opt.octaves', { count: 3, from: 'C3', to: 'B5' }), '3 octaves (C3–B5)');
  assert.equal(I18n.t('no.such.key'), 'no.such.key');
  I18n.add('xx', { 'hear.yours': 'Écoute la tienne' });
  I18n.setLocale('xx');
  assert.equal(I18n.t('hear.yours'), 'Écoute la tienne');
  assert.equal(I18n.t('hear.correct'), 'Hear correct', 'falls back to English');
  I18n.setLocale('en');
});
