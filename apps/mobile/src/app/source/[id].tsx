import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Alert, Pressable, ScrollView, type StyleProp, Text, type TextStyle, type ViewStyle } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { exportGlossary } from '../../exportGlossary'
import { useSettings } from '../../settings'
import { useLibrary } from '../../LibraryContext'
import { useFormStyles } from '../../ui'

export default function SourceScreen() {
  const { t } = useSettings()
  const { s } = useFormStyles()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { library, remove } = useLibrary()
  const [error, setError] = useState<string | null>(null)
  const source = library?.sources.find(x => x.id === id)
  if (!library || !source) return null

  const terms = library.terms[source.id] ?? []
  const fail = (e: Error) => setError(e.message)

  const share = (format: 'csv' | 'json') => {
    setError(null)
    exportGlossary(source, terms, format).catch(fail)
  }

  function confirmDelete() {
    if (!source) return
    Alert.alert(t('sources.delete.confirm', { name: source.name }), undefined, [
      { text: t('sources.delete.cancel'), style: 'cancel' },
      {
        text: t('sources.delete.delete'),
        style: 'destructive',
        onPress: () => { remove(source.id).then(() => router.back()).catch(fail) },
      },
    ])
  }

  const button = (
    label: string, onPress: () => void,
    style: StyleProp<ViewStyle> = s.secondary, textStyle: StyleProp<TextStyle> = s.secondaryText,
  ) => (
    <Pressable style={style} onPress={onPress} accessibilityRole="button">
      <Text style={textStyle}>{label}</Text>
    </Pressable>
  )

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={s.screen}>
      <Stack.Screen options={{ title: t('sources.title') }} />
      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.title}>{source.name}</Text>
        <Text style={s.note}>{t(terms.length === 1 ? 'sources.termCount' : 'sources.termCountPlural', { count: terms.length })}</Text>
        {button(`+ ${t('sources.addTerm.title')}`,
          () => router.push({ pathname: '/term', params: { sourceId: source.id } }), s.button, s.buttonText)}
        {button(t('sources.download.csv'), () => share('csv'))}
        {button(t('sources.download.json'), () => share('json'))}
        {button(t('sources.delete.title'), confirmDelete, s.secondary, s.dangerText)}
        {error && <Text style={s.error}>{error}</Text>}
      </ScrollView>
    </SafeAreaView>
  )
}
