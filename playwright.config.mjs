import { defineConfig } from '@playwright/test';
const baseURL = process.env.SMOKE_BASE_URL || 'http://127.0.0.1:8797';
const localState = '.local/browser-' + process.pid;
const offlineCommand = 'npm run build && wrangler d1 migrations apply devrelay-ai --local --env local --persist-to ' + localState +
  ' && wrangler dev tests/browser/recorded-worker.mjs --local --env local --port 8797 --persist-to ' + localState;
export default defineConfig({
  testDir: 'tests/browser', workers: 1, timeout: 90000,
  use: { baseURL, channel: process.env.PLAYWRIGHT_CHANNEL || undefined },
  webServer: process.env.SMOKE_BASE_URL ? undefined : {
    command: process.env.OFFLINE_SMOKE === '1' ? offlineCommand : 'npm run dev -- --port 8797',
    url: baseURL, timeout: 90000
  }
});
