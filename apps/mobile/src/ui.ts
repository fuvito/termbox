import { useMemo } from 'react'
import { StyleSheet } from 'react-native'
import { BRAND, type Theme, useTheme } from './theme'

// Styles shared by the form and action screens.
const makeStyles = (c: Theme) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  content: { padding: 12, gap: 10 },
  title: { color: c.text, fontSize: 20, fontWeight: '700' },
  note: { color: c.muted, fontSize: 13 },
  input: { padding: 12, fontSize: 16, borderWidth: 1, borderRadius: 10, borderColor: c.border, backgroundColor: c.surface, color: c.text },
  multiline: { minHeight: 120, textAlignVertical: 'top' },
  button: { alignItems: 'center', backgroundColor: BRAND, borderRadius: 10, padding: 14 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  secondary: { alignItems: 'center', borderRadius: 10, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, padding: 14 },
  secondaryText: { color: c.primary, fontSize: 16, fontWeight: '600' },
  dangerText: { color: c.error, fontSize: 16, fontWeight: '600' },
  disabled: { opacity: 0.5 },
  error: { color: c.error },
})

export function useFormStyles() {
  const theme = useTheme()
  return { theme, s: useMemo(() => makeStyles(theme), [theme]) }
}
