const { defineConfig, devices } = require('@playwright/test');

/**
 * Playwright configuration for the Group 8 UI / E2E layer.
 *
 * These tests drive the vanilla-JS single-page frontend at BASE_URL
 * (default http://localhost:3000). The SUT must be running and seeded first.
 */
const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

module.exports = defineConfig({
  testDir: './tests/e2e',
  // Run E2E specs serially: they share one seeded SUT database and some of them
  // mutate state (borrow/return), so a single worker keeps assertions stable.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 30000,
  expect: { timeout: 7000 },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'reports/playwright-html', open: 'never' }],
    ['junit', { outputFile: 'reports/junit/e2e-results.xml' }]
  ],
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure'
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } }
  ]
});
