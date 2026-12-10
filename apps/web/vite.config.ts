import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import react from '@vitejs/plugin-react'
import { type Plugin, defineConfig } from 'vitest/config'
import { cspForPage, securityHeaders } from './security.ts'

const { version } = JSON.parse(readFileSync(resolve(import.meta.dirname, 'package.json'), 'utf-8')) as {
  version: string
}

// The web app is served from https://www.fuatyazar.com/termbox/web/ (see docs/WEB-BRIEF.md),
// so every built asset path starts with this base.
export const BASE = '/termbox/web/'

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? walk(path) : [path]
  })
}

// Writes dist/sw.js from sw/sw.template.js: the app's version and every file it needs to work offline.
// Left out: the source maps, the bundled glossaries (they are copied into the browser on first launch;
// a copy kept when fetched is enough) and font files for scripts other than Latin and Latin Extended (kept when first used).
function serviceWorker(): Plugin {
  let outDir = 'dist'
  return {
    name: 'termbox-service-worker',
    apply: 'build',
    configResolved: c => {
      outDir = resolve(c.root, c.build.outDir)
    },
    closeBundle() {
      const files = walk(outDir)
        .map(f => relative(outDir, f).split('\\').join('/'))
        .filter(f => f !== 'sw.js' && !f.endsWith('.map') && !f.endsWith('.csv'))
        .filter(f => !/\.woff2?$/.test(f) || /latin(-ext)?-wght-normal/.test(f))
        .sort()
      const template = readFileSync(resolve(import.meta.dirname, 'sw/sw.template.js'), 'utf-8')
      const stamp = createHash('sha256').update(files.map(f => readFileSync(join(outDir, f))).join('')).digest('hex').slice(0, 10)
      writeFileSync(
        join(outDir, 'sw.js'),
        template.replace('__VERSION__', `${version}-${stamp}`).replace('__FILES__', JSON.stringify(['', ...files])),
      )
    },
  }
}

// The built page carries its own content security policy (see security.ts). Not in `vite dev`, which
// needs inline scripts for hot reload. Also writes dist/headers.json for the host.
function security(): Plugin {
  let outDir = 'dist'
  return {
    name: 'termbox-security',
    apply: 'build',
    configResolved: c => {
      outDir = resolve(c.root, c.build.outDir)
    },
    transformIndexHtml: {
      order: 'post',
      handler: html =>
        html.replace(
          '<meta charset="UTF-8" />',
          `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${cspForPage()}" />\n    <meta name="referrer" content="no-referrer" />`,
        ),
    },
    closeBundle() {
      writeFileSync(join(outDir, 'headers.json'), `${JSON.stringify(securityHeaders(BASE), null, 2)}\n`)
    },
  }
}

export default defineConfig({
  base: BASE,
  plugins: [react(), serviceWorker(), security()],
  define: { __APP_VERSION__: JSON.stringify(version) },
  // The extension's dev server uses 5173; keep the web app on its own port.
  server: { port: 5174, strictPort: true },
  preview: { port: 5175, strictPort: true, headers: { 'Service-Worker-Allowed': BASE.replace(/\/$/, '') } },
  // two pages: the app and the small embeddable search (embed.html)
  build: { outDir: 'dist', emptyOutDir: true, rollupOptions: { input: { index: resolve(import.meta.dirname, 'index.html'), embed: resolve(import.meta.dirname, 'embed.html') } } },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.ts'],
      // Browser-only wiring and plain text: covered by the end-to-end tests (apps/web/tests).
      exclude: ['src/**/*.test.ts', 'src/main.tsx', 'src/boot.ts', 'src/useWide.ts', 'src/useOnline.ts', 'src/useLibrary.ts', 'src/usePrefs.ts', 'src/pwa.ts', 'src/strings.ts', 'src/storage/browser.ts'],
      thresholds: { statements: 90, branches: 90, functions: 90, lines: 90 },
    },
  },
})
