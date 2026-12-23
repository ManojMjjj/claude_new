// @ts-check
import { test, expect } from '@playwright/test';

// Public demo credentials, displayed on the login page itself.
const USERNAME = 'Admin';
const PASSWORD = 'admin123';

// These tests need to start logged out, so ignore the saved session.
test.use({ storageState: { cookies: [], origins: [] } });

test.beforeEach(async ({ page }) => {
  await page.goto('/web/index.php/auth/login');
});

test('logs in with valid credentials', async ({ page }) => {
  await page.getByPlaceholder('Username').fill(USERNAME);
  await page.getByPlaceholder('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Login' }).click();

  await expect(page).toHaveURL(/\/dashboard\/index/);
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
});

test('rejects an invalid password', async ({ page }) => {
  await page.getByPlaceholder('Username').fill(USERNAME);
  await page.getByPlaceholder('Password').fill('wrong-password');
  await page.getByRole('button', { name: 'Login' }).click();

  await expect(page.getByRole('alert')).toContainText('Invalid credentials');
  await expect(page).toHaveURL(/\/auth\/login/);
});

test('requires username and password', async ({ page }) => {
  await page.getByRole('button', { name: 'Login' }).click();

  await expect(page.getByText('Required', { exact: true })).toHaveCount(2);
});
