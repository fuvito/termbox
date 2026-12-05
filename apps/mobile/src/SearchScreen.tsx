import { BUILTIN_STRINGS, createT } from '@termbox/core/i18n'
import { importGlossary } from '@termbox/core/import'
import { rankTerms, type SearchResult } from '@termbox/core/search'
import type { GlossarySource } from '@termbox/core/types'
import * as DocumentPicker from 'expo-document-picker'
import { File } from 'expo-file-system'
import { getLocales } from 'expo-localization'
import { useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator, Alert, FlatList, Pressable, ScrollView, StyleSheet,
  Text, TextInput, useColorScheme, View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { type Library, loadLibrary, saveLibrary } from './library'
import { BRAND, DARK, LIGHT, type Theme } from './theme'

const RESULT_LIMIT = 50
const language = getLocales()[0].languageCode ?? 'en'
const t = createT(BUILTIN_STRINGS[language] ?? BUILTIN_STRINGS.en)

export function SearchScreen() {
  const theme = useColorScheme() === 'dark' ? DARK : LIGHT
  const s = useMemo(() => makeStyles(theme), [theme])

  // null until loaded, so a failed load can never be overwritten by an import
  const [library, setLibrary] = useState<Library | null>(null)
  const [activeId, setActiveId] = useState<string>('all')
  const [query, setQuery] = useState('')
  const [mode, setMode] = useState<'term' | 'definition'>('term')
  const [openId, setOpenId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    loadLibrary().then(setLibrary).catch((e: Error) => setError(e.message))
  }, [])

  const sources = library?.sources ?? []
  const glossary = useMemo(() => {
    if (!library) return []
    const ids = activeId === 'all' ? library.sources.map(x => x.id) : [activeId]
    return ids.flatMap(id => library.terms[id] ?? [])
  }, [library, activeId])
  const { results, hasMore } = useMemo(
    () => rankTerms(glossary, query, mode, RESULT_LIMIT),
    [glossary, query, mode],
  )

  async function update(next: Library) {
    await saveLibrary(next)
    setLibrary(next)
  }

  async function addFromFile() {
    if (!library) return
    setError(null)
    try {
      // CSV and JSON MIME types vary between file providers, so accept any file
      const picked = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true })
      if (picked.canceled) return
      setBusy(true)
      const asset = picked.assets[0]
      const id = `src-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
      const { source, terms } = importGlossary(await new File(asset.uri).text(), asset.name, {
        id, existing: library.sources, fallbackName: t('autoName.default'),
      })
      if (terms.length === 0) throw new Error(t('sources.error.failedToLoad'))
      await update({ sources: [...library.sources, source], terms: { ...library.terms, [id]: terms } })
      setActiveId(id)
    } catch (e) {
      setError((e as Error).message || t('sources.error.failedToLoad'))
    } finally {
      setBusy(false)
    }
  }

  function confirmDelete(source: GlossarySource) {
    if (!library) return
    Alert.alert(t('sources.delete.confirm', { name: source.name }), undefined, [
      { text: t('sources.delete.cancel'), style: 'cancel' },
      {
        text: t('sources.delete.delete'),
        style: 'destructive',
        onPress: () => {
          const { [source.id]: _removed, ...terms } = library.terms
          update({ sources: library.sources.filter(x => x.id !== source.id), terms })
            .then(() => setActiveId('all'))
            .catch((e: Error) => setError(e.message))
        },
      },
    ])
  }

  function chip(id: string, label: string, onLongPress?: () => void) {
    const on = activeId === id
    return (
      <Pressable key={id} onPress={() => setActiveId(id)} onLongPress={onLongPress}
        accessibilityRole="button" accessibilityState={{ selected: on }}
        style={[s.chip, on && s.chipOn]}>
        <Text style={[s.chipText, on && s.chipTextOn]}>{label}</Text>
      </Pressable>
    )
  }

  function renderResult({ item }: { item: SearchResult }) {
    const open = openId === item.id
    return (
      <Pressable style={s.card} onPress={() => setOpenId(open ? null : item.id)}>
        <Text style={s.term}>{item.term}</Text>
        {item.fullForm && <Text style={s.fullForm}>{item.fullForm}</Text>}
        {item.domain && <Text style={s.tag}>{item.domain}</Text>}
        <Text style={s.definition} numberOfLines={open ? undefined : 2}>{item.definition}</Text>
        {open && item.aliases.length > 0 &&
          <Text style={s.detail}>{t('search.alsoKnownAs', { aliases: item.aliases.join(', ') })}</Text>}
        {open && item.sourceReference &&
          <Text style={s.detail}>{t('search.sourceRef', { ref: item.sourceReference })}</Text>}
      </Pressable>
    )
  }

  const emptyText = sources.length === 0 ? t('search.empty.body')
    : query.trim().length < 2 ? t('search.idle')
    : t('search.noResults', { query: query.trim() })

  return (
    <View style={s.screen}>
      <SafeAreaView edges={['top']} style={s.header}>
        <Text style={s.title}>TermBox</Text>
        <Pressable onPress={addFromFile} disabled={!library || busy} accessibilityRole="button">
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.add}>{t('sources.btn.addFromFile')}</Text>}
        </Pressable>
      </SafeAreaView>

      <SafeAreaView edges={['left', 'right']} style={s.body}>
        <TextInput style={s.input} value={query} onChangeText={setQuery}
          placeholder={t('search.placeholder')} placeholderTextColor={theme.muted}
          autoCapitalize="none" autoCorrect={false} clearButtonMode="while-editing" />
        <View style={s.row}>
          {(['term', 'definition'] as const).map(m => (
            <Pressable key={m} onPress={() => setMode(m)} accessibilityRole="button"
              accessibilityState={{ selected: mode === m }} style={[s.chip, mode === m && s.chipOn]}>
              <Text style={[s.chipText, mode === m && s.chipTextOn]}>{t(`search.mode.${m}`)}</Text>
            </Pressable>
          ))}
        </View>
        {sources.length > 0 && (
          <ScrollView horizontal style={s.sources} contentContainerStyle={s.row}
            showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {sources.length > 1 && chip('all', t('search.allSources'))}
            {sources.map(x => sources.length === 1
              ? <Pressable key={x.id} onLongPress={() => confirmDelete(x)} style={[s.chip, s.chipOn]}>
                  <Text style={[s.chipText, s.chipTextOn]}>{x.name} · {x.termCount}</Text>
                </Pressable>
              : chip(x.id, `${x.name} · ${x.termCount}`, () => confirmDelete(x)))}
          </ScrollView>
        )}
        {error && <Text style={s.error}>{error}</Text>}
        <FlatList data={results} keyExtractor={item => item.id} renderItem={renderResult}
          extraData={openId} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
          contentContainerStyle={s.list}
          ListEmptyComponent={<Text style={s.empty}>{emptyText}</Text>}
          ListFooterComponent={hasMore ? <Text style={s.empty}>{t('search.hasMore')}</Text> : undefined} />
      </SafeAreaView>
    </View>
  )
}

const makeStyles = (c: Theme) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  header: { backgroundColor: BRAND, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12 },
  title: { color: '#fff', fontSize: 20, fontWeight: '700', paddingTop: 8 },
  add: { color: '#fff', fontSize: 15, fontWeight: '600', paddingTop: 8 },
  body: { flex: 1 },
  input: { margin: 12, padding: 12, fontSize: 16, borderWidth: 1, borderRadius: 10, borderColor: c.border, backgroundColor: c.surface, color: c.text },
  row: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingBottom: 8 },
  sources: { flexGrow: 0 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
  chipOn: { backgroundColor: BRAND, borderColor: BRAND },
  chipText: { color: c.secondary, fontSize: 13 },
  chipTextOn: { color: '#fff' },
  list: { padding: 12, paddingBottom: 40, gap: 8 },
  card: { padding: 12, borderRadius: 10, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, gap: 4 },
  term: { color: c.text, fontSize: 17, fontWeight: '700' },
  fullForm: { color: c.secondary, fontSize: 14 },
  tag: { alignSelf: 'flex-start', color: c.tagText, backgroundColor: c.tag, fontSize: 11, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, overflow: 'hidden' },
  definition: { color: c.secondary, fontSize: 14, lineHeight: 20 },
  detail: { color: c.muted, fontSize: 12 },
  empty: { color: c.muted, textAlign: 'center', padding: 24 },
  error: { color: c.error, paddingHorizontal: 12, paddingBottom: 8 },
})
