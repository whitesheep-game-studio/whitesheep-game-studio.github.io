import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { JSDOM } from 'jsdom';

export const LOCALES = ['en', 'ja', 'es', 'hi', 'zh-Hans', 'zh-Hant', 'pt-BR'];
const HANGUL = /[가-힣]/u;

export const sourceId = (source) => `text.${createHash('sha256').update(source).digest('hex').slice(0, 20)}`;

/** The strings i18n.js keeps itself (dynamic text), read by running the script without a picker. */
export function uiStrings(script) {
  const window = {};
  const document = { querySelector: () => null, getElementById: () => null };
  new Function('window', 'document', script)(window, document);
  return window.WHITESHEEP_UI_TRANSLATIONS;
}

export function loadLocales(directory = 'locales') {
  return Object.fromEntries(LOCALES.map((locale) => [locale, JSON.parse(readFileSync(join(directory, `${locale}.json`), 'utf8'))]));
}

/** Every language must translate every string; nothing may fall back to Korean silently. */
export function assertCoverage(sources, locales, ui) {
  const problems = [];
  for (const locale of LOCALES) {
    const table = locales[locale] ?? {};
    const missing = sources.filter((source) => typeof table[source] !== 'string' || !table[source].trim());
    // Official Korean statute titles stay as they are, which the English table records.
    const untouched = sources.filter((source) => table[source] === source && locales.en?.[source] !== source);
    const placeholders = (text) => [...new Set(text.match(/\{[A-Za-z_][A-Za-z0-9_]*\}/g))].sort().join();
    const mismatched = sources.filter((source) => typeof table[source] === 'string' && placeholders(table[source]) !== placeholders(source));
    if (mismatched.length) problems.push(`${locale}: ${mismatched.length} placeholder mismatches, first: ${mismatched[0]}`);
    if (missing.length) problems.push(`${locale}: ${missing.length} missing, first: ${missing[0]}`);
    if (untouched.length) problems.push(`${locale}: ${untouched.length} left in Korean, first: ${untouched[0]}`);
  }
  const keys = Object.keys(ui.ko).sort().join();
  for (const locale of ['ko', ...LOCALES]) {
    if (
      Object.keys(ui[locale] ?? {})
        .sort()
        .join() !== keys
    )
      problems.push(`UI keys differ: ${locale}`);
    else if (Object.values(ui[locale]).some((value) => !value.trim())) problems.push(`Empty UI text: ${locale}`);
  }
  if (problems.length) throw new Error(`Incomplete translations\n${problems.join('\n')}`);
}

function* htmlFiles(directory) {
  for (const item of readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const path = join(directory, item.name);
    if (item.isSymbolicLink()) throw new Error('Generated HTML must not be symlinked');
    if (item.isDirectory()) yield* htmlFiles(path);
    else if (item.name.endsWith('.html')) yield path;
  }
}

/** Banner targets are authored once per language; every other page is translated in the browser. */
export const translatedPages = (directory) => [...htmlFiles(directory)].filter((path) => !/^(go\/|japanese\/[^/]+\/)/.test(relative(directory, path).replaceAll('\\', '/')));

/** The same walk i18n.js performs, so build.py cannot leave out a string the browser asks for. */
export function pageStrings(html) {
  const dom = new JSDOM(html);
  const { document, NodeFilter } = dom.window;
  const found = new Set();
  const add = (value) => {
    if (value && HANGUL.test(value)) found.add(value.trim());
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    if (!node.parentElement.closest('script,style,svg,.language-picker,[data-i18n],[translate="no"]')) add(node.nodeValue.trim());
  }
  for (const element of document.querySelectorAll('[placeholder],[aria-label],[alt]')) {
    for (const attribute of ['placeholder', 'aria-label', 'alt']) add(element.getAttribute(attribute));
  }
  add(document.title);
  for (const element of document.querySelectorAll('meta[name="description"], meta[property="og:title"], meta[property="og:description"]')) add(element.content);
  const digest = document.querySelector('meta[name="whitesheep-dictionary"]')?.content;
  dom.window.close();
  return { digest, strings: [...found] };
}

export function assertDictionaries(directory) {
  const cache = new Map();
  const table = (locale, digest) => {
    const path = join(directory, 'i18n', locale, `${digest}.json`);
    if (!cache.has(path)) cache.set(path, JSON.parse(readFileSync(path, 'utf8')));
    return cache.get(path);
  };
  const problems = [];
  const pages = translatedPages(directory).filter((path) => !relative(directory, path).startsWith('google'));
  if (!pages.length) throw new Error('No generated HTML pages inventoried');
  for (const path of pages) {
    const { digest, strings } = pageStrings(readFileSync(path, 'utf8'));
    for (const locale of LOCALES) {
      const missing = strings.filter((value) => !Object.hasOwn(table(locale, digest), value));
      if (missing.length) problems.push(`${relative(directory, path)} ${locale}: ${missing[0]}`);
    }
  }
  if (problems.length) throw new Error(`${problems.length} incomplete page dictionaries\n${problems.slice(0, 10).join('\n')}`);
  return pages.length;
}
