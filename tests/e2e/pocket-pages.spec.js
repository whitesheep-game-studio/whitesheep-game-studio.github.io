import { test, expect } from '@playwright/test';

const apps = [
  ['pocket-food-safety', 'Pocket Food Safety Engineer', 'ポケット食品安全技師'],
  ['pocket-agricultural-safety', 'Pocket Farm Safety Engineer', 'ポケット農作業安全保健技師'],
  ['pocket-heritage', 'Pocket Heritage Repair', 'ポケット国家遺産修理技術者'],
  ['pocket-construction-machinery', 'Pocket Construction Machinery', 'ポケット建設機械設備技師'],
  ['pocket-mechanical', 'Pocket Mechanical Engineer', 'ポケット一般機械技師'],
  ['pocket-civil', 'Pocket Civil Engineer', 'ポケット土木技師'],
  ['pocket-social-work', 'Pocket Social Worker (Korea)', 'ポケット社会福祉士(韓国)'],
  ['pocket-care-worker', 'Pocket Care Worker (Korea)', 'ポケット療養保護士(韓国)']
];
const pages = ['', 'support/', 'privacy/', 'sources/', 'terms/'];

for (const [slug, enName, jaName] of apps) {
  test(`${slug} pages are complete, fully translated and fit the screen`, async ({ page }) => {
    for (const path of pages) {
      await page.goto(`/apps/${slug}/${path}`);
      await expect(page.locator('[data-skeleton]')).toHaveCount(0);
      for (const [language, name] of [
        ['en', enName],
        ['ja', jaName]
      ]) {
        await page.locator('#language-trigger').click();
        await page.locator(`[data-language="${language}"]`).click();
        await expect(page.locator('main h1')).toHaveCount(1);
        await expect(page.locator('main h1')).toContainText(name);
        // The operator name and official Korean qualification names (in parentheses) stay in Korean.
        const leftover = await page.locator('main').evaluate((main) => main.innerText.replaceAll('초록지붕이층집', '').replace(/[(（][^)）]*[)）]/g, ''));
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
