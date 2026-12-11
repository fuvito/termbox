import { draftOf, isCompleteDraft, type TermDraft } from '@termbox/core/edit'
import { Column } from '../Column'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, Text, TextInput } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { KeyboardAvoid } from '../KeyboardAvoid'
import { useSettings } from '../settings'
import { useLibrary } from '../LibraryContext'
import { useFormStyles } from '../ui'

const EMPTY: TermDraft = { term: '', fullForm: '', definition: '', aliases: '', domain: '', sourceReference: '' }

// Adds a term to a glossary, or edits one when termId is given.
export default function TermScreen() {
  const { t } = useSettings()
  const { s, theme } = useFormStyles()
  const { sourceId, termId } = useLocalSearchParams<{ sourceId: string; termId?: string }>()
  const { library, saveTerm, termsOf } = useLibrary()
  const source = library?.sources.find(x => x.id === sourceId)
  const existing = termsOf(sourceId).find(x => x.id === termId)
  const [draft, setDraft] = useState<TermDraft>(() => existing ? draftOf(existing) : EMPTY)
  // "More fields" starts open when the term being edited has any of them
  const [more, setMore] = useState(() => !!(existing && (existing.aliases.length || existing.domain || existing.sourceReference)))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const ready = !!source && isCompleteDraft(draft) && !busy

  async function submit() {
    if (!ready) return
    setBusy(true)
    setError(null)
    try {
      await saveTerm(sourceId, draft, termId)
      if (termId) router.back()
      else setDraft(EMPTY)    // stay here so several terms can be added in a row
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const input = (key: keyof TermDraft, placeholder: string, multiline = false) => (
    <TextInput style={[s.input, multiline && s.multiline]} value={draft[key] ?? ''} multiline={multiline}
      onChangeText={value => setDraft(d => ({ ...d, [key]: value }))}
      placeholder={placeholder} accessibilityLabel={placeholder} placeholderTextColor={theme.muted} />
  )

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={s.screen}>
      <Column>
      <Stack.Screen options={{ title: termId ? t('search.context.edit') : t('sources.addTerm.title') }} />
      <KeyboardAvoid><ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        {source && <Text style={s.note}>
          {t('sources.addTerm.addingTo', { name: source.name })} · {source.termCount}
        </Text>}
        {input('term', t('sources.addTerm.termPlaceholder'))}
        {input('fullForm', t('sources.addTerm.fullFormPlaceholder'))}
        {input('definition', t('sources.addTerm.definitionPlaceholder'), true)}
        <Pressable onPress={() => setMore(m => !m)} accessibilityRole="button" accessibilityState={{ expanded: more }}
          style={{ alignSelf: 'flex-start', paddingVertical: 6 }}>
          <Text style={{ color: theme.primary, fontSize: 15 }}>{more ? '▾' : '▸'} {t('sources.addTerm.moreFields')}</Text>
        </Pressable>
        {more && <>
          {input('aliases', t('sources.addTerm.aliasesPlaceholder'))}
          {input('domain', t('sources.addTerm.domainPlaceholder'))}
          {input('sourceReference', t('sources.addTerm.sourceReferencePlaceholder'))}
        </>}
        <Pressable style={[s.button, !ready && s.disabled]} onPress={() => { void submit() }} disabled={!ready}
          accessibilityRole="button">
          <Text style={s.buttonText}>{termId ? t('search.edit.save') : t('sources.addTerm.add')}</Text>
        </Pressable>
        <Pressable style={s.secondary} onPress={() => router.back()} accessibilityRole="button">
          <Text style={s.secondaryText}>{termId ? t('search.edit.cancel') : t('sources.addTerm.done')}</Text>
        </Pressable>
        {error && <Text style={s.error}>{error}</Text>}
      </ScrollView></KeyboardAvoid>
      </Column>
    </SafeAreaView>
  )
}
