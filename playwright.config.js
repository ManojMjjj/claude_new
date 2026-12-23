// @ts-check
import { defineConfig, devices } from '@playwright/test';

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// import dotenv from 'dotenv';
// import path from 'path';
// dotenv.config({ path: path.resolve(__dirname, '.env') });

/* EventHub is a different app from OrangeHRM, so it has its own projects. */
const EVENTHUB = /tests[\\/]eventhub[\\/]/;
const EVENTHUB_URL = 'https://eventhub.rahulshettyacademy.com';

/**
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  testDir: './tests',
  /* The public demo site is slow, so allow more than the 30s / 5s defaults. */
  timeout: 90_000,
  expect: { timeout: 20_000 },
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'html',
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('')`. */
    baseURL: 'https://opensource-demo.orangehrmlive.com',

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',
  },

  /* Configure projects for major browsers */
  projects: [
    /* Logs in once and saves the session for the browser projects. */
    { name: 'setup', testMatch: /.*\.setup\.js/ },

    {
      name: 'chromium',
      testIgnore: EVENTHUB,
      use: { ...devices['Desktop Chrome'], storageState: 'playwright/.auth/admin.json' },
      dependencies: ['setup'],
    },

    {
      name: 'firefox',
      testIgnore: EVENTHUB,
      use: { ...devices['Desktop Firefox'], storageState: 'playwright/.auth/admin.json' },
      dependencies: ['setup'],
    },

    {
      name: 'webkit',
      testIgnore: EVENTHUB,
      use: { ...devices['Desktop Safari'], storageState: 'playwright/.auth/admin.json' },
      dependencies: ['setup'],
    },

    /* API tests don't use a browser, so they run once. */
    { name: 'eventhub-api', testMatch: /eventhub[\\/]api\.spec\.js/ },

    {
      name: 'eventhub-chromium',
      testMatch: /eventhub[\\/]ui\.spec\.js/,
      use: { ...devices['Desktop Chrome'], baseURL: EVENTHUB_URL },
    },

    {
      name: 'eventhub-firefox',
      testMatch: /eventhub[\\/]ui\.spec\.js/,
      use: { ...devices['Desktop Firefox'], baseURL: EVENTHUB_URL },
    },

    {
      name: 'eventhub-webkit',
      testMatch: /eventhub[\\/]ui\.spec\.js/,
      use: { ...devices['Desktop Safari'], baseURL: EVENTHUB_URL },
    },

    /* Test against mobile viewports. */
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'Mobile Safari',
    //   use: { ...devices['iPhone 12'] },
    // },

    /* Test against branded browsers. */
    // {
    //   name: 'Microsoft Edge',
    //   use: { ...devices['Desktop Edge'], channel: 'msedge' },
    // },
    // {
    //   name: 'Google Chrome',
    //   use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    // },
  ],

  /* Run your local dev server before starting the tests */
  // webServer: {
  //   command: 'npm run start',
  //   url: 'http://localhost:3000',
  //   reuseExistingServer: !process.env.CI,
  // },
});

