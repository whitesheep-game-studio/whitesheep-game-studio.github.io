import { test, expect } from '@playwright/test';

const accounts = [
  ['Instagram', 'https://www.instagram.com/kanjigyeol/'],
  ['Facebook', 'https://www.facebook.com/profile.php?id=61597261311621'],
  ['Threads', 'https://www.threads.com/@kanjigyeol'],
  ['X', 'https://x.com/kanjigyeol'],
  ['YouTube', 'https://www.youtube.com/@kanjigyeol']
];

test('only the Japanese landing page shows the five SNS links in the footer', async ({ page }) => {
  await page.goto('/japanese/');
  const links = page.locator('footer .social-links a');
  await expect(links).toHaveCount(accounts.length);
  expect(await links.evaluateAll((items) => items.map((a) => a.getAttribute('href')))).toEqual(accounts.map(([, url]) => url));
  for (const link of await links.all()) {
    await expect(link.locator('svg')).toBeVisible();
    const box = await link.boundingBox();
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  for (const route of ['/', '/apps/', '/about/', '/support/', '/privacy/', '/apps/kanjigyeol/', '/apps/jgrammar/', '/404.html']) {
    await page.goto(route);
    await expect(page.locator('footer .social-links')).toHaveCount(0);
  }
});

test('SNS link names follow the selected language', async ({ page }) => {
  await page.goto('/japanese/');
  for (const [locale, app] of [
    ['ja', '漢字結'],
    ['en', 'KanjiGyeol'],
    ['ko', '칸지결']
  ]) {
    await page.locator('#language-trigger').click();
    await page.locator(`[data-language="${locale}"]`).click();
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    const labels = await page.locator('footer .social-links a').evaluateAll((items) => items.map((a) => a.getAttribute('aria-label')));
    expect(labels).toEqual(accounts.map(([name]) => `${app} ${name}`));
  }
});
