import { appendFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { LOCALES, assertCoverage, assertDictionaries, loadLocales, sourceId, uiStrings } from './i18n-contract.mjs';

// Run after `python build.py`, which records the strings of every translated page.
const sources = JSON.parse(readFileSync('.ci/i18n-strings.json', 'utf8'));
const locales = loadLocales();
const ui = uiStrings(readFileSync('i18n.js', 'utf8'));
assertCoverage(sources, locales, ui);
const pages = assertDictionaries('docs');

rmSync('.ci/locales', { recursive: true, force: true });
mkdirSync('.ci/locales', { recursive: true });
// The shared CI reads this folder and accepts exactly the studio's three languages.
for (const locale of ['ko', 'ja', 'en']) {
  const values = Object.fromEntries([...sources].sort().map((source) => [sourceId(source), locale === 'ko' ? source : locales[locale][source]]));
  for (const [key, value] of Object.entries(ui[locale])) values[`ui.${key}`] = value;
  writeFileSync(`.ci/locales/${locale}.json`, JSON.stringify(values, null, 2) + '\n');
}
const report = `Translations: ${sources.length} strings on ${pages} pages in ko and ${LOCALES.join('/')}.\n`;
console.log(report);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
