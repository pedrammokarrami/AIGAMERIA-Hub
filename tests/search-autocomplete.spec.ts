import { test, expect } from '@playwright/test';

test.describe('Gaming autocomplete search (two-character trigger)', () => {

  test.beforeEach(async ({ page }) => {
    const errors: string[] = [];
    const failed: string[] = [];
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('requestfailed', (req) => failed.push(req.url()));
    (page as any)._errors = errors;
    (page as any)._failed = failed;
    await page.goto('/', { waitUntil: 'networkidle' });
  });

  test.afterEach(async ({ page }) => {
    // eslint-disable-next-line no-console
    console.log('errors:', (page as any)._errors, 'failedRequests:', (page as any)._failed);
  });

  // 1 — empty input shows no dropdown
  test('empty input shows no suggestions', async ({ page }) => {
    await expect(page.locator('#search-suggestions')).toBeHidden();
    await expect(page.locator('.search-suggestion')).toHaveCount(0);
  });

  // 2 — one character stays below the trigger threshold
  test('one character does not suggest', async ({ page }) => {
    await page.fill('#q', 'g');
    await page.waitForTimeout(400);
    await expect(page.locator('#search-suggestions')).toBeHidden();
  });

  // 3 — two English characters return suggestions with prefix highlight
  test('two English characters show GTA V suggestions', async ({ page }) => {
    await page.fill('#q', 'gt');
    await page.waitForTimeout(400);
    await expect(page.locator('#search-suggestions')).toBeVisible();
    await expect(page.locator('.search-suggestion').first()).toContainText('GTA V');
    await expect(page.locator('mark').first()).toContainText('GT');
    const count = await page.locator('.search-suggestion').count();
    expect(count).toBeGreaterThanOrEqual(5);
    expect(count).toBeLessThanOrEqual(8);
  });

  // 4 — Persian two-character query returns suggestions
  test('Persian query returns suggestions', async ({ page }) => {
    await page.fill('#q', 'گتا');
    await page.waitForTimeout(400);
    await expect(page.locator('#search-suggestions')).toBeVisible();
    await expect(page.locator('.search-suggestion').first()).toContainText('گتا');
  });

  // 5 — abbreviation matches a known game
  test('abbreviation matches game alias', async ({ page }) => {
    await page.fill('#q', 'gow');
    await page.waitForTimeout(400);
    await expect(page.locator('#search-suggestions')).toBeVisible();
    await expect(page.locator('.search-suggestion').first()).toContainText('God of War');
  });

  // 6 — unknown game returns nothing
  test('unknown game returns no suggestions', async ({ page }) => {
    await page.fill('#q', 'hellblade');
    await page.waitForTimeout(400);
    await expect(page.locator('#search-suggestions')).toBeHidden();
  });

  // 7 — non-gaming / blocked domain returns nothing
  test('non-gaming query returns no suggestions', async ({ page }) => {
    await page.fill('#q', 'politics');
    await page.waitForTimeout(400);
    await expect(page.locator('#search-suggestions')).toBeHidden();
    await page.fill('#q', 'shopping');
    await page.waitForTimeout(400);
    await expect(page.locator('#search-suggestions')).toBeHidden();
  });

  // 8 — rapid typing settles on the final query (cancellable requests)
  test('rapid typing ends on the final query', async ({ page }) => {
    await page.type('#q', 'elden ring', { delay: 10 });
    await page.waitForTimeout(400);
    await expect(page.locator('#search-suggestions')).toBeVisible();
    await expect(page.locator('.search-suggestion').first()).toContainText('Elden Ring');
  });

  // 9 — backspace re-triggers suggestions
  test('backspace brings suggestions back', async ({ page }) => {
    await page.fill('#q', 'witcher 3');
    await page.waitForTimeout(400);
    await expect(page.locator('#search-suggestions')).toBeVisible();
    await page.press('#q', 'Backspace');
    await page.press('#q', 'Backspace');
    await page.waitForTimeout(400);
    await expect(page.locator('#search-suggestions')).toBeVisible();
    await expect(page.locator('.search-suggestion').first()).toContainText('The Witcher');
  });

  // 10 — overwriting mid-query shows the new query's suggestions
  test('overwriting the query switches suggestions', async ({ page }) => {
    await page.fill('#q', 'mi');
    await page.waitForTimeout(400);
    await page.fill('#q', 'mine');
    await page.waitForTimeout(400);
    await expect(page.locator('#search-suggestions')).toBeVisible();
    await expect(page.locator('.search-suggestion').first()).toContainText('Minecraft');
  });

  // 11 — cached result is served immediately without refetching
  test('cache hit does not refetch', async ({ page }) => {
    await page.fill('#q', 'gt');
    await page.waitForTimeout(400);
    await expect(page.locator('.search-suggestion').first()).toContainText('GTA V');
    const callsFirst = await page.evaluate(() => (window as any).__api.suggestCalls);
    await page.fill('#q', '');
    await page.waitForTimeout(200);
    await page.fill('#q', 'gt');
    await page.waitForTimeout(200);
    await expect(page.locator('.search-suggestion').first()).toContainText('GTA V');
    const callsSecond = await page.evaluate(() => (window as any).__api.suggestCalls);
    expect(callsSecond).toBe(callsFirst);
  });

  // 12 — selecting a suggestion fills the input and closes the dropdown
  test('selecting a suggestion fills input and closes dropdown', async ({ page }) => {
    await page.fill('#q', 'gt');
    await page.waitForTimeout(400);
    await expect(page.locator('#search-suggestions')).toBeVisible();
    await page.locator('.search-suggestion').first().click();
    await page.waitForTimeout(300);
    await expect(page.locator('#search-suggestions')).toBeHidden();
    await expect(page.locator('#q')).toHaveValue(/GTA V/);
  });

  // 13 — submitting a gaming query loads an answer panel
  test('submitting a gaming query loads an answer', async ({ page }) => {
    await page.fill('#q', 'minecraft builds');
    await page.press('#q', 'Enter');
    await page.waitForTimeout(800);
    await expect(page.locator('#panelBody')).toContainText('پاسخ');
  });

  // 14 — out-of-domain answer is rejected by the gateway filter
  test('out-of-domain answer is rejected', async ({ page }) => {
    await page.fill('#q', 'politics');
    await page.press('#q', 'Enter');
    await page.waitForTimeout(800);
    await expect(page.locator('#panelBody')).toContainText('is not a gaming topic');
  });

  // 15 — mobile viewport shows the dropdown
  test('dropdown works on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.fill('#q', 'gt');
    await page.waitForTimeout(400);
    await expect(page.locator('#search-suggestions')).toBeVisible();
    await expect(page.locator('.search-suggestion').first()).toContainText('GTA V');
  });

  // 16 — desktop viewport shows the dropdown
  test('dropdown works on desktop viewport', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.fill('#q', 'el');
    await page.waitForTimeout(400);
    await expect(page.locator('#search-suggestions')).toBeVisible();
    await expect(page.locator('.search-suggestion').first()).toContainText('Elden Ring');
  });

  // 17 — keyboard navigation highlights and Enter selects
  test('keyboard navigation selects a suggestion', async ({ page }) => {
    await page.fill('#q', 'gt');
    await page.waitForTimeout(400);
    await expect(page.locator('#search-suggestions')).toBeVisible();
    await page.press('#q', 'ArrowDown');
    await page.waitForTimeout(100);
    await expect(page.locator('.search-suggestion.is-active')).toHaveCount(1);
    await page.press('#q', 'Enter');
    await page.waitForTimeout(300);
    await expect(page.locator('#search-suggestions')).toBeHidden();
    await expect(page.locator('#q')).toHaveValue(/GTA V/);
  });

  // 18 — Escape closes the dropdown
  test('Escape closes the dropdown', async ({ page }) => {
    await page.fill('#q', 'gt');
    await page.waitForTimeout(400);
    await expect(page.locator('#search-suggestions')).toBeVisible();
    await page.press('#q', 'Escape');
    await page.waitForTimeout(200);
    await expect(page.locator('#search-suggestions')).toBeHidden();
  });
});
