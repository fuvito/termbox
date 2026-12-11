import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  // No fading: the accessibility checks read colours, and on a slow machine (CI) a check could catch a
  // button half way between light and dark. The app turns its transitions off for this setting.
  // A trace and a screenshot are kept only for a test that failed (CI uploads them).
  use: { baseURL: 'http://localhost:5174/termbox/web/', reducedMotion: 'reduce', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    // Everything except the offline tests runs against the dev server.
    { name: 'chromium', testIgnore: 'pwa/**', use: { ...devices['Desktop Chrome'] } },
    // The same tests in Safari's engine (WebKit). One-time setup: npx playwright install webkit.
    // WebKit is slower under a full parallel run on a laptop, so it waits longer before calling a test failed.
    { name: 'webkit', testIgnore: 'pwa/**', expect: { timeout: 10_000 }, use: { ...devices['Desktop Safari'] } },
    // Firefox is opt-in (TERMBOX_FIREFOX=1): Playwright's Firefox build does not start on every machine.
    ...(process.env.TERMBOX_FIREFOX
      ? [{ name: 'firefox', testIgnore: 'pwa/**', use: { ...devices['Desktop Firefox'] } }]
      : []),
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
