import { test, expect } from '@playwright/test';

const apps = [
  ['pocket-fire-safety-manager', 'Pocket Fire Safety Manager', 'ポケット消防安全管理者', 'Korea Fire Safety Institute'],
  ['pocket-disaster-prevention', 'Pocket Disaster Prevention', 'ポケット防災技士', 'HRD Korea'],
  ['pocket-business-continuity', 'Pocket Business Continuity', 'ポケット企業災害管理士', 'Business Disaster Mitigation Association'],
  ['pocket-laboratory-safety', 'Pocket Laboratory Safety', 'ポケット研究室安全管理士', 'Korea Productivity Center'],
  ['pocket-wireless-equipment', 'Pocket Radio Equipment', 'ポケット無線設備技士', 'Korea Communications Agency'],
  ['pocket-broadcasting-communication', 'Pocket Broadcasting Engineer', 'ポケット放送通信技士', 'Korea Communications Agency'],
  ['pocket-radio-electronic-communication', 'Pocket Radio Communication', 'ポケット電波電子通信技士', 'Korea Communications Agency'],
  ['pocket-telecommunication-master', 'Pocket Telecom Master', 'ポケット通信設備技能長', 'Korea Communications Agency'],
  ['pocket-radio-operator', 'Pocket Radio Operator', 'ポケット無線通信士', 'Korea Communications Agency'],
  ['pocket-amateur-radio', 'Pocket Amateur Radio', 'ポケットアマチュア無線技士', 'Korea Communications Agency'],
  ['pocket-hvac', 'Pocket HVAC Engineer', 'ポケット空調冷凍機械技士', 'HRD Korea'],
  ['pocket-beauty', 'Pocket Beauty License', 'ポケット美容師', 'HRD Korea'],
  ['pocket-interior-architecture', 'Pocket Interior Architecture', 'ポケット室内建築技士', 'HRD Korea'],
  ['pocket-building-services', 'Pocket Building Services', 'ポケット建築設備技士', 'HRD Korea'],
  ['pocket-automotive', 'Pocket Automotive Service', 'ポケット自動車整備技士', 'HRD Korea'],
  ['pocket-welding', 'Pocket Welding Engineer', 'ポケット溶接技士', 'HRD Korea'],
  ['pocket-facility-maintenance', 'Pocket Facility Maintenance', 'ポケット設備保全技士', 'HRD Korea'],
  ['pocket-environment', 'Pocket Air & Environment', 'ポケット大気環境技士', 'HRD Korea'],
  ['pocket-fire-investigation', 'Pocket Fire Investigation', 'ポケット火災鑑識評価技士', 'HRD Korea'],
  ['pocket-information-systems-auditor', 'Pocket IT Systems Auditor (KR)', 'ポケット情報システム監理士', 'exam body'],
  ['pocket-sql-data-architecture', 'Pocket SQL & Data Architecture', 'ポケットSQL・データアーキテクチャ', 'Korea Data Agency'],
  ['pocket-big-data-analysis', 'Pocket Big Data Analysis', 'ポケットビッグデータ分析技士', 'Korea Data Agency'],
  ['pocket-machining-metrology', 'Pocket Machining Master', 'ポケット機械加工技能長', 'HRD Korea'],
  ['pocket-livestock', 'Pocket Livestock Engineer', 'ポケット畜産技士', 'HRD Korea'],
  ['pocket-floristry', 'Pocket Floral Design', 'ポケット花き装飾技士', 'HRD Korea'],
  ['pocket-metallurgy', 'Pocket Metallic Materials', 'ポケット金属材料技士', 'HRD Korea'],
  ['pocket-construction-machinery-repair', 'Pocket Heavy Equipment Repair', 'ポケット建設機械整備技士', 'HRD Korea'],
  ['pocket-mold-engineering', 'Pocket Mold & Die Design', 'ポケット射出金型技士', 'HRD Korea'],
  ['pocket-embedded-systems', 'Pocket Embedded Systems', 'ポケット組込み技士', 'HRD Korea'],
  ['pocket-concrete', 'Pocket Concrete Engineer', 'ポケットコンクリート技士', 'HRD Korea'],
  ['pocket-semiconductor-maintenance', 'Pocket Semiconductor Equipment', 'ポケット半導体設備保全技能士', 'HRD Korea'],
  ['pocket-traffic', 'Pocket Traffic Engineer', 'ポケット交通技士', 'HRD Korea'],
  ['pocket-survey', 'Pocket Surveying Engineer', 'ポケット測量技士', 'HRD Korea'],
  ['pocket-cadastral', 'Pocket Cadastral Engineer', 'ポケット地籍技士', 'HRD Korea'],
  ['pocket-agricultural-machinery', 'Pocket Farm Machinery', 'ポケット農業機械技士', 'HRD Korea'],
  ['pocket-railway-operations', 'Pocket Railway Operations', 'ポケット鉄道運送産業技士', 'HRD Korea'],
  ['pocket-geology', 'Pocket Applied Geology', 'ポケット応用地質技士', 'HRD Korea'],
  ['pocket-shipbuilding', 'Pocket Shipbuilding', 'ポケット造船技士', 'HRD Korea'],
  ['pocket-ecology-biodiversity', 'Pocket Ecological Restoration', 'ポケット自然生態復元技士', 'HRD Korea'],
  ['pocket-nuclear', 'Pocket Nuclear Engineer', 'ポケット原子力技士', 'exam body'],
  ['pocket-nursing-assistant', 'Pocket Nursing Assistant', 'ポケット看護助務士', 'exam body'],
  ['pocket-research', 'Pocket Social Survey Analyst', 'ポケット社会調査分析士', 'HRD Korea'],
  ['pocket-consumer-counseling', 'Pocket Consumer Counselor', 'ポケット消費者専門相談士', 'HRD Korea'],
  ['pocket-piping', 'Pocket Piping Engineer', 'ポケット配管産業技士', 'HRD Korea'],
  ['pocket-additive-manufacturing', 'Pocket 3D Printer Technician', 'ポケット3Dプリンター運用技能士', 'HRD Korea'],
  ['pocket-agriculture', 'Pocket Organic Farming', 'ポケット有機農業技士', 'HRD Korea'],
  ['pocket-biomedical-engineering', 'Pocket Biomedical Engineering', 'ポケット医用工学技士', 'HRD Korea'],
  ['pocket-medical-tourism', 'Pocket Medical Tourism', 'ポケット国際医療観光', 'HRD Korea'],
  ['pocket-textile', 'Pocket Textile Engineer', 'ポケット繊維技士', 'HRD Korea'],
  ['pocket-construction-materials', 'Pocket Construction Materials', 'ポケット建設材料試験技士', 'HRD Korea'],
  ['pocket-jewelry', 'Pocket Gem & Jewelry', 'ポケット宝石鑑定士', 'HRD Korea'],
  ['pocket-apparel-fashion', 'Pocket Apparel Engineer', 'ポケット衣類技士', 'HRD Korea'],
  ['pocket-publishing', 'Pocket Digital Publishing', 'ポケット電子出版技能士', 'HRD Korea'],
  ['pocket-procurement', 'Pocket Public Procurement', 'ポケット公共調達管理士', 'HRD Korea'],
  ['pocket-elearning-manager', 'Pocket E-Learning Manager', 'ポケットeラーニング運営管理士', 'HRD Korea'],
  ['pocket-convention-planner', 'Pocket Convention Planner', 'ポケットコンベンション企画士', 'HRD Korea'],
  ['pocket-printing', 'Pocket Print Design Engineer', 'ポケット印刷設計技士', 'HRD Korea'],
  ['pocket-robot-development', 'Pocket Robot Engineer', 'ポケットロボット開発技士', 'HRD Korea']
];
const pages = ['', 'support/', 'privacy/', 'sources/', 'terms/'];

for (const [slug, enName, jaName, examBody] of apps) {
  test(`${slug} pages are translated, name the right exam body and fit the screen`, async ({ page }) => {
    for (const path of pages) {
      await page.goto(`/apps/${slug}/${path}`);
      const body = page.locator('article.doc');
      await expect(page.locator('[data-skeleton]')).toHaveCount(0);
      for (const [language, name] of [
        ['ja', jaName],
        ['en', enName]
      ]) {
        await page.locator('#language-trigger').click();
        await page.locator(`[data-language="${language}"]`).click();
        await expect(page.locator('main h1')).toHaveCount(1);
        await expect(page.locator('main h1')).toContainText(name);
        // The operator name and official Korean qualification names (in parentheses) stay in Korean.
        const leftover = await page.locator('main').evaluate((main) => main.innerText.replaceAll('초록지붕이층집', '').replace(/[(（][^)）]*[)）]/g, ''));
        expect(leftover, `${path} ${language}`).not.toMatch(/[가-힣]/);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
      }
      if (path === 'support/' || path === 'sources/') await expect(body).toContainText(examBody);
      if (path === 'privacy/') await expect(body).toContainText('Google ML Kit');
    }
  });
}
