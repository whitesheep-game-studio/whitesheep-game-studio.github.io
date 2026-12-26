import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('all page templates share the landing language control design', async ({ page }, testInfo) => {
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    let landingStyle;
    for (const route of ['/japanese/', '/', '/apps/', '/about/', '/support/', '/privacy/', '/apps/kanjigyeol/', '/apps/jgrammar/privacy/', '/404.html']) {
      await page.goto(route);
      await expect(page.locator('#language-trigger')).toBeEnabled();
      await page.mouse.move(0, 0);
      const style = await page.locator('.language-picker').evaluate((picker) => {
        const button = getComputedStyle(picker.querySelector('.language-trigger'));
        const menu = getComputedStyle(picker.querySelector('.language-menu'));
        return {
          radius: button.borderRadius,
          padding: button.padding,
          gap: button.gap,
          border: button.borderColor,
          background: button.backgroundColor,
          height: button.minHeight,
          font: button.font,
          menuRadius: menu.borderRadius,
          menuBorder: menu.borderColor,
          // The label stays in the accessibility tree and takes no visible room.
          labelBox: ['position', 'width', 'height', 'overflow', 'clipPath'].map((key) => getComputedStyle(picker.querySelector('[data-i18n="lang.label"]'))[key])
        };
      });
      if (route === '/japanese/') landingStyle = style;
      expect(style, `${colorScheme} ${route}`).toEqual(landingStyle);
      expect(style.labelBox).toEqual(['absolute', '1px', '1px', 'hidden', 'inset(50%)']);
      await expect(page.locator('#language-trigger')).toHaveAccessibleName(/^Change language /);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if (route === '/') {
        await page.locator('#language-trigger').click();
        await page.screenshot({ path: testInfo.outputPath(`homepage-picker-${colorScheme}.png`), fullPage: true });
        await page.keyboard.press('Escape');
      }
    }
  }
});

test('SNS landing keeps exactly two apps, public downloads, QR and no global navigation', async ({ page }) => {
  await page.goto('/japanese/');
  await expect(page.locator('[data-japanese-app]')).toHaveCount(2);
  await expect(page.locator('nav')).toHaveCount(0);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('header .brand')).toHaveAttribute('href', '/');
  await expect(page.locator('.japanese-release')).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, follow');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', 'https://whitesheep-game-studio.github.io/assets/japanese/share.png');
  await expect(page.locator('.store-tile[href]')).toHaveCount(4);
  await expect(page.locator('.store-tile:not([href])')).toHaveCount(0);
  await expect(page.locator('[data-japanese-app="jgrammar"] a[href*="com.whitesheep0601.jgrammar"] .store-qr img')).toHaveCount(1);
  for (const image of await page.locator('img').all()) {
    // Mobile engines may defer decoding QR images hidden by the responsive CSS.
    if (!(await image.isVisible())) continue;
    await expect.poll(() => image.evaluate((img) => img.complete && img.naturalWidth > 0), { message: await image.getAttribute('src') }).toBe(true);
  }
  await page.goto('/');
  await expect(page.locator('a[href="/japanese/"]')).toHaveCount(0);
});

test('the language menu offers eight languages by their own names', async ({ page }, testInfo) => {
  for (const route of ['/japanese/', '/']) {
    await page.goto(route);
    for (const locale of ['ko', 'ja', 'en']) {
      await page.locator('#language-trigger').click();
      await page.locator(`[data-language="${locale}"]`).click();
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await page.locator('#language-trigger').click();
      await expect(page.locator('#language-menu [data-language]')).toContainText([
        '한국어',
        'English',
        '日本語',
        'Español',
        'हिन्दी',
        '简体中文',
        '繁體中文',
        'Português (Brasil)'
      ]);
      await expect(page.locator('.language-chevron')).toBeVisible();
      if (route === '/japanese/' && locale === 'ja') {
        await page.screenshot({ path: testInfo.outputPath('language-menu-ja.png'), fullPage: true });
      }
      await page.keyboard.press('Escape');
    }
  }
  await page.goto('/japanese/');
  await page.locator('header .brand').click();
  await expect(page).toHaveURL('/');
});

test('landing translates metadata, persists language and supports Escape', async ({ page }) => {
  await page.goto('/japanese/');
  for (const [locale, title, description] of [
    ['ko', '일상을 채우는 작은 배움', '매일 한 장씩, 일본어에 가까워지는 시간.'],
    ['ja', '日々を満たす、小さな学び', '毎日一枚ずつ、日本語に近づく時間。'],
    ['en', 'Small lessons for everyday life', 'One card a day, a little closer to Japanese.']
  ]) {
    await page.locator('#language-trigger').click();
    await page.locator(`[data-language="${locale}"]`).click();
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.locator('h1')).toHaveText(title);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', description);
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', description);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', await page.title());
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.locator('#language-trigger').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-language="en"]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#language-menu')).toBeHidden();
  await expect(page.locator('#language-trigger')).toBeFocused();
});

test('landing fits small screens and dark mode with accessible downloads', async ({ page }, testInfo) => {
  await page.goto('/japanese/');
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (width === 390) {
      const second = await page.locator('[data-japanese-app="jgrammar"]').boundingBox();
      expect(second.y + second.height).toBeLessThan(844);
      await expect(page.locator('.store-qr')).toHaveCount(4);
      for (const code of await page.locator('.store-qr').all()) await expect(code).toBeHidden();
      await page.screenshot({ path: testInfo.outputPath('japanese-mobile.png'), fullPage: true });
    }
  }
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(result.violations).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath(`japanese-${colorScheme}.png`), fullPage: true });
  }
});

test('Instagram user agent and blocked storage preserve direct store downloads', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 400.0.0.0'
  });
  await context.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get: () => {
        throw new Error('Storage unavailable');
      }
    });
  });
  const page = await context.newPage();
  await page.goto('/japanese/');
  await expect(page.locator('#language-trigger')).toBeEnabled();
  await expect(page.locator('a[href^="https://apps.apple.com/"]')).toHaveCount(2);
  await expect(page.locator('a[href^="https://play.google.com/store/apps/details?"]')).toHaveCount(2);
  await context.close();
});

test('without JavaScript the authored content and downloads remain usable', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/japanese/');
  await expect(page.locator('h1')).toHaveText('일상을 채우는 작은 배움');
  await expect(page.locator('.store-tile[href]')).toHaveCount(4);
  await context.close();
});
