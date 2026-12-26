import { test, expect } from '@playwright/test';

const apps = [
  ['pocket-fire-safety-manager', 'Pocket Fire Safety Manager', 'ポケット消防安全管理者', 'Korea Fire Safety Institute'],
  ['pocket-disaster-prevention', 'Pocket Disaster Prevention', 'ポケット防災技士', 'HRD Korea'],
  ['pocket-business-continuity', 'Pocket Business Continuity', 'ポケット企業災害管理士', 'Business Disaster Mitigation Association'],
  ['pocket-laboratory-safety', 'Pocket Laboratory Safety', 'ポケット研究室安全管理士', 'Korea Productivity Center'],
  ['pocket-wireless-equipment', 'Pocket Radio Equipment', 'ポケット無線設備技士', 'Korea Communications Agency'],
  ['pocket-broadcasting-communication', 'Pocket Broadcasting Engineer', 'ポケット放送通信技士', 'Korea Communications Agency'],
  ['pocket-radio-electronic-communication', 'Pocket Radio Communication', 'ポケット電波電子通信技士', 'Korea Communications Agency'],
  ['pocket-telecommunication-master', 'Pocket Telecom Master', 'ポケット通信設備技能長', 'Korea Communications Agency'],
  ['pocket-radio-operator', 'Pocket Radio Operator', 'ポケット無線通信士', 'Korea Communications Agency'],
  ['pocket-amateur-radio', 'Pocket Amateur Radio', 'ポケットアマチュア無線技士', 'Korea Communications Agency']
];
const pages = ['', 'support/', 'privacy/', 'sources/', 'terms/'];

for (const [slug, enName, jaName, examBody] of apps) {
  test(`${slug} pages are translated, name the right exam body and fit the screen`, async ({ page }) => {
    for (const path of pages) {
      await page.goto(`/apps/${slug}/${path}`);
      const body = page.locator('article.doc');
      await expect(page.locator('[data-skeleton]')).toHaveCount(0);
      for (const [language, name] of [
        ['ja', jaName],
        ['en', enName]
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
      if (path === 'support/' || path === 'sources/') await expect(body).toContainText(examBody);
      if (path === 'privacy/') await expect(body).toContainText('Google ML Kit');
    }
  });
}
