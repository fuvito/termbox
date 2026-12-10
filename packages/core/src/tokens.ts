// Design tokens shared by the extension and the mobile app, so the two cannot drift.
// Plain data only: no DOM, React or React Native.

export const BRAND = '#3B4BC8'

export interface Palette {
  bg: string; surface: string; border: string
  text: string; secondary: string; muted: string; primary: string
  inputBorder: string; error: string; tag: string; tagText: string
  fieldBorder: string // the edge of a text field: at least 3:1 on bg and surface (WCAG 1.4.11), unlike border and inputBorder, which only separate
  focus: string
  warn: string    // notices such as "Copied"
  mark: string    // background behind matched text
}

// Muted text meets 4.5:1 against bg and surface in both palettes.
export const LIGHT: Palette = {
  bg: '#f9fafb', surface: '#fff', border: '#e5e7eb',
  text: '#111827', secondary: '#374151', muted: '#6b7280', primary: '#2563eb',
  inputBorder: '#d1d5db', error: '#dc2626', tag: '#eff6ff', tagText: '#2563eb',
  fieldBorder: '#878f9c',
  focus: '#6d7bf0', warn: '#92400e', mark: '#dbe0ff',
}

export const DARK: Palette = {
  bg: '#111827', surface: '#1f2937', border: '#374151',
  text: '#f9fafb', secondary: '#d1d5db', muted: '#9ca3af', primary: '#60a5fa',
  inputBorder: '#4b5563', error: '#f87171', tag: '#1e3a5f', tagText: '#93c5fd',
  fieldBorder: '#727b8a',
  focus: '#8b97f5', warn: '#fbbf24', mark: '#3b4380',
}

export const SPACE = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const
export const RADIUS = { sm: 8, md: 12, lg: 16, pill: 999 } as const
