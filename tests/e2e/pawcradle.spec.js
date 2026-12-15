import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
for (const [lang, locked, family] of [
  ['ko', '화면을 잠그거나', '기기 내 가족 목록'],
  ['ja', '画面ロック中', '端末内の家族リスト'],
  ['en', 'screen locked', 'Local family lists']
]) {
  test('PawCradle privacy, map credits and local family terms in ' + lang, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem('whitesheep-language', value), lang);
    for (const route of ['privacy', 'sources', 'terms']) {
      await page.goto('/apps/pawcradle/' + route + '/');
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.locator('h1')).toHaveCount(1);
      const body = page.locator('article');
      await expect(body).toContainText('Apple');
      await expect(body).toContainText('OpenStreetMap');
      if (route === 'privacy') {
        await expect(body).toContainText(locked);
        await expect(body).toContainText(family);
        await expect(body).toContainText('1.1.0');
        expect((await new AxeBuilder({ page }).analyze()).violations.filter((v) => ['critical', 'serious'].includes(v.impact))).toEqual([]);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  });
}
