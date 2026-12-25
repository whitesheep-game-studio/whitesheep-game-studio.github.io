import { test, expect } from '@playwright/test';

const apps = [
  ['pocket-food-safety', 'Pocket Food Safety Engineer', 'ポケット食品安全技師'],
  ['pocket-agricultural-safety', 'Pocket Farm Safety Engineer', 'ポケット農作業安全保健技師'],
  ['pocket-heritage', 'Pocket Heritage Repair', 'ポケット国家遺産修理技術者']
];
const pages = ['', 'support/', 'privacy/', 'sources/', 'terms/'];

for (const [slug, enName, jaName] of apps) {
  test(`${slug} pages are complete, fully translated and fit the screen`, async ({ page }) => {
    for (const path of pages) {
      await page.goto(`/apps/${slug}/${path}`);
      const body = page.locator('article.doc');
      await expect(page.locator('[data-skeleton]')).toHaveCount(0);
      for (const [language, name] of [
        ['en', enName],
        ['ja', jaName]
      ]) {
        await page.locator('#language-trigger').click();
        await page.locator(`[data-language="${language}"]`).click();
        await expect(body.locator('h1')).toContainText(name);
        // The operator name and official Korean qualification names (in parentheses) stay in Korean.
        const leftover = await body.evaluate((article) => article.innerText.replaceAll('초록지붕이층집', '').replace(/[(（][^)）]*[)）]/g, ''));
        expect(leftover, `${path} ${language}`).not.toMatch(/[가-힣]/);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
      }
    }
  });

  test(`${slug} privacy page covers the device features the app uses`, async ({ page }) => {
    await page.goto(`/apps/${slug}/privacy/`);
    const body = page.locator('article.doc');
    await page.locator('#language-trigger').click();
    await page.locator('[data-language="en"]').click();
    for (const text of ['Camera, photos, microphone and biometrics', 'Google ML Kit', 'Export and sharing', 'no advertising']) {
      await expect(body).toContainText(text);
    }
  });
}
