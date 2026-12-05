import { useMemo } from 'react'
import { type TextStyle, useColorScheme } from 'react-native'
import { useSettings } from './settings'

// Same palette as the browser extension.
export const BRAND = '#3B4BC8'

export const LIGHT = {
  bg: '#f9fafb', surface: '#fff', border: '#e5e7eb',
  text: '#111827', secondary: '#374151', muted: '#9ca3af', primary: '#2563eb',
  error: '#dc2626', tag: '#eff6ff', tagText: '#2563eb',
}

export type Theme = typeof LIGHT

export const DARK: Theme = {
  bg: '#111827', surface: '#1f2937', border: '#374151',
  text: '#f9fafb', secondary: '#d1d5db', muted: '#6b7280', primary: '#60a5fa',
  error: '#f87171', tag: '#1e3a5f', tagText: '#93c5fd',
}

export const useTheme = (): Theme => useColorScheme() === 'dark' ? DARK : LIGHT

// Builds a screen's styles for the current theme, with the chosen text size applied.
export function useStyles<T extends object>(makeStyles: (theme: Theme) => T): T {
  const theme = useTheme()
  const { textSize } = useSettings()
  return useMemo(() => {
    const styles = makeStyles(theme)
    if (textSize === 0) return styles
    return Object.fromEntries(Object.entries(styles).map(([name, style]) => {
      const { fontSize, lineHeight } = style as TextStyle
      return [name, {
        ...style,
        ...(fontSize && { fontSize: fontSize + textSize }),
        ...(lineHeight && { lineHeight: lineHeight + textSize }),
      }]
    })) as T
  }, [makeStyles, theme, textSize])
}
