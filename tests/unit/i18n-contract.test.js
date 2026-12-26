import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { LOCALES, assertCoverage, assertDictionaries, loadLocales, pageStrings, uiStrings } from '../../scripts/i18n-contract.mjs';

const script = readFileSync('i18n.js', 'utf8');
const sources = JSON.parse(readFileSync('.ci/i18n-strings.json', 'utf8'));
// These tests parse every built page with JSDOM, which takes longer than Vitest's 5 s default.
const WHOLE_SITE_TIMEOUT = 240_000;

test('every language translates every string on every page', () => {
  expect(() => assertCoverage(sources, loadLocales(), uiStrings(script))).not.toThrow();
});
test('a missing or untranslated entry fails instead of falling back to Korean', () => {
  const locales = loadLocales();
  delete locales.hi[sources[0]];
  locales.es[sources[1]] = sources[1];
  expect(() => assertCoverage(sources, locales, uiStrings(script))).toThrow(/es: 1 left in Korean[^]*|hi: 1 missing/);
});
test('a translation that loses a placeholder fails', () => {
  const locales = loadLocales();
  locales.hi['{name} 안내'] = 'गाइड';
  expect(() => assertCoverage(['{name} 안내'], locales, uiStrings(script))).toThrow(/hi: 1 placeholder mismatches/);
});
test('the page walk skips the language menu and protected names', () => {
  const { strings } = pageStrings('<title>제목</title><body><p>본문</p><p translate="no">이름</p><div class="language-picker">한국어</div><img alt="그림"></body>');
  expect(strings.sort()).toEqual(['그림', '본문', '제목']);
});
test(
  'each page dictionary holds everything the browser asks for',
  () => {
    expect(assertDictionaries('docs')).toBeGreaterThan(400);
  },
  WHOLE_SITE_TIMEOUT
);
test('all eight languages are offered', () => {
  expect(Object.keys(uiStrings(script))).toEqual(['ko', ...LOCALES]);
});
