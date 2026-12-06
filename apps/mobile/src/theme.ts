import { useMemo } from 'react'
import { type TextStyle, useColorScheme } from 'react-native'
import { BRAND, DARK, LIGHT, type Palette } from '@termbox/core/tokens'
import { useSettings } from './settings'

export { BRAND }
export type Theme = Palette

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
