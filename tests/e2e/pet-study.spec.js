import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const slug of ['pocket-veterinary', 'pocket-vet-technician', 'pocket-pet-behavior']) {
  test(`${slug} pre-release notices, privacy and study sources`, async ({ page }) => {
    test.setTimeout(120000);
    for (const part of ['', 'privacy/', 'terms/', 'sources/', 'support/']) {
      await page.goto(`/apps/${slug}/${part}`);
      const doc = page.locator('article.doc');
      await expect(page.locator('main h1')).toHaveCount(1);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
      await expect(doc).not.toContainText('[작성 필요]');
      if (part === 'privacy/') {
        await expect(doc).toContainText('Supabase');
        await expect(doc).toContainText('Google AdMob');
        const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
        expect(result.violations.map((v) => v.id)).toEqual([]);
      }
      if (part === 'sources/') await expect(doc.locator('a[href*="law.go.kr"]').first()).toBeVisible();
      for (const lang of ['ko', 'ja', 'en']) {
        await page.locator('#language-trigger').click();
        await page.locator(`[data-language="${lang}"]`).click();
        await expect(page.locator('html')).toHaveAttribute('lang', lang);
        await expect(doc.locator('.meta')).toContainText('2026-12-30');
        if (lang !== 'ko') expect((await doc.innerText()).replaceAll('초록지붕이층집', '')).not.toMatch(/[가-힣]/);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      }
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await page.locator('#language-trigger').click();
      await page.keyboard.press('Escape');
      await expect(page.locator('#language-trigger')).toHaveAttribute('aria-expanded', 'false');
    }
  });
}
