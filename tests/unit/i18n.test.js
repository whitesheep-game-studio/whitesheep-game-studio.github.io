import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const script = readFileSync('i18n.js', 'utf8');
test('page text is downloaded per language instead of shipped to every visitor', () => {
  expect(script).toContain('/i18n/${language}/${digest}.json');
  expect(script.length).toBeLessThan(20_000);
});
test('text matching keeps the surrounding whitespace', () => {
  expect(script).toContain('match(/^(\\s*)([\\s\\S]*?)(\\s*)$/)');
});
