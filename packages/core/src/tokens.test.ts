import { describe, expect, it } from 'vitest'
import { BRAND, DARK, LIGHT, type Palette } from './tokens'

function luminance(color: string): number {
  const hex = color.length === 4 ? `#${[...color.slice(1)].map(c => c + c).join('')}` : color    // #fff -> #ffffff
  const [r, g, b] = [1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

describe('palettes', () => {
  const cases: [string, Palette][] = [['light', LIGHT], ['dark', DARK]]

  it.each(cases)('%s: text colours are readable on the background and cards', (_, p) => {
    for (const surface of [p.bg, p.surface]) {
      expect(contrast(p.text, surface)).toBeGreaterThanOrEqual(7)
      expect(contrast(p.secondary, surface)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(p.muted, surface)).toBeGreaterThanOrEqual(4.5)
    }
  })

  it.each(cases)('%s: the edge of a text field can be seen (3:1)', (_, p) => {
    for (const surface of [p.bg, p.surface]) expect(contrast(p.fieldBorder, surface)).toBeGreaterThanOrEqual(3)
  })

  it.each(cases)('%s: matched text stays readable on the highlight', (_, p) => {
    expect(contrast(p.text, p.mark)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(p.secondary, p.mark)).toBeGreaterThanOrEqual(4.5)
  })

  it.each(cases)('%s: tags and errors are readable', (_, p) => {
    expect(contrast(p.tagText, p.tag)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(p.error, p.bg)).toBeGreaterThanOrEqual(4.5)
  })

  it('white text on the brand colour is readable', () => {
    expect(contrast('#ffffff', BRAND)).toBeGreaterThanOrEqual(4.5)
  })
})
