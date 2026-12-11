import { router } from 'expo-router'
import { Column } from '../Column'
import { useState } from 'react'
import { Pressable, ScrollView, Text, TextInput } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { KeyboardAvoid } from '../KeyboardAvoid'
import { useSettings } from '../settings'
import { useLibrary } from '../LibraryContext'
import { useFormStyles } from '../ui'

export default function NewGlossaryScreen() {
  const { t } = useSettings()
  const { s, theme } = useFormStyles()
  const { create } = useLibrary()
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit() {
    if (busy) return
    setBusy(true)
    try {
      const id = await create(name)
      router.replace({ pathname: '/source/[id]', params: { id } })
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={s.screen}>
      <Column>
      <KeyboardAvoid><ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <TextInput style={s.input} value={name} onChangeText={setName} autoFocus returnKeyType="done"
          onSubmitEditing={() => { void submit() }}
          placeholder={t('sources.newGlossary.namePlaceholder')} accessibilityLabel={t('sources.newGlossary.namePlaceholder')} placeholderTextColor={theme.muted} />
        <Pressable style={[s.button, busy && s.disabled]} onPress={() => { void submit() }} disabled={busy}
          accessibilityRole="button">
          <Text style={s.buttonText}>{t('sources.newGlossary.create')}</Text>
        </Pressable>
        {error && <Text style={s.error}>{error}</Text>}
      </ScrollView></KeyboardAvoid>
      </Column>
    </SafeAreaView>
  )
}
