import { BRAND, DARK, LIGHT, type Palette } from '@termbox/core/tokens'

export type ThemeMode = 'light' | 'dark'

// Turn the shared palette into CSS variables on <html>, so every style uses var(--tb-...).
export function paletteVars(p: Palette): Record<string, string> {
  return {
    '--tb-brand': BRAND,
    '--tb-bg': p.bg,
    '--tb-surface': p.surface,
    '--tb-border': p.border,
    '--tb-text': p.text,
    '--tb-secondary': p.secondary,
    '--tb-muted': p.muted,
    '--tb-primary': p.primary,
    '--tb-input-border': p.inputBorder,
    '--tb-field-border': p.fieldBorder,
    '--tb-error': p.error,
    '--tb-tag': p.tag,
    '--tb-tag-text': p.tagText,
    '--tb-focus': p.focus,
    '--tb-warn': p.warn,
    '--tb-mark': p.mark,
  }
}

export function applyTheme(mode: ThemeMode, root: HTMLElement = document.documentElement): void {
  const vars = paletteVars(mode === 'dark' ? DARK : LIGHT)
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v)
  root.dataset.theme = mode
  root.style.colorScheme = mode
}

export function systemTheme(): ThemeMode {
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}
