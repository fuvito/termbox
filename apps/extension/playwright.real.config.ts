import { defineConfig } from '@playwright/test'

// Runs the built extension (dist/) in a real Chromium: real chrome.storage, quota and popup URL.
// Build first: npm run build. Run: npm run test:e2e:real
export default defineConfig({
  testDir: 'tests-real',
  timeout: 60_000,
  expect: { timeout: 5_000 },
  workers: 1,
  projects: [{ name: 'real-extension' }],
})
