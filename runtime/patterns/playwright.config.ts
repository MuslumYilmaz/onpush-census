import { defineConfig } from '@playwright/test';
const port = Number(process.env.PORT || 4320);
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 5_000 },
  workers: 1,
  reporter: [['list'], ['json', { outputFile: 'e2e/results.json' }]],
  use: { baseURL: `http://127.0.0.1:${port}`, headless: true },
  webServer: process.env.PLAYWRIGHT_WEB_SERVER === '1' ? { command: `npx ng serve --port ${port} --host 127.0.0.1`, url: `http://127.0.0.1:${port}`, timeout: 240_000, reuseExistingServer: true } : undefined,
});
