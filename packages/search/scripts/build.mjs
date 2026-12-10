// Compiles the shared source with tsc, then makes the relative imports valid for Node and bundlers
// that need file extensions (the source leaves them out).
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
rmSync(join(root, 'dist'), { recursive: true, force: true })
execFileSync('npx', ['tsc', '-p', 'tsconfig.json'], { cwd: root, stdio: 'inherit' })

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p)
    else if (/\.(js|d\.ts)$/.test(name)) {
      const text = readFileSync(p, 'utf8').replace(/(from\s+['"])(\.{1,2}\/[^'"]+?)(['"])/g, (m, a, spec, c) => (/\.js$/.test(spec) ? m : `${a}${spec}.js${c}`))
      writeFileSync(p, text)
    }
  }
}
walk(join(root, 'dist'))
console.log('built dist')
