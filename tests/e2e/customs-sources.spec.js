import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('customs sources explain exam study and retain official links in every language', async ({ page }) => {
  await page.goto('/apps/pocket-customs/support/');
  await page.locator('article a[href="/apps/pocket-customs/sources/"]').click();
  for (const [language, notice] of [
    ['ko', '비공식 학습 앱'],
    ['ja', '非公式学習アプリ'],
    ['en', 'unofficial study app']
  ]) {
    await page.locator('#language-trigger').click();
    await page.locator(`[data-language="${language}"]`).click();
    await expect(page.locator('article')).toContainText(notice);
    await expect(page.locator('article a[href="https://www.q-net.or.kr/site/customs"]')).toHaveCount(1);
    await expect(page.locator('article a[href="https://www.law.go.kr/법령/관세법"]')).toHaveCount(1);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    await expect(page.locator('article')).toContainText(notice);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
