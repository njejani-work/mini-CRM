import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

// End-to-end tests drive a real browser against the real API and a real database.
// They use their own ports (API 4100, web 5174) and the test database, so they never
// touch your development data, even if `npm run dev` is running at the same time.

const API_PORT = 4100;
const WEB_PORT = 5174;
const WEB_URL = `http://localhost:${WEB_PORT}`;
// The saved sign-in, kept next to this file whichever folder Playwright is started from
const OWNER_AUTH = path.join(import.meta.dirname, '.auth/owner.json');

export default defineConfig({
  testDir: './tests',
  globalSetup: './global-setup.ts', // empties and re-seeds the test database once per run
  fullyParallel: false,
  workers: 1, // one shared database: tests run one after another
  retries: process.env.CI ? 2 : 0, // retry only on the build server, where machines are slower
  forbidOnly: !!process.env.CI, // a stray test.only must not silently skip the rest in CI
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: WEB_URL,
    // Evidence when a test fails: a step-by-step trace, a screenshot and a video
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    // Signs in once and saves the cookie, so each test starts signed in without a login (and
    // without tripping the login rate limit)
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], storageState: OWNER_AUTH },
      dependencies: ['setup'],
    },
  ],
  webServer: [
    {
      command: 'npm run e2e:server -w apps/api',
      cwd: '../..',
      url: `http://localhost:${API_PORT}/api/health`,
      env: { PORT: String(API_PORT), WEB_ORIGIN: WEB_URL },
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
    {
      command: `npm run dev -w apps/web -- --port ${WEB_PORT} --strictPort`,
      cwd: '../..',
      url: WEB_URL,
      // Own cache folder: Vite allows only one dev server per cache, and yours may be running
      env: {
        API_PROXY_TARGET: `http://localhost:${API_PORT}`,
        VITE_CACHE_DIR: 'node_modules/.vite-e2e',
      },
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
  ],
});
