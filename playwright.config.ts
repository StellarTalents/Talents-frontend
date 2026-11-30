import { defineConfig, devices } from '@playwright/test';

// Server-rendered pages need the same deterministic API fixtures as browser
// requests. Keep this API isolated from any locally running backend.
process.env.NEXT_PUBLIC_API_URL = 'http://127.0.0.1:3102/api/v1';
process.env.NEXT_PUBLIC_STELLAR_RPC_URL = 'http://127.0.0.1:3102/soroban-rpc';
process.env.NEXT_PUBLIC_STELLAR_NETWORK = 'testnet';
process.env.NEXT_PUBLIC_CONTRACT_ID = 'CAAQCAIBAEAQCAIBAEAQCAIBAEAQCAIBAEAQCAIBAEAQCAIBAEAQC526';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : 2,
  reporter: 'html',
  snapshotDir: './e2e/screenshots',

  use: {
    baseURL: 'http://localhost:3001',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    {
      name: 'visual',
      grep: /@visual/,
      workers: 1,
      use: {
        ...devices['Desktop Chrome'],
        reducedMotion: 'reduce',
      },
    },
    {
      name: 'chromium',
      grepInvert: /@visual/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      grepInvert: /@visual/,
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      grepInvert: /@visual/,
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'Mobile Chrome',
      grepInvert: /@visual/,
      use: { ...devices['Pixel 5'] },
    },
    {
      name: 'Mobile Safari',
      grepInvert: /@visual/,
      use: { ...devices['iPhone 12'] },
    },
  ],

  webServer: [
    {
      command: 'node e2e/mock-api-server.mjs',
      url: 'http://127.0.0.1:3102/health',
      reuseExistingServer: !process.env.CI,
      timeout: 30000,
    },
    {
      command: 'npm run dev -- --port 3001',
      // Use a stable route for readiness; the homepage depends on SEO data.
      url: 'http://localhost:3001/login',
      reuseExistingServer: !process.env.CI,
      timeout: 120000,
    },
  ],

  timeout: 30000,
  expect: {
    timeout: 5000,
    toHaveScreenshot: {
      maxDiffPixels: 100,
      animations: 'disabled',
      caret: 'initial',
      scale: 'device',
    },
  },
});
