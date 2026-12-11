import type { ReactNode } from 'react'
import { View } from 'react-native'

// On a wide screen (iPad, or a phone turned sideways) lines of text would run the whole width. This keeps
// the content in a readable column in the middle; on a phone it takes all the room, as before.
export const COLUMN_MAX_WIDTH = 760

export function Column({ children }: { children: ReactNode }) {
  return <View style={{ flex: 1, width: '100%', maxWidth: COLUMN_MAX_WIDTH, alignSelf: 'center' }}>{children}</View>
}
