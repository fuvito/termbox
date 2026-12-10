import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const { version } = JSON.parse(readFileSync(resolve(import.meta.dirname, 'package.json'), 'utf-8')) as {
  version: string
}

// The web app is served from https://www.fuatyazar.com/termbox/web/ (see docs/WEB-BRIEF.md),
// so every built asset path starts with this base.
export const BASE = '/termbox/web/'

export default defineConfig({
  base: BASE,
  plugins: [react()],
  define: { __APP_VERSION__: JSON.stringify(version) },
  // The extension's dev server uses 5173; keep the web app on its own port.
  server: { port: 5174, strictPort: true },
  preview: { port: 5174, strictPort: true },
  build: { outDir: 'dist', emptyOutDir: true },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.ts'],
      // Browser-only wiring and plain text: covered by the end-to-end tests (apps/web/tests).
      exclude: ['src/**/*.test.ts', 'src/main.tsx', 'src/boot.ts', 'src/useWide.ts', 'src/useLibrary.ts', 'src/usePrefs.ts', 'src/strings.ts', 'src/storage/browser.ts'],
      thresholds: { statements: 90, branches: 90, functions: 90, lines: 90 },
    },
  },
})
