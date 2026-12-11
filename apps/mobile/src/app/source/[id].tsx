import { router, Stack, useLocalSearchParams } from 'expo-router'
import { Column } from '../../Column'
import { useEffect, useState } from 'react'
import { Alert, Pressable, ScrollView, type StyleProp, Text, type TextStyle, type ViewStyle } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { LinkError } from '@termbox/core/link'
import { diffTerms, hasChanges } from '@termbox/core/refresh'
import { importGlossary } from '@termbox/core/import'
import { downloadGlossary } from '../../download'
import { exportGlossary } from '../../exportGlossary'
import { useSettings } from '../../settings'
import { useLibrary } from '../../LibraryContext'
import { useFormStyles } from '../../ui'

export default function SourceScreen() {
  const { t } = useSettings()
  const { s } = useFormStyles()
  const { id, check } = useLocalSearchParams<{ id: string; check?: string }>()    // check: look for updates on arrival
  const { library, remove, isLocked, termsOf, lock, unprotect, refresh } = useLibrary()
  const [error, setError] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)
  const source = library?.sources.find(x => x.id === id)
  // once, on arrival from the import screen
  // biome-ignore lint/correctness/useExhaustiveDependencies: must not run again when the library changes
  useEffect(() => {
    if (check && source && !isLocked(source.id)) void checkForUpdate()
  }, [])
  if (!library || !source) return null

  const terms = termsOf(source.id)
  const locked = isLocked(source.id)
  const openPin = (mode: 'setup' | 'unlock') => router.push({ pathname: '/pin', params: { sourceId: source.id, mode } })
  const fail = (e: Error) => setError(e.message)

  const share = (format: 'csv' | 'json') => {
    setError(null)
    exportGlossary(source, terms, format).catch(fail)
  }

  async function checkForUpdate() {
    if (!source?.url) return
    setError(null)
    setChecking(true)
    try {
      const file = await downloadGlossary(source.url)
      const fresh = importGlossary(file.content, file.filename, { id: source.id, existing: [], fallbackName: source.name }).terms
      const changes = diffTerms(terms, fresh)
      if (fresh.length === 0) throw new LinkError('import.error.notGlossary')
      if (!hasChanges(changes)) return Alert.alert(t('update.upToDate'))
      Alert.alert(t('update.title'), `${t('update.summary', { ...changes })}\n\n${t('update.warning')}`, [
        { text: t('sources.delete.cancel'), style: 'cancel' },
        { text: t('update.apply'), onPress: () => { refresh(source.id, file.content, file.filename).catch(fail) } },
      ])
    } catch (e) {
      setError(t(e instanceof LinkError ? e.key : 'import.error.download'))
    } finally {
      setChecking(false)
    }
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
      <Column>
      <Stack.Screen options={{ title: t('sources.title') }} />
      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.title} accessibilityRole="header">{source.name}</Text>
        <Text style={s.note}>{t('sources.termCount', { count: source.termCount })}</Text>
        {locked ? (
          // as in the extension, nothing else is possible until the source is unlocked
          button(t('pin.unlock.title'), () => openPin('unlock'), s.button, s.buttonText)
        ) : (
          <>
            {button(`+ ${t('sources.addTerm.title')}`,
              () => router.push({ pathname: '/term', params: { sourceId: source.id } }), s.button, s.buttonText)}
            {source.type === 'url' && source.url && button(
              checking ? '…' : t('update.check'), () => { if (!checking) void checkForUpdate() })}
            {button(t('sources.download.csv'), () => share('csv'))}
            {button(t('sources.download.json'), () => share('json'))}
            {source.secured ? (
              <>
                {button(t('sources.lock.lockNow'), () => lock(source.id))}
                {button(t('sources.lock.removePin'), () => { unprotect(source.id).catch(fail) })}
              </>
            ) : button(t('sources.lock.addPin'), () => openPin('setup'))}
            {button(t('sources.delete.title'), confirmDelete, s.secondary, s.dangerText)}
          </>
        )}
        {error && <Text style={s.error}>{error}</Text>}
      </ScrollView>
      </Column>
    </SafeAreaView>
  )
}
