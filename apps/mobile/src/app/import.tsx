import { decodeLinkSource, findExistingSource, LinkError, parseSourceUrl } from '@termbox/core/link'
import { Column } from '../Column'
import { router, useLocalSearchParams } from 'expo-router'
import { useRef, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { downloadGlossary } from '../download'
import { useLibrary } from '../LibraryContext'
import { KeyboardAvoid } from '../KeyboardAvoid'
import { useSettings } from '../settings'
import { useFormStyles } from '../ui'

// Reached from a share link (termbox://import?url=…) or from "Add from URL".
export default function ImportScreen() {
  const { src } = useLocalSearchParams<{ src?: string }>()    // set by +native-intent
  // a second link must not inherit anything from the first
  return <ImportForm key={src ?? ''} linked={src === undefined ? undefined : decodeLinkSource(src)} />
}

function ImportForm({ linked }: { linked?: string }) {
  const { t } = useSettings()
  const { s, theme } = useFormStyles()
  const { library, add, select, isLocked } = useLibrary()
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const cancelled = useRef(false)

  // exactly what will be requested, so the person confirms the real address
  let target: URL | null = null
  try {
    target = parseSourceUrl(linked ?? typed)
  } catch {}
  const invalid = linked !== undefined && !target

  // not while adding: the new glossary would match itself
  const existing = target && library && !busy ? findExistingSource(library.sources, target.href) : undefined

  const leave = () => router.dismissTo('/')

  async function openExisting(id: string) {
    if (isLocked(id)) return router.replace({ pathname: '/pin', params: { sourceId: id, mode: 'unlock' } })
    try {
      await select(id)
      leave()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function submit() {
    if (!target || !library || busy) return
    setBusy(true)
    setError(null)
    cancelled.current = false
    try {
      const file = await downloadGlossary(target.href)
      if (cancelled.current) return
      try {
        await add(file.content, file.filename, file.url)
      } catch {
        throw new LinkError('import.error.notGlossary')
      }
      leave()
    } catch (e) {
      setError(t(e instanceof LinkError ? e.key : 'import.error.download'))
      setBusy(false)
    }
  }

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={s.screen}>
      <Column>
      <KeyboardAvoid><ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        {linked === undefined ? (
          <TextInput style={s.input} value={typed} onChangeText={setTyped} autoFocus editable={!busy}
            placeholder="https://…/glossary.csv" accessibilityLabel={t('import.title')} placeholderTextColor={theme.muted}
            autoCapitalize="none" autoCorrect={false} keyboardType="url"
            returnKeyType="done" onSubmitEditing={() => { if (!existing) void submit() }} />
        ) : (
          <>
            {!existing && <Text style={s.title} accessibilityRole="header">{t('import.confirm')}</Text>}
            {target && <Text style={s.title}>{target.hostname}</Text>}
            <Text style={s.input} selectable>{target?.href ?? linked}</Text>
          </>
        )}
        {existing ? (
          <>
            <Text style={s.note} accessibilityLiveRegion="polite">{t('import.exists', { name: existing.name })}</Text>
            <Pressable style={s.button} onPress={() => { void openExisting(existing.id) }} accessibilityRole="button">
              <Text style={s.buttonText}>{t('import.open')}</Text>
            </Pressable>
            {existing.url && !isLocked(existing.id) && (
              <Pressable style={s.secondary} accessibilityRole="button"
                onPress={() => router.replace({ pathname: '/source/[id]', params: { id: existing.id, check: '1' } })}>
                <Text style={s.secondaryText}>{t('update.check')}</Text>
              </Pressable>
            )}
          </>
        ) : (
          <>
            <Text style={s.note}>{t('import.warning')}</Text>
            <Pressable style={[s.button, (!target || !library || busy) && s.disabled]} disabled={!target || !library || busy}
              onPress={() => { void submit() }} accessibilityRole="button">
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.buttonText}>{t('import.add')}</Text>}
            </Pressable>
          </>
        )}
        <Pressable style={s.secondary} accessibilityRole="button"
          onPress={() => { cancelled.current = true; leave() }}>
          <Text style={s.secondaryText}>{t('sources.delete.cancel')}</Text>
        </Pressable>
        {(error || invalid) && <Text style={s.error}>{error ?? t('import.error.invalidUrl')}</Text>}
      </ScrollView></KeyboardAvoid>
      </Column>
    </SafeAreaView>
  )
}
