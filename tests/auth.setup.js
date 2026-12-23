// @ts-check
import { test as setup, expect } from '@playwright/test';

// Must match storageState in playwright.config.js.
const AUTH_FILE = 'playwright/.auth/admin.json';

setup('authenticate as Admin', async ({ page }) => {
  setup.setTimeout(60_000);

  await page.goto('/web/index.php/auth/login');
  await page.getByPlaceholder('Username').fill('Admin');
  await page.getByPlaceholder('Password').fill('admin123');
  await page.getByRole('button', { name: 'Login' }).click();
  await expect(page).toHaveURL(/\/dashboard\/index/, { timeout: 30_000 });

  await page.context().storageState({ path: AUTH_FILE });
});
