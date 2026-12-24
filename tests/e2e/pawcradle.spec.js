import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
for (const [lang, locked, family] of [
  ['ko', '화면을 잠그거나', '가족 연동 (선택 기능)'],
  ['ja', '画面ロック中', '家族共有（任意機能）'],
  ['en', 'screen locked', 'Family sharing (optional)']
]) {
  test('PawCradle privacy, map credits and family sharing terms in ' + lang, async ({ page }) => {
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

test('PawCradle invitation page opens the app only with a valid code', async ({ page }) => {
  const requests = [];
  page.on('request', (request) => requests.push(request.url()));
  const open = page.locator('[data-invite-open]');
  await page.goto('/apps/pawcradle/invite/#a1b2c3d4e5');
  await expect(open).toHaveAttribute('href', 'pawcradle://invite/A1B2C3D4E5');
  await expect(page.locator('[data-invite-code]')).toHaveText('A1B2C3D4E5');
  expect(requests.some((url) => /a1b2c3d4e5/i.test(new URL(url).pathname + new URL(url).search))).toBe(false);
  expect((await new AxeBuilder({ page }).analyze()).violations.filter((v) => ['critical', 'serious'].includes(v.impact))).toEqual([]);

  await page.goto('/apps/pawcradle/');
  await page.goto('/apps/pawcradle/invite/#javascript:alert(1)');
  await expect(open).toHaveAttribute('href', '/apps/pawcradle/support/');
  await expect(page.locator('[data-invite-code]')).toBeHidden();
});
