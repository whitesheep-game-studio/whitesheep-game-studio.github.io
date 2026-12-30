import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

const registry = JSON.parse(readFileSync(new URL('../../apps.json', import.meta.url), 'utf8'));
const released = ['memory-forest', 'tiny-train-station', 'number-vault', 'sock-pairs', 'perfect-landing'];

const games = {
  'memory-forest': { ko: '기억의 숲', ja: '記憶の森', en: 'Memory Forest' },
  'tiny-train-station': { ko: '꼬마 기차역', ja: '小さな駅', en: 'Tiny Train Station' },
  'number-vault': { ko: '숫자 금고', ja: '数字の金庫', en: 'Number Vault' },
  'sock-pairs': { ko: '양말 짝꿍', ja: 'くつしたペア', en: 'Sock Pairs' },
  'color-signal': { ko: '컬러 신호등', ja: 'カラー信号', en: 'Color Signal' },
  'perfect-landing': { ko: '완벽한 착지', ja: 'ぴったり着陸', en: 'Perfect Landing' },
  'raindrop-guardians': { ko: '빗방울 수호대', ja: '雨粒ガード隊', en: 'Raindrop Guardians' },
  'mori-sudoku': { ko: '모리 스도쿠', ja: 'モリのナンプレ', en: 'Mori Sudoku' },
  'space-docking': { ko: '우주 도킹', ja: '宇宙ドッキング', en: 'Space Docking' },
  'little-forest-keeper': { ko: '작은 숲의 관리자', ja: '小さな森の番人', en: 'Little Forest Keeper' },
  'mini-golf-island': { ko: '미니 골프섬', ja: 'ミニゴルフ島', en: 'Mini Golf Island' }
};

for (const [slug, names] of Object.entries(games)) {
  test(`${slug} privacy and support pages are fully translated and fit the screen`, async ({ page }) => {
    for (const part of ['', 'privacy/', 'support/', 'sources/', 'terms/']) {
      await page.goto(`/apps/${slug}/${part}`);
      for (const language of ['ja', 'en', 'ko']) {
        await page.locator('#language-trigger').click();
        await page.locator(`[data-language="${language}"]`).click();
        await expect(page.locator('h1')).toContainText(names[language]);
        if (language !== 'ko') {
          // The operator's registered name stays in Korean.
          const text = (await page.locator('main').innerText()).replaceAll('초록지붕이층집', '');
          expect(text).not.toMatch(/[가-힣]/u);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
      }
      const links = page.locator('main a[href*="apps.apple.com"], main a[href*="play.google.com"]');
      if (released.includes(slug)) {
        // The loop ends in Korean, so the authored Korean storefront is expected.
        await expect(links).toHaveCount(1);
        await expect(links).toHaveAttribute('href', registry.find((app) => app.slug === slug).app_store_url);
      } else {
        await expect(links).toHaveCount(0);
      }
    }
  });
}
