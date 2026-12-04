import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { expect, test } from 'vitest';

const html = readFileSync('docs/apps/index.html', 'utf8');
const code = readFileSync('directory.js', 'utf8');

test('a 125-app catalog paginates and searches beyond its first twelve cards', () => {
  const dom = new JSDOM(html, {
    url: 'https://whitesheep-game-studio.github.io/apps/#page=10',
    runScripts: 'outside-only'
  });
  try {
    const { document, Event } = dom.window;
    const appList = document.querySelector('#app-list');
    const sample = appList.querySelector('[data-app]');
    const entries = Array.from({ length: 125 }, (_, index) => {
      const entry = sample.cloneNode(true);
      entry.dataset.slug = 'project-' + (index + 1);
      entry.dataset.platforms = index < 120 ? 'Android' : 'Windows';
      entry.querySelector('h2').textContent = 'Project ' + (index + 1);
      return entry;
    });
    appList.replaceChildren(...entries);
    dom.window.eval(code);

    const visible = () => [...appList.querySelectorAll('[data-app]:not([hidden])')].map((entry) => entry.dataset.slug);
    const text = (selector) => document.querySelector(selector).textContent;
    const search = document.querySelector('#app-search');
    const next = document.querySelector('#app-next');
    expect(visible()).toHaveLength(12);
    expect(visible().at(0)).toBe('project-109');
    expect(text('#app-count')).toBe('125개 / 전체 125개');

    next.click();
    expect(visible()).toHaveLength(5);
    expect(visible().at(-1)).toBe('project-125');
    expect(next.disabled).toBe(true);

    search.value = 'ＰＲＯＪＥＣＴ 125';
    search.dispatchEvent(new Event('input'));
    expect(visible()).toEqual(['project-125']);
    expect(document.querySelector('#catalog-pagination').hidden).toBe(true);
    expect(dom.window.location.search).toBe('');
    expect(new URLSearchParams(dom.window.location.hash.slice(1)).get('q')).toBe('ＰＲＯＪＥＣＴ 125');

    const platform = document.querySelector('#app-platform');
    platform.value = 'Android';
    platform.dispatchEvent(new Event('change'));
    expect(visible()).toHaveLength(0);
    expect(document.querySelector('#no-results').hidden).toBe(false);

    document.querySelector('#app-reset').click();
    expect(visible()).toHaveLength(12);
    expect(visible().at(0)).toBe('project-1');
    expect(dom.window.location.hash).toBe('');
  } finally {
    dom.window.close();
  }
});
