import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const registry = JSON.parse(readFileSync(new URL('../../apps.json', import.meta.url), 'utf8'));
const total = registry.length;
const upcoming = registry.filter((app) => app.status === '출시 예정').length;
const released = registry.filter((app) => app.status === '출시').length;
test('language selection waits for initialization when the translation script loads slowly', async ({ page }) => {
  let releaseScript;
  const ready = new Promise((resolve) => {
    releaseScript = resolve;
  });
  await page.route('**/i18n.js*', async (route) => {
    await ready;
    await route.continue();
  });
  try {
    await page.goto('/apps/kanjigyeol/privacy/', { waitUntil: 'commit' });
    await expect(page.locator('#language-trigger')).toBeVisible();
    await expect(page.locator('#language-trigger')).toBeDisabled();
    releaseScript();
    await expect(page.locator('#language-trigger')).toBeEnabled();
    await page.locator('#language-trigger').click();
    await page.locator('[data-language="en"]').click();
    await expect(page.locator('h1')).toHaveText('KanjiGyeol Privacy Policy');
  } finally {
    releaseScript();
  }
});

test('language switching translates homepage and persists', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#language-menu')).toBeHidden();
  await page.locator('#language-trigger').click();
  await page.locator('[data-language="en"]').click();
  await expect(page.locator('h1')).toContainText('Games & apps in one place');
  await page.reload();
  await expect(page.locator('h1')).toContainText('Games & apps in one place');
  await page.locator('#language-trigger').click();
  await page.locator('[data-language="ja"]').click();
  await expect(page.locator('h1')).toContainText('ゲームとアプリを、ひとつの場所で');
});
test('app search and mobile layout', async ({ page }) => {
  await page.goto('/apps/');
  await expect(page.locator('[data-app]')).toHaveCount(total);
  await page.locator('#app-search').fill('nothing-found-123');
  await expect(page.locator('[data-app]:visible')).toHaveCount(0);
  await page.locator('#app-search').fill('');
  await expect(page.locator('[data-app]:visible')).toHaveCount(12);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});
test('homepage accessibility', async ({ page }) => {
  await page.goto('/');
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(result.violations.filter((v) => ['serious', 'critical'].includes(v.impact))).toEqual([]);
});

test('localized counts preserve filters and update in all three languages', async ({ page }) => {
  await page.goto('/apps/');
  await page.locator('#language-trigger').click();
  await page.locator('[data-language="en"]').click();
  await page.locator('#app-status').selectOption('출시 예정');
  await expect(page.locator('[data-app]:visible')).toHaveCount(12);
  await expect(page.locator('#app-count')).toHaveText(`${upcoming} / ${total} total`);
  await page.locator('#app-search').fill('no-match-ci');
  await expect(page.locator('#app-count')).toHaveText(`0 / ${total} total`);
  await page.locator('#language-trigger').click();
  await page.locator('[data-language="ja"]').click();
  await expect(page.locator('#app-count')).toHaveText(`全${total}件中0件`);
  await expect(page.locator('#app-search')).toHaveValue('no-match-ci');
  await page.locator('#app-search').fill('');
  await expect(page.locator('#app-count')).toHaveText(`全${total}件中${upcoming}件`);
  await page.locator('#app-status').selectOption('출시');
  await expect(page.locator('[data-app]:visible')).toHaveCount(12);
  await page.locator('#language-trigger').click();
  await page.locator('[data-language="ko"]').click();
  await expect(page.locator('#app-count')).toHaveText(`${released}개 / 전체 ${total}개`);
});

// Live on the App Store with ads from 1.1.0: these policies carry an update date instead of the pre-release notice.
const livePolicies = new Set(['logis', 'house', 'food-study', 'gamedev-study']);
const policyMeta = (slug, language) =>
  (livePolicies.has(slug) ? { ko: '최종 갱신 2026년 12월 19일', en: 'Last updated December 19, 2026' } : { ko: '출시 전 안내', en: 'Pre-release notice' })[language];

test('release candidates publish only draft policy and support content, with app-specific purchase handling', async ({ page }) => {
  const candidates = [
    ['yarn', 'com.whitesheep0601.yarn', 'Yarn Worm Rescue', '毛糸ムシ救出', 'Yarn Worm Rescue', false],
    ['logis', 'com.whitesheep0601.logisstudy', 'Pocket Logistics & Distribution Manager', 'ポケット物流・流通管理士', '포켓 물류, 유통관리사', true],
    ['house', 'com.whitesheep0601.housestudy', 'Pocket Real Estate Agent & Housing Manager', 'ポケット公認仲介士・住宅管理士補', '포켓 공인중개사, 주택관리사보', true]
  ];
  for (const [slug, packageName, enName, jaName, koName, acceptsTips] of candidates) {
    await page.goto(`/apps/${slug}/support/`);
    const body = page.locator('article.doc');
    await page.locator('#language-trigger').click();
    await page.locator('[data-language="ko"]').click();
    await expect(body.locator('h1')).toHaveText(`${koName} 지원`);
    await expect(body.locator('a[href="mailto:whitesheep0601@gmail.com"]')).toHaveCount(1);
    await body.locator(`a[href="/apps/${slug}/privacy/"]`).click();
    await expect(body).toContainText(packageName);
    await expect(body).toContainText(policyMeta(slug, 'ko'));
    await expect(body.getByRole('heading', { name: '선택적 인앱 결제' })).toHaveCount(acceptsTips ? 1 : 0);
    await page.locator('#language-trigger').click();
    await page.locator('[data-language="ja"]').click();
    await expect(body.locator('h1')).toHaveText(`${jaName} プライバシーポリシー`);
    await page.locator('#language-trigger').click();
    await page.locator('[data-language="en"]').click();
    await expect(body.locator('h1')).toHaveText(`${enName} Privacy Policy`);
    await expect(body).toContainText(policyMeta(slug, 'en'));
    if (livePolicies.has(slug)) await expect(body).toContainText('Google AdMob');
    await expect(body.getByRole('heading', { name: 'Optional in-app purchases' })).toHaveCount(acceptsTips ? 1 : 0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    await page.reload();
    await expect(body.locator('h1')).toHaveText(`${enName} Privacy Policy`);
  }
});

test('in-development apps show draft pages in every language without claiming a release', async ({ page }) => {
  const drafts = [
    ['soldier', '군인의 삶', '兵士の人生', 'The Life of a Soldier', 'com.whitesheep0601.soldier'],
    ['design-study', '매일매일 디자인 공부', '毎日 デザインの勉強', 'Daily Design Study', 'com.whitesheep0601.designstudy'],
    ['food-study', '매일매일 음식공부', '毎日 食の勉強', 'Daily Food Study', 'com.whitesheep0601.foodstudy'],
    ['gamedev-study', '매일매일 게임개발 공부', '毎日 ゲーム開発の勉強', 'Daily Game Dev Study', 'com.whitesheep0601.gamedevstudy'],
    ['screw', '나사 풀기 3D', 'ネジはずし3D', 'Screw Fall 3D', null],
    ['chronicle', '강호삼협전', '江湖三侠伝', 'Three Heroes of the Jianghu', null],
    ['cpu-marine', 'CPU Marine', 'CPU Marine', 'CPU Marine', null]
  ];
  await page.goto('/apps/');
  for (const [language, label] of [
    ['ko', '개발 중'],
    ['en', 'In development']
  ]) {
    await page.locator('#language-trigger').click();
    await page.locator(`[data-language="${language}"]`).click();
    for (const [slug] of drafts) {
      const card = page.locator(`[data-app]:has(a[href="/apps/${slug}/"])`);
      await expect(card.locator('.status')).toHaveText(label);
      await expect(card.locator('.store-links')).toHaveCount(0);
    }
  }
  for (const [slug, koName, jaName, enName, packageName] of drafts) {
    await page.goto(`/apps/${slug}/privacy/`);
    const body = page.locator('article.doc');
    await page.locator('#language-trigger').click();
    await page.locator('[data-language="ko"]').click();
    await expect(body.locator('h1')).toHaveText(`${koName} 개인정보처리방침`);
    await expect(body).toContainText(policyMeta(slug, 'ko'));
    if (packageName) await expect(body).toContainText(packageName);
    else await expect(body).not.toContainText('앱 ID');
    await page.locator('#language-trigger').click();
    await page.locator('[data-language="ja"]').click();
    await expect(body.locator('h1')).toHaveText(`${jaName} プライバシーポリシー`);
    await page.locator('#language-trigger').click();
    await page.locator('[data-language="en"]').click();
    await expect(body.locator('h1')).toHaveText(`${enName} Privacy Policy`);
    await expect(body).toContainText(policyMeta(slug, 'en'));
    if (livePolicies.has(slug)) await expect(body).toContainText('Google AdMob');
    const leftover = await body.evaluate((article) => article.innerText.replaceAll('초록지붕이층집', ''));
    expect(leftover).not.toMatch(/[가-힣]/);
    await page.goto(`/apps/${slug}/`);
    await expect(page.locator('article.doc .status')).toHaveText('In development');
  }
});

test('app privacy policy preserves data and advertising boundaries in every language', async ({ page }) => {
  await page.goto('/apps/kanjigyeol/privacy/');
  const article = page.locator('article.doc');
  for (const [locale, title, retention, scope, tabTitle] of [
    ['ko', '칸지결 개인정보처리방침', '90일 이내', '운영자 자체 홍보 배너는 1.1.0에서 표시하지 않습니다', '칸지결 · 개인정보 안내 · WhiteSheep Game Studio'],
    ['ja', '漢字結 プライバシーポリシー', '90日以内', '運営者独自の宣伝バナーは、1.1.0では表示しません', '漢字結 · プライバシーポリシー · WhiteSheep Game Studio'],
    ['en', 'KanjiGyeol Privacy Policy', 'within 90 days', 'is no longer shown from 1.1.0', 'KanjiGyeol · Privacy Policy · WhiteSheep Game Studio']
  ]) {
    await page.locator('#language-trigger').click();
    await page.locator(`[data-language="${locale}"]`).click();
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(article.locator('h1')).toHaveText(title);
    await expect(page).toHaveTitle(tabTitle);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', tabTitle);
    await expect(article).toContainText(retention);
    await expect(article).toContainText(scope);
    await expect(article.locator('h2')).toHaveCount(12);
    await expect(article.locator('a[href="mailto:whitesheep0601@gmail.com"]')).toHaveCount(1);
    await expect(article).not.toContainText('이 페이지를 스토어 제출용 최종 방침으로 사용하지 않습니다');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  }
  await page.reload();
  await expect(article.locator('h1')).toHaveText('KanjiGyeol Privacy Policy');
  await expect(page).toHaveTitle('KanjiGyeol · Privacy Policy · WhiteSheep Game Studio');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', 'Find WhiteSheep Game Studio games, apps, updates, and support in one place.');
  await page.locator('#language-trigger').click();
  await page.locator('[data-language="ko"]').click();
  await expect(article.locator('h1')).toHaveText('칸지결 개인정보처리방침');
  await expect(page).toHaveTitle('칸지결 · 개인정보 안내 · WhiteSheep Game Studio');
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(results.violations.filter((v) => ['serious', 'critical'].includes(v.impact))).toEqual([]);
});

const APP_STORE_HREF = 'https://apps.apple.com/kr/app/%EC%B9%B8%EC%A7%80%EA%B2%B0/id6832132208';
const PLAY_STORE_HREF = 'https://play.google.com/store/apps/details?id=com.whitesheep0601.kanji';
for (const [locale, status, label, playLabel] of [
  ['ko', 'iOS · Android 출시', 'App Store에서 다운로드', 'Google Play에서 다운로드'],
  ['ja', 'iOS・Android 公開済み', 'App Storeからダウンロード', 'Google Playでダウンロード'],
  ['en', 'iOS and Android released', 'Download on the App Store', 'Get it on Google Play']
]) {
  test(`released iOS and Android store links and icons in ${locale}`, async ({ page }) => {
    await page.goto('/');
    await page.locator('#language-trigger').click();
    await page.locator(`[data-language="${locale}"]`).click();
    for (const route of ['/', '/apps/', '/apps/kanjigyeol/']) {
      await page.goto(route);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      const app = route === '/apps/kanjigyeol/' ? page.locator('main') : page.locator('[data-slug="kanjigyeol"]');
      const badge = app.getByRole('link', { name: label, exact: true }).first();
      const playBadge = app.getByRole('link', { name: playLabel, exact: true }).first();
      await expect(badge).toHaveAttribute('href', APP_STORE_HREF);
      await expect(playBadge).toHaveAttribute('href', PLAY_STORE_HREF);
      await expect(app.locator('.status').first()).toHaveText(status);
      await expect(badge.locator('img')).toBeVisible();
      await expect(playBadge.locator('img')).toBeVisible();
      const icon = app.locator('img[src="/assets/kanjigyeol/icon.svg"]').first();
      await expect(icon).toBeVisible();
      await icon.scrollIntoViewIfNeeded();
      expect(await icon.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
      expect(await badge.locator('img').evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
      expect(await playBadge.locator('img').evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await expect(app.locator('a[href*="play.google.com"]')).toHaveCount(1);
    }
    await page.goto('/apps/kanjigyeol/');
    await expect(page.locator('.store-links')).toHaveCount(1);
    await playBadgeFocus(page, playLabel);
  });
}

async function playBadgeFocus(page, playLabel) {
  const playBadge = page.getByRole('link', { name: playLabel, exact: true }).first();
  await playBadge.focus();
  await expect(playBadge).toBeFocused();
}

test('only released Android apps link to Google Play', async ({ page }) => {
  await page.goto('/apps/');
  for (const slug of ['jgrammar', 'itcert']) {
    const card = page.locator(`article.app:has(a.app-main[href="/apps/${slug}/"])`);
    await expect(card.locator('a[href*="apps.apple.com"]')).toHaveCount(1);
    await expect(card.locator('a[href*="play.google.com"]')).toHaveCount(slug === 'jgrammar' ? 1 : 0);
  }
  await expect(page.locator('a[href*="play.google.com"]')).toHaveCount(2);
});

const IOS_AD_POLICIES = { ac: '1.3.0', fi: '1.1.0', tax: '1.3.0', claw: '1.3.0', audit: '1.2.0' };

test('released iOS study apps show iOS release status, App Store links, and translated policies', async ({ page }) => {
  const apps = [
    ['itkcert', '포켓 IT 자격증 공부', '韓国IT国家資格勉強', 'Korean IT Certification Study'],
    ['ac', '매일매일 회계학', '毎日会計学', 'Daily Accounting'],
    ['fi', '매일매일 재무관리', '毎日財務管理', 'Daily Finance'],
    ['ec', '매일매일 경제학', '毎日経済学', 'Daily Economics'],
    ['tax', '매일매일 세법', '毎日税法', 'Daily Tax Law'],
    ['claw', '매일매일 상법', '毎日商法', 'Daily Commercial Law'],
    ['audit', '매일매일 회계감사', '毎日会計監査', 'Daily Auditing'],
    ['safetyengineer', '포켓 안전자격증 공부', '安全衛生国家資格勉強', 'Safety Certification Study']
  ];
  await page.goto('/');
  for (const [index, locale, status, storefront, privacy, draft] of [
    [1, 'ko', 'iOS 출시 · Android 출시 예정', 'kr', '개인정보처리방침', '이 방침은 출시 전 안내이며 앱 출시와 함께 확정됩니다.'],
    [2, 'ja', 'iOS 公開済み · Android 公開予定', 'jp', 'プライバシーポリシー', '本ポリシーは公開前のご案内であり、アプリの公開に合わせて確定します。'],
    [3, 'en', 'iOS released · Android coming soon', 'us', 'Privacy Policy', 'This policy is a pre-release notice and will be finalized with the app release.']
  ]) {
    await page.locator('#language-trigger').click();
    await page.locator(`[data-language="${locale}"]`).click();
    for (const app of apps) {
      await page.goto(`/apps/${app[0]}/`);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page).toHaveTitle(`${app[index]} · WhiteSheep Game Studio`);
      await expect(page.locator('.hero .status')).toHaveText(status);
      await expect(page.locator('.hero .store-badge')).toHaveAttribute('href', new RegExp(`^https://apps\\.apple\\.com/${storefront}/app/id[0-9]+$`));
      await expect(page.locator('a[href*="play.google.com"]')).toHaveCount(0);
      const icon = page.locator('.hero-mark img');
      expect(await icon.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
      await page.goto(`/apps/${app[0]}/privacy/`);
      await expect(page.locator('article.doc h1')).toHaveText(`${app[index]} ${privacy}`);
      if (app[0] === 'ec') {
        // The economics policy is final: no draft wording, with the reminder and widget disclosed.
        await expect(page.locator('article.doc .note')).toHaveCount(0);
        const policy = await page.locator('article.doc').innerText();
        expect(policy).not.toMatch(/초안|ドラフト|draft/iu);
        // The app has no in-app menu to change ad consent.
        expect(policy).not.toMatch(/동의 선택을 변경|同意の選択を変更|change consent choices/iu);
        expect(policy).toMatch({ ko: /학습 알림[^]*홈 화면 위젯/u, ja: /学習リマインダー[^]*ウィジェット/u, en: /study reminder[^]*widget/u }[locale]);
      } else if (IOS_AD_POLICIES[app[0]]) {
        // These policies are final and disclose iOS AdMob ads, the 24-hour reward and an ad-free Android app.
        await expect(page.locator('article.doc .note')).toHaveCount(0);
        const policy = await page.locator('article.doc').innerText();
        expect(policy).not.toMatch(/초안|ドラフト|draft|광고 SDK가 없습니다|広告SDKはありません|advertising SDK/iu);
        expect(policy).toContain(`iOS ${IOS_AD_POLICIES[app[0]]}`);
        expect(policy).toMatch(
          {
            ko: /AdMob[^]*24시간[^]*Android 앱은 광고를 표시하지 않습니다/u,
            ja: /AdMob[^]*24時間[^]*Android版は広告を表示しません/u,
            en: /AdMob[^]*24 hours[^]*The Android app shows no ads/u
          }[locale]
        );
      } else {
        await expect(page.locator('article.doc .note')).toHaveText(draft);
      }
      if (locale !== 'ko') expect((await page.locator('article.doc').innerText()).replaceAll('초록지붕이층집', '')).not.toMatch(/[가-힣]/u);
    }
  }
});

test('Solitaire Duo privacy policy is finalized with display theme and iOS backup disclosure in ko/ja/en', async ({ page }) => {
  await page.goto('/apps/solitaire-duo/privacy/');
  for (const [locale, heading, expected] of [
    ['ko', 'Solitaire Duo 개인정보처리방침', /화면 테마[^]*Documents[^]*iCloud/u],
    ['ja', 'Solitaire Duo プライバシーポリシー', /画面テーマ[^]*Documents[^]*iCloud/u],
    ['en', 'Solitaire Duo Privacy Policy', /Display theme[^]*Documents[^]*iCloud/u]
  ]) {
    await page.locator('#language-trigger').click();
    await page.locator(`[data-language="${locale}"]`).click();
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.locator('article.doc h1')).toHaveText(heading);
    await expect(page.locator('article.doc .note')).toHaveCount(0);
    const policy = await page.locator('article.doc').innerText();
    expect(policy).not.toMatch(/초안|ドラフト|draft|출시 시점에 확인|公開時に確認/iu);
    expect(policy).toMatch(expected);
    if (locale !== 'ko') expect(policy).not.toMatch(/[가-힣]/u);
  }
});
