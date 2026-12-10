import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  use: { baseURL: 'http://localhost:5174/termbox/web/' },
  projects: [
    // Everything except the offline tests runs against the dev server.
    { name: 'chromium', testIgnore: 'pwa/**', use: { ...devices['Desktop Chrome'] } },
    // The service worker only exists in the built app, so these run against `vite build` + `vite preview`.
    {
      name: 'pwa',
      testMatch: 'pwa/**/*.spec.ts',
      use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:5175/termbox/web/' },
    },
  ],
  webServer: [
    { command: 'npm run dev', url: 'http://localhost:5174/termbox/web/', reuseExistingServer: true, timeout: 60_000 },
    { command: 'npm run build && npm run preview', url: 'http://localhost:5175/termbox/web/', reuseExistingServer: false, timeout: 120_000 },
  ],
})
