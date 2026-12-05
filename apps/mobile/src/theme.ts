import { useColorScheme } from 'react-native'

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
