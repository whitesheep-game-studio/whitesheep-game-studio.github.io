import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';

const hrefs = (page) => page.locator('a.store-tile').evaluateAll((links) => links.map((link) => link.getAttribute('href')));

async function choose(page, locale) {
  await page.locator('#language-trigger').click();
  await page.locator(`[data-language="${locale}"]`).click();
  // The dictionary is downloaded first; links change together with the page language.
  await expect(page.locator('html')).toHaveAttribute('lang', locale);
}

test('store links and App Store QR codes follow the selected language', async ({ page }) => {
  await page.goto('/japanese/');
  await choose(page, 'ko');
  const korean = await hrefs(page);
  expect(korean[0]).toContain('apps.apple.com/kr/');
  expect(korean[1]).toBe('https://play.google.com/store/apps/details?id=com.whitesheep0601.kanji');
  expect(korean[2]).toContain('apps.apple.com/kr/');

  await choose(page, 'ja');
  const japanese = await hrefs(page);
  expect(japanese[0]).toContain('apps.apple.com/jp/');
  expect(japanese[1]).toContain('&hl=ja');
  expect(japanese[2]).toContain('apps.apple.com/jp/');

  await choose(page, 'en');
  const english = await hrefs(page);
  expect(english[0]).toBe(korean[0]); // not on sale in the US storefront
  expect(english[1]).toContain('&hl=en');
  expect(english[2]).toContain('apps.apple.com/us/');

  await page.reload();
  await expect.poll(() => hrefs(page)).toEqual(english);
  await choose(page, 'ko');
  expect(await hrefs(page)).toEqual(korean);
});

test('a visible QR code always matches the link beside it', async ({ page }) => {
  await page.goto('/japanese/');
  for (const locale of ['ko', 'ja', 'en']) {
    await choose(page, locale);
    const links = page.locator('a.store-tile');
    await expect(links).toHaveCount(4);
    for (const link of await links.all()) {
      const code = link.locator('.store-qr img');
      await expect(code).toBeVisible({ visible: page.viewportSize().width > 640 });
      // QR codes carry no storefront or page language: the scanning phone picks its own.
      const scanned = (await link.getAttribute('href')).replace(/(apps\.apple\.com)\/[a-z]{2}\/app\/(?:[^/]+\/)?/, '$1/app/').replace(/&hl=[\w-]+$/, '');
      await expect(code, `${locale} ${scanned}`).toHaveAttribute('src', '/assets/go/' + createHash('sha256').update(scanned).digest('hex').slice(0, 16) + '.svg');
    }
  }
});

for (const [browserLocale, storefront] of [
  ['ja-JP', '/jp/'],
  ['en-US', '/us/']
]) {
  test(`a ${browserLocale} browser starts with the matching storefront`, async ({ browser }) => {
    const context = await browser.newContext({ locale: browserLocale });
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:8765/japanese/');
    await expect(page.locator('a[href^="https://apps.apple.com/"]').last()).toHaveAttribute('href', new RegExp(storefront));
    await context.close();
  });
}
