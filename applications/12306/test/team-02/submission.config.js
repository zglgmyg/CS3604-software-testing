import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: ['blackbox.spec.js', 'blackbox-round2.spec.js', 'whitebox.spec.js'],
  grep: /(?:^| )(BB-02 |BB-03 |BB-06.*(?:Email address|Mobile number)$|WB-01 |WB-02 )/,
  workers: 1,
  retries: 0,
  fullyParallel: false,
  timeout: 90000,
  expect: { timeout: 10000 },
  outputDir: 'test-results/submission',
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  use: {
    baseURL: process.env.BASE_URL || 'http://127.0.0.1:3000',
    browserName: 'chromium',
    channel: 'chromium',
    timezoneId: 'Asia/Shanghai',
    screenshot: 'only-on-failure',
    trace: 'off',
  },
});
