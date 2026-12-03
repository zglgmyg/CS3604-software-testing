const { defineConfig } = require('../../../../tools/whitebox-demo/node_modules/@playwright/test');
module.exports = defineConfig({
  testDir: __dirname,
  testMatch: 'whitebox.spec.cjs',
  workers: 1,
  retries: 0,
  timeout: 30000,
  expect: { timeout: 3000 },
  outputDir: './test-results/team-02',
  reporter: [['list'], ['json', { outputFile: './test-results/team-02-results.json' }]],
  use: { headless: true, viewport: { width: 1440, height: 1000 }, screenshot: 'only-on-failure', trace: 'retain-on-failure' },
});
