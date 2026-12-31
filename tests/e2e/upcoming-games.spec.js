import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

const read = (path) => JSON.parse(readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8'));
const names = { ja: read('locales/ja.json'), en: read('locales/en.json') };
// The upcoming pixel games share one page set, so the registry and the locale files supply the expected names.
const games = read('apps.json').filter((app) => app.category === '게임' && app.policy_status === '개인정보처리방침 · 2026-12-31');

test('the upcoming pixel games are registered', () => {
  expect(games.length).toBeGreaterThanOrEqual(90);
});

for (const { slug, name } of games) {
  test(`${slug} pages are translated and fit the screen`, async ({ page }) => {
    for (const part of ['', 'privacy/', 'support/', 'sources/']) {
      await page.goto(`/apps/${slug}/${part}`);
      for (const language of ['ja', 'en']) {
        await page.locator('#language-trigger').click();
        await page.locator(`[data-language="${language}"]`).click();
        await expect(page.locator('h1')).toContainText(names[language][name]);
        const text = (await page.locator('main').innerText()).replaceAll('초록지붕이층집', '');
        expect(text).not.toMatch(/[가-힣]/u);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
      }
      await expect(page.locator('main a[href*="apps.apple.com"]')).toHaveCount(0);
    }
  });
}
