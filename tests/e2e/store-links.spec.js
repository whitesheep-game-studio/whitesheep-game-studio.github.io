import { test, expect } from '@playwright/test';

const hrefs = (page) => page.locator('a.download-option').evaluateAll((links) => links.map((link) => link.getAttribute('href')));

async function choose(page, locale) {
  await page.locator('#language-trigger').click();
  await page.locator(`[data-language="${locale}"]`).click();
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
    const mismatched = await page.locator('a.download-option').evaluateAll(
      (links) =>
        links.filter((link) => {
          const code = link.querySelector('.download-qr');
          if (!code || code.hidden || !link.href.startsWith('https://apps.apple.com/')) return false;
          // The App Store QR may stay only while the link is still the Korean default it was drawn for.
          return code.getAttribute('src') === code.getAttribute('data-src-ko') && link.getAttribute('href') !== link.getAttribute('data-href-ko');
        }).length
    );
    expect(mismatched, locale).toBe(0);
    for (const link of await page.locator('a.download-option[href^="https://apps.apple.com/"]').all()) {
      // Every App Store destination in use today has its own artwork.
      const code = await link.locator('.download-qr').evaluate((img) => ({ hidden: img.hidden, src: img.getAttribute('src') }));
      expect(code.hidden, locale).toBe(false);
      expect(code.src).toMatch(/^\/assets\/japanese\/[0-9a-f]{16}\.svg$/);
    }
    for (const code of await page.locator('.download-qr[hidden]').all()) await expect(code).toBeHidden();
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
