// Prepares a Safari Web Extension Xcode project from dist/.
// Copies dist/ -> dist-safari/ with a Safari-patched manifest.json (dist/ is NOT modified),
// then runs Apple's safari-web-extension-converter (macOS + Xcode required).
//   node scripts/package-safari.mjs            -> generate Xcode project in ./safari
//   node scripts/package-safari.mjs --no-xcode -> only produce dist-safari/
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'fs'
import { execFileSync } from 'child_process'
import { join } from 'path'
import { drawIcon, encodePng } from './generate-icons.mjs'
import { fileURLToPath } from 'url'

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..')
const distDir = join(root, 'dist')
const outDir = join(root, 'dist-safari')
const projectDir = join(root, 'safari')
const BUNDLE_ID = 'com.fuatyazar.termbox'

if (!existsSync(join(distDir, 'manifest.json'))) {
  console.error('dist/ not found — run `npm run build` first.')
  process.exit(1)
}

rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })
cpSync(distDir, outDir, { recursive: true })

// Safari patches:
// - background.service_worker -> background.scripts (event page)
// - shorten description to Safari's 112-character limit
// - drop minimum_chrome_version (Chrome-only)
// - drop optional_host_permissions (not used at runtime; avoids converter warnings)
const manifest = JSON.parse(readFileSync(join(distDir, 'manifest.json'), 'utf8'))
const { optional_host_permissions: _o, minimum_chrome_version: _c, ...base } = manifest
const safariManifest = {
  ...base,
  // Safari (App Store Connect) allows at most 112 characters here; Chrome allows 132.
  description: 'Build your own glossary from any CSV. Built-in glossaries, PIN protection, 12 languages. Fully offline.',
  background: { scripts: [manifest.background.service_worker], type: 'module' },
}
writeFileSync(join(outDir, 'manifest.json'), JSON.stringify(safariManifest, null, 2))
console.log('Safari-ready extension written to dist-safari/')

if (process.argv.includes('--no-xcode')) process.exit(0)
if (process.platform !== 'darwin') {
  console.error('Skipping Xcode project generation: requires macOS with Xcode.')
  process.exit(0)
}

rmSync(projectDir, { recursive: true, force: true })
execFileSync('xcrun', [
  'safari-web-extension-converter', outDir,
  '--project-location', projectDir,
  '--app-name', 'TermBox',
  '--bundle-identifier', BUNDLE_ID,
  '--macos-only',
  '--no-open',
  '--no-prompt',
  '--force',
], { stdio: 'inherit' })
// The converter upscales the 128px icon (blurry). Re-render natively with the macOS icon grid
// (artwork = 824/1024 of the canvas, centered, transparent margin).
function macIcon(size) {
  const art = Math.round(size * 824 / 1024)
  const src = drawIcon(art), out = Buffer.alloc(size * size * 4, 0)
  const off = Math.floor((size - art) / 2)
  for (let y = 0; y < art; y++) src.copy(out, ((y + off) * size + off) * 4, y * art * 4, (y + 1) * art * 4)
  return encodePng(size, out)
}
const appDir = join(projectDir, 'TermBox', 'TermBox')
const iconSet = join(appDir, 'Assets.xcassets', 'AppIcon.appiconset')
for (const base of [16, 32, 128, 256, 512]) for (const scale of [1, 2])
  writeFileSync(join(iconSet, `mac-icon-${base}@${scale}x.png`), macIcon(base * scale))
writeFileSync(join(appDir, 'Resources', 'Icon.png'), macIcon(128))
console.log('App icons regenerated at native resolution')
console.log(`Xcode project generated in safari/ (bundle id ${BUNDLE_ID})`)
