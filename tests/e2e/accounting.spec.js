import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { createHash } from 'node:crypto';

test('CPA and CTA downloads match all seven apps and the selected storefront', async ({ page }) => {
  await page.goto('/cpa-cta/');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, follow');
  await expect(page.locator('.exam-card')).toHaveCount(7);
  for (const [lang, country] of [
    ['ko', 'kr'],
    ['ja', 'jp'],
    ['en', 'us']
  ]) {
    await page.locator('#language-trigger').click();
    await page.locator('[data-language="' + lang + '"]').click();
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    if (lang !== 'ko') {
      expect(await page.locator('main').innerText()).not.toMatch(/[가-힣]/u);
      expect(await page.title()).not.toMatch(/[가-힣]/u);
    }
    const links = await page
      .locator('.exam-card a')
      .evaluateAll((items) => items.map((a) => [a.closest('article').id, a.href, a.querySelector('.download-qr').getAttribute('src')]));
    expect(links.map((row) => row[0])).toEqual(['pocket-cpa-cta', 'ac', 'tax', 'claw', 'fi', 'ec', 'audit']);
    expect(new Set(links.map((row) => row[1])).size).toBe(7);
    for (const [, href, src] of links) {
      expect(href).toContain('https://apps.apple.com/' + country + '/app/id');
      expect(src).toBe('/assets/cpa-cta/' + createHash('sha256').update(href).digest('hex').slice(0, 16) + '.svg');
    }
  }
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  for (const width of [320, 390, 768, 920, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.locator('.download-qr').first()).toBeVisible({ visible: width > 760 });
  }
  await page.emulateMedia({ colorScheme: 'dark' });
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
});
