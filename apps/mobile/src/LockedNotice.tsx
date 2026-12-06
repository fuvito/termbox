import type { GlossarySource } from '@termbox/core/types'
import { router } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { useSettings } from './settings'
import { useFormStyles } from './ui'

// Shown in place of terms while the selected glossary is locked.
export function LockedNotice({ source, title, body, action }: {
  source: GlossarySource; title: string; body: string; action: string
}) {
  const { t } = useSettings()
  const { s } = useFormStyles()
  return (
    <View style={s.content}>
      <Text style={s.title} accessibilityRole="header">🔒 {t(title, { name: source.name })}</Text>
      <Text style={s.note}>{t(body)}</Text>
      <Pressable style={s.button} accessibilityRole="button"
        onPress={() => router.push({ pathname: '/pin', params: { sourceId: source.id, mode: 'unlock' } })}>
        <Text style={s.buttonText}>{t(action)}</Text>
      </Pressable>
    </View>
  )
}
