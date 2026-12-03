import { defineConfig } from '@playwright/test';
const baseURL = process.env.SMOKE_BASE_URL || 'http://127.0.0.1:8797';
export default defineConfig({
  testDir: 'tests/browser', workers: 1, timeout: 90000,
  use: { baseURL, channel: process.env.PLAYWRIGHT_CHANNEL || undefined },
  webServer: process.env.SMOKE_BASE_URL ? undefined : {
    command: 'npm run dev -- --port 8797',
    url: baseURL, timeout: 90000
  }
});
