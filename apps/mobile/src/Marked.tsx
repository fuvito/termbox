import { matchRange, splitMatch } from '@termbox/core/highlight'
import { Text } from 'react-native'
import { useTheme } from './theme'

// Text with the part that matches the search marked. Goes inside a <Text>.
export function Marked({ text, query }: { text: string; query: string }) {
  const theme = useTheme()
  const { before, match, after } = splitMatch(text, matchRange(text, query))
  if (!match) return <>{text}</>
  return <>{before}<Text style={{ backgroundColor: theme.mark }}>{match}</Text>{after}</>
}
