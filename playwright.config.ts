import { defineConfig } from '@playwright/test';
const baseURL = process.env.TEST_EXISTING_DEV
  ? 'http://127.0.0.1:3000'
  : 'http://127.0.0.1:3141';
export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL, channel: process.env.PLAYWRIGHT_CHANNEL },
  projects: [
    { name: 'mobile', use: { viewport: { width: 320, height: 640 } } },
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: process.env.TEST_EXISTING_DEV
    ? undefined
    : {
        command: 'pnpm dev --hostname 127.0.0.1 --port 3141',
        url: baseURL,
        timeout: 120000,
      },
});
