import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (p: string) => readFileSync(resolve(import.meta.dirname, p), 'utf8')
const pkg = JSON.parse(read('../package.json'))

describe('@termbox/glossary', () => {
  it('ships exactly the script that fuatyazar.com serves', () => {
    expect(read('../termbox-glossary.js')).toBe(read('../../../apps/web/public/termbox-glossary.js'))
  })
  it('is a plain script that registers the element and falls back to the public embed page', () => {
    const js = read('../termbox-glossary.js')
    expect(js).toContain("customElements.define('termbox-glossary'")
    expect(js).toContain('https://www.fuatyazar.com/termbox/web/embed.html')
    expect(js).not.toMatch(/^\s*(import|export)\s/m) // not a module: it loads from any <script> tag
  })
  it('is set up for CDNs and bundlers, and publishes only what it needs', () => {
    expect(pkg.name).toBe('@termbox/glossary')
    expect(pkg.jsdelivr).toBe('./termbox-glossary.js')
    expect(pkg.unpkg).toBe('./termbox-glossary.js')
    expect(pkg.sideEffects).toBe(true) // importing it registers the element, so it must not be tree-shaken away
    expect(pkg.files).toEqual(['termbox-glossary.js', 'README.md', 'LICENSE'])
    expect(pkg.publishConfig.access).toBe('public')
  })
})
