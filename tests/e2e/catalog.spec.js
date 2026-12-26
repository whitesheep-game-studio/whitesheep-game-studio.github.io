import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const registry = JSON.parse(readFileSync(new URL('../../apps.json', import.meta.url), 'utf8'));
const total = registry.length;

test('home is curated and category, filter and detail navigation retain catalog state', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.tiles .tile')).toHaveCount(4);
  const shelves = await page.locator('.app-grid').evaluateAll((grids) => grids.map((grid) => grid.querySelectorAll('[data-app]').length));
  expect(shelves).toHaveLength(4);
  for (const size of shelves) {
    expect(size).toBeGreaterThan(0);
    expect(size).toBeLessThanOrEqual(6);
  }
  expect(await page.locator('[data-app]').count()).toBeLessThan(total);
  await page.locator('.global-nav a[href="/apps/#type=%EA%B2%8C%EC%9E%84"]').click();
  const games = page.locator('#app-type input[value="게임"]');
  await expect(games).toBeChecked();
  await page.locator('#app-platform').selectOption('Windows');
  await page.locator('[data-app]:visible .app-main').click();
  await expect(page).toHaveURL(/\/apps\/cpu-marine\/$/);

  await page.goBack();
  await expect(games).toBeChecked();
  await expect(page.locator('#app-platform')).toHaveValue('Windows');
  await expect(page.locator('[data-app]:visible')).toHaveCount(1);
  await page.reload();
  await expect(games).toBeChecked();
  await expect(page.locator('[data-app]:visible')).toHaveCount(1);
});

test('catalog composes Korean and Japanese queries and returns to the results', async ({ page }) => {
  await page.goto('/apps/');
  const search = page.locator('#app-search');
  const visible = page.locator('[data-app]:visible');
  const next = page.locator('#app-next');
  await expect(visible).toHaveCount(12);
  await next.focus();
  await page.keyboard.press('Enter');
  await expect(visible).toHaveCount(12);
  await expect(page.locator('#app-count')).toBeFocused();
  await expect(page).toHaveURL(/#page=2$/);
  await page.goBack();
  await expect(visible).toHaveCount(12);

  for (const input of ['칸지결', '漢字結']) {
    await search.evaluate((element, value) => {
      element.value = value;
      element.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }));
    }, input);
    await expect(visible).toHaveCount(12);
    await search.dispatchEvent('compositionend');
    await expect(visible).toHaveCount(1);
    await expect(visible).toHaveAttribute('data-slug', 'kanjigyeol');
    expect(new URL(page.url()).search).toBe('');
    await expect(next).toBeHidden();
    await page.locator('#app-reset').click();
  }

  await page.locator('#app-sort').selectOption('name');
  await expect(page).toHaveURL(/#sort=name$/);
  expect(
    await page.locator('#app-list h2').evaluateAll((headings) => {
      const names = headings.map((heading) => heading.textContent);
      const collator = new Intl.Collator(document.documentElement.lang, { numeric: true, sensitivity: 'base' });
      return names.every((name, index) => index === 0 || collator.compare(names[index - 1], name) <= 0);
    })
  ).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(result.violations.filter((issue) => ['serious', 'critical'].includes(issue.impact))).toEqual([]);
});

test('static catalog links remain usable without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  try {
    const page = await context.newPage();
    await page.goto('/apps/');
    await expect(page.locator('#catalog-filters')).toBeHidden();
    await expect(page.locator('#catalog-sort')).toBeHidden();
    await expect(page.locator('#catalog-pagination')).toBeHidden();
    await expect(page.locator('[data-app]:visible')).toHaveCount(total);
    await page.locator('[data-app] a.app-main[href="/apps/cpu-marine/"]').click();
    await page.locator('.local-nav a[href="/apps/cpu-marine/support/"]').click();
    await expect(page).toHaveURL(/\/apps\/cpu-marine\/support\/$/);
  } finally {
    await context.close();
  }
});

test('Solitaire Duo is listed as released on iOS and its App Store link follows the locale', async ({ page }) => {
  await page.goto('/apps/');
  await page.locator('#app-status').selectOption('출시');
  const card = page.locator('[data-slug="solitaire-duo"]');
  await expect(card).toBeVisible();
  await expect(card.locator('a[href*="apps.apple.com"]')).toHaveCount(1);
  await expect(card.locator('a[href*="play.google.com"]')).toHaveCount(0);
  await card.locator('.app-main').click();

  for (const [locale, storefront] of [
    ['ko', 'kr'],
    ['ja', 'jp'],
    ['en', 'us']
  ]) {
    await page.locator('#language-trigger').click();
    await page.locator('[data-language="' + locale + '"]').click();
    await expect(page.locator('main .store-tile[data-store="iOS"]')).toHaveAttribute('href', 'https://apps.apple.com/' + storefront + '/app/id6835057221');
    await expect(page.locator('main a[href*="play.google.com"]')).toHaveCount(0);
  }
});
