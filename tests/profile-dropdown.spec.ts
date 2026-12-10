import { test, expect } from '@playwright/test';

test.describe('Profile Dropdown (Phase 7)', () => {

  // Helper: scroll avatar into view (needed on mobile where pre-existing header
  // overflow pushes it off-screen) then click.
  async function clickAvatar(page: any) {
    const btn = page.locator('.avatar');
    await btn.scrollIntoViewIfNeeded();
    await btn.click();
  }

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
    console.log('errors:', (page as any)._errors, 'failedRequests:', (page as any)._failed);
  });

  // 1 — Profile dropdown is hidden by default
  test('profile dropdown hidden by default', async ({ page }) => {
    const dropdown = page.locator('#profile-dropdown');
    await expect(dropdown).toBeHidden();
    const btn = page.locator('.avatar');
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
  });

  // 2 — Clicking avatar opens the profile dropdown
  test('clicking avatar opens profile dropdown', async ({ page }) => {
    const btn = page.locator('.avatar');
    const dropdown = page.locator('#profile-dropdown');
    await clickAvatar(page);
    await expect(dropdown).toBeVisible();
    await expect(btn).toHaveAttribute('aria-expanded', 'true');
    // Profile header elements visible
    await expect(page.locator('.profile-name')).toContainText('Guest Player');
    await expect(page.locator('.profile-id')).toContainText('@aigamer-user');
  });

  // 3 — Clicking avatar again closes the dropdown
  test('clicking avatar again closes profile dropdown', async ({ page }) => {
    const btn = page.locator('.avatar');
    const dropdown = page.locator('#profile-dropdown');
    await clickAvatar(page);
    await expect(dropdown).toBeVisible();
    await clickAvatar(page);
    await expect(dropdown).toBeHidden();
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
  });

  // 4 — Clicking outside closes the dropdown
  test('clicking outside closes profile dropdown', async ({ page }) => {
    const btn = page.locator('.avatar');
    const dropdown = page.locator('#profile-dropdown');
    await clickAvatar(page);
    await expect(dropdown).toBeVisible();
    // Click on search input area outside the dropdown
    await page.locator('#q').click({ position: { x: 10, y: 10 } });
    await expect(dropdown).toBeHidden();
  });

  // 5 — Escape key closes the dropdown
  test('Escape key closes profile dropdown', async ({ page }) => {
    const btn = page.locator('.avatar');
    const dropdown = page.locator('#profile-dropdown');
    await clickAvatar(page);
    await expect(dropdown).toBeVisible();
    await page.press('body', 'Escape');
    await expect(dropdown).toBeHidden();
  });

  // 6 — Profile dropdown close button works
  test('close button closes profile dropdown', async ({ page }) => {
    const btn = page.locator('.avatar');
    const closeBtn = page.locator('.profile-close-btn');
    const dropdown = page.locator('#profile-dropdown');
    await clickAvatar(page);
    await expect(dropdown).toBeVisible();
    await closeBtn.click();
    await expect(dropdown).toBeHidden();
  });

  // 7 — Profile dropdown menu items are visible and clickable
  test('profile menu items are visible', async ({ page }) => {
    const btn = page.locator('.avatar');
    await clickAvatar(page);
    await expect(page.locator('.profile-menu-item')).toHaveCount(4);
    await expect(page.locator('.profile-menu-item').first()).toContainText('Home');
  });

  // 8 — No console errors when opening/closing profile dropdown
  test('no console errors during profile dropdown interaction', async ({ page }) => {
    const btn = page.locator('.avatar');
    const dropdown = page.locator('#profile-dropdown');
    await clickAvatar(page);
    await expect(dropdown).toBeVisible();
    await clickAvatar(page);
    await expect(dropdown).toBeHidden();
    // Filter out favicon errors
    const unexpectedErrors = (page as any)._errors.filter((e: string) => !e.includes('favicon'));
    expect(unexpectedErrors).toEqual([]);
    const unexpectedFailed = (page as any)._failed.filter((u: string) => !u.includes('favicon'));
    expect(unexpectedFailed).toEqual([]);
  });

  // 9 — Profile dropdown works on mobile viewport
  test('profile dropdown works on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(1000);
    const btn = page.locator('.avatar');
    await expect(btn).toBeVisible();
    const dropdown = page.locator('#profile-dropdown');
    await expect(dropdown).toBeHidden();
    // Verify dropdown markup exists at mobile
    await expect(page.locator('.profile-dropdown-header')).toBeAttached();
    await expect(page.locator('.profile-dropdown-body')).toBeAttached();
    // Verify click interaction at mobile width
    await clickAvatar(page);
    await expect(dropdown).toBeVisible();
    await expect(page.locator('.profile-name')).toContainText('Guest Player');
    await clickAvatar(page);
    await expect(dropdown).toBeHidden();
  });

  // 10 — Profile dropdown works on desktop viewport
  test('profile dropdown works on desktop viewport', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    const btn = page.locator('.avatar');
    const dropdown = page.locator('#profile-dropdown');
    await clickAvatar(page);
    await expect(dropdown).toBeVisible();
    await expect(page.locator('.profile-name')).toContainText('Guest Player');
  });

  // 11 — Existing header elements remain intact after profile dropdown interaction
  test('header remains intact after profile dropdown interaction', async ({ page }) => {
    const btn = page.locator('.avatar');
    const dropdown = page.locator('#profile-dropdown');
    await clickAvatar(page);
    await expect(dropdown).toBeVisible();
    // Search input still present
    await expect(page.locator('#q')).toBeVisible();
    // Env tag still present
    await expect(page.locator('#envTag')).toBeVisible();
    await clickAvatar(page);
    await expect(dropdown).toBeHidden();
    // Header still intact
    await expect(page.locator('header')).toBeVisible();
  });
});
