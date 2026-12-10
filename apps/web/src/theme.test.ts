import { DARK, LIGHT } from '@termbox/core/tokens'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { applyTheme, paletteVars, systemTheme } from './theme'

describe('paletteVars', () => {
  it('maps every palette colour to a CSS variable', () => {
    const v = paletteVars(LIGHT)
    expect(v['--tb-bg']).toBe(LIGHT.bg)
    expect(v['--tb-primary']).toBe(LIGHT.primary)
    expect(v['--tb-mark']).toBe(LIGHT.mark)
  })
  it('gives dark and light different backgrounds', () => {
    expect(paletteVars(DARK)['--tb-bg']).not.toBe(paletteVars(LIGHT)['--tb-bg'])
  })
})

describe('applyTheme', () => {
  it('sets the variables, the theme name and the colour scheme on the root', () => {
    const props: Record<string, string> = {}
    const root = {
      dataset: {} as Record<string, string>,
      style: { colorScheme: '', setProperty: (k: string, v: string) => { props[k] = v } },
    } as unknown as HTMLElement
    applyTheme('dark', root)
    expect(props['--tb-bg']).toBe(DARK.bg)
    expect(root.dataset.theme).toBe('dark')
    expect(root.style.colorScheme).toBe('dark')
    applyTheme('light', root)
    expect(props['--tb-bg']).toBe(LIGHT.bg)
  })
})

describe('systemTheme', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('is light when matchMedia is not available', () => {
    expect(systemTheme()).toBe('light')
  })
  it('follows the system dark setting', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    expect(systemTheme()).toBe('dark')
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    expect(systemTheme()).toBe('light')
  })
})
