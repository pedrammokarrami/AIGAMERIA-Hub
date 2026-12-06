import { test, expect } from '@playwright/test';

test.describe('AIGAMERIA Production Audit', () => {

  test.beforeEach(async ({ page }) => {
    // Capture console errors
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', err => errors.push(err.message));
    page.on('requestfailed', req => errors.push(`Failed request: ${req.url()} ${req.failure()?.errorText}`));
    (page as any)._errors = errors;
  });

  test('Homepage loads correctly', async ({ page }) => {
    await page.goto('/?v=9', { waitUntil: 'networkidle' });
    await expect(page).toHaveTitle(/AIGAMERIA/);
    await expect(page.locator('.hdr')).toBeVisible();
    await expect(page.locator('.nav')).toBeVisible();
    await expect(page.locator('.dock')).toBeVisible();
    await expect(page.locator('#boot')).toBeVisible();
    await expect(page.locator('#searchForm')).toBeVisible();
    await expect(page.locator('button[data-tab="social"]')).toBeVisible();
    await expect(page.locator('button[data-tab="arena"]')).toBeVisible();
  });

  test('No horizontal overflow on homepage', async ({ page }) => {
    await page.goto('/?v=9', { waitUntil: 'networkidle' });
    const overflow = await page.evaluate(() => {
      return document.body.scrollWidth > document.body.clientWidth ||
             document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    expect(overflow).toBe(false);
  });

  test('Search with CS2 returns results', async ({ page }) => {
    await page.goto('/?v=9', { waitUntil: 'networkidle' });
    await page.fill('#q', 'cs2');
    await page.press('#q', 'Enter');
    await page.waitForTimeout(1500);
    const results = page.locator('.search-result-item');
    await expect(results.first()).toBeVisible();
    await expect(page.locator('.panel-body')).toContainText('CS2');
  });

  test('Search with Valorant returns results', async ({ page }) => {
    await page.goto('/?v=9', { waitUntil: 'networkidle' });
    await page.fill('#q', 'valorant');
    await page.press('#q', 'Enter');
    await page.waitForTimeout(1500);
    const results = page.locator('.search-result-item');
    await expect(results.first()).toBeVisible();
    await expect(page.locator('.panel-body')).toContainText('VALORANT');
  });

  test('Empty search shows placeholder', async ({ page }) => {
    await page.goto('/?v=9', { waitUntil: 'networkidle' });
    await page.click('#clear');
    await page.waitForTimeout(500);
    await expect(page.locator('.panel-body')).toContainText('جستجو کنید');
  });

  test('Social phone opens and closes', async ({ page }) => {
    await page.goto('/?v=9', { waitUntil: 'networkidle' });
    await page.click('button[data-tab="social"]');
    await page.waitForTimeout(500);
    
    const phone = page.locator('#social-phone');
    await expect(phone).toHaveClass(/phone-visible/);
    await expect(phone).toHaveClass(/phone-open/);
    
    // Check iframe loaded
    const iframe = page.locator('.petros-iframe');
    await expect(iframe).toBeVisible();
    
    // Check iframe has content
    const iframeTitle = await page.frameLocator('.petros-iframe').locator('title').textContent();
    expect(iframeTitle).toContain('AIGAMERIA');
    
    // Close via button
    await page.locator('.phone-btn--close').click();
    await page.waitForTimeout(500);
    await expect(phone).toHaveClass(/phone-closed/);
  });

  test('Social phone closes with Escape key', async ({ page }) => {
    await page.goto('/?v=9', { waitUntil: 'networkidle' });
    await page.click('button[data-tab="social"]');
    await page.waitForTimeout(500);
    await expect(page.locator('#social-phone')).toHaveClass(/phone-visible/);
    
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    await expect(page.locator('#social-phone')).toHaveClass(/phone-closed/);
  });

  test('Social phone closes on overlay click', async ({ page }) => {
    await page.goto('/?v=9', { waitUntil: 'networkidle' });
    await page.click('button[data-tab="social"]');
    await page.waitForTimeout(500);
    await expect(page.locator('#social-phone')).toHaveClass(/phone-visible/);
    
    await page.locator('.phone-overlay').click();
    await page.waitForTimeout(500);
    await expect(page.locator('#social-phone')).toHaveClass(/phone-closed/);
  });

  test('Social phone is fullscreen on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/?v=9', { waitUntil: 'networkidle' });
    await page.click('button[data-tab="social"]');
    await page.waitForTimeout(500);
    
    const phone = page.locator('#social-phone');
    const wrapper = page.locator('.phone-wrapper');
    const box = await wrapper.boundingBox();
    await expect(box.y).toBeLessThanOrEqual(1);
    await expect(box.height).toBeGreaterThanOrEqual(843);
  });

  test('Arena page loads', async ({ page }) => {
    await page.goto('/arena/?v=9', { waitUntil: 'networkidle' });
    await expect(page).toHaveTitle(/Arena/);
    await expect(page.locator('#root')).toBeVisible();
    await expect(page.locator('body')).toContainText('Arena');
  });

  test('Arena has game cards', async ({ page }) => {
    await page.goto('/arena/?v=9', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    const bodyText = await page.locator('body').textContent();
    expect(bodyText).toContain('Arena');
    expect(bodyText.length).toBeGreaterThan(100);
  });

  test('All navigation links work', async ({ page }) => {
    await page.goto('/?v=9', { waitUntil: 'networkidle' });
    
    // Home button
    await page.click('button[data-tab="home"]');
    await page.waitForTimeout(500);
    await expect(page.locator('.hdr')).toBeVisible();
    
    // Social button
    await page.click('button[data-tab="social"]');
    await page.waitForTimeout(500);
    await expect(page.locator('#social-phone')).toHaveClass(/phone-visible/);
    
    // Close social
    await page.locator('.phone-btn--close').click();
    await page.waitForTimeout(500);
    
    // Arena button navigates away
    const [newPage] = await Promise.all([
      page.context().waitForEvent('page'),
      page.click('button[data-tab="arena"]'),
    ]);
    await newPage.waitForLoadState();
    await expect(newPage).toHaveURL(/arena/);
  });

  test('No JavaScript errors on homepage', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', err => errors.push(err.message));
    
    await page.goto('/?v=9', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    expect(errors).toEqual([]);
  });

  test('No failed network requests', async ({ page }) => {
    const failed: string[] = [];
    page.on('requestfailed', req => failed.push(req.url()));
    
    await page.goto('/?v=9', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    expect(failed).toEqual([]);
  });

  test('Social iframe has real Petros-connection content', async ({ page }) => {
    await page.goto('/?v=9', { waitUntil: 'networkidle' });
    await page.click('button[data-tab="social"]');
    await page.waitForTimeout(3000);
    
    const frame = page.frameLocator('.petros-iframe');
    const bodyText = await frame.locator('body').textContent();
    expect(bodyText.length).toBeGreaterThan(100);
    expect(bodyText).toContain('Feed');
  });
});
