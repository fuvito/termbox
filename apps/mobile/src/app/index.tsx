import { rankTerms, type SearchResult } from '@termbox/core/search'
import { router, Stack } from 'expo-router'
import { useMemo, useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useSettings } from '../settings'
import { LockedNotice } from '../LockedNotice'
import { TermActions } from '../TermActions'
import { useGlossary, useLibrary } from '../LibraryContext'
import { BRAND, type Theme, useStyles, useTheme } from '../theme'

const RESULT_PAGE = 20    // shown at first, and added by each "show more"

export default function SearchScreen() {
  const { t } = useSettings()
  const theme = useTheme()
  const s = useStyles(makeStyles)
  const { library, loadError } = useLibrary()
  const [query, setQuery] = useState('')
  const [mode, setMode] = useState<'term' | 'definition'>('term')
  const [openId, setOpenId] = useState<string | null>(null)
  const [limit, setLimit] = useState(RESULT_PAGE)

  const { sources, active, glossary, locked } = useGlossary()
  const { results, hasMore } = useMemo(
    () => rankTerms(glossary, query, mode, limit),
    [glossary, query, mode, limit],
  )

  const openSources = () => router.push('/sources')

  const headerButton = (label: string, description: string, onPress: () => void) => (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button" accessibilityLabel={description}>
      <Text style={s.headerButton}>{label}</Text>
    </Pressable>
  )

  function renderResult({ item }: { item: SearchResult }) {
    const open = openId === item.id
    const sourceName = !active && sources.length > 1 ? sources.find(x => x.id === item.sourceId)?.name : null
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
        {sourceName && <Text style={s.detail}>{sourceName}</Text>}
        {open && <TermActions term={item} />}
      </Pressable>
    )
  }

  const empty = !library ? (loadError ? undefined : <ActivityIndicator style={s.spinner} />)
    : sources.length === 0 ? (
      <View>
        <Text style={s.empty}>{t('search.empty.body')}</Text>
        <Pressable style={s.button} onPress={openSources} accessibilityRole="button">
          <Text style={s.buttonText}>{t('search.empty.addGlossary')}</Text>
        </Pressable>
      </View>
    )
    : <Text style={s.empty}>{query.trim().length < 2 ? t('search.idle') : t('search.noResults', { query: query.trim() })}</Text>

  return (
    <SafeAreaView edges={['left', 'right']} style={s.screen}>
      <Stack.Screen options={{
        headerLeft: () => (
          <View style={s.headerButtons}>
            {headerButton('ⓘ', t('header.about'), () => router.push('/about'))}
            {headerButton('⚙\uFE0E', t('settings.title'), () => router.push('/settings'))}
          </View>
        ),
        headerRight: () => (
          <View style={s.headerButtons}>
            {headerButton('Az', t('header.browseAZ'), () => router.push('/browse'))}
            {headerButton('≡', t('header.manageSources'), openSources)}
          </View>
        ),
      }} />
      <TextInput style={s.input} value={query} onChangeText={text => { setQuery(text); setLimit(RESULT_PAGE) }}
        placeholder={t('search.placeholder')} placeholderTextColor={theme.muted}
        autoCapitalize="none" autoCorrect={false} clearButtonMode="while-editing" />
      <View style={s.row}>
        {(['term', 'definition'] as const).map(m => (
          <Pressable key={m} onPress={() => { setMode(m); setLimit(RESULT_PAGE) }} accessibilityRole="button"
            accessibilityState={{ selected: mode === m }} style={[s.chip, mode === m && s.chipOn]}>
            <Text style={[s.chipText, mode === m && s.chipTextOn]}>{t(`search.mode.${m}`)}</Text>
          </Pressable>
        ))}
      </View>
      {locked && active && <LockedNotice source={active} title="search.lockedTitle" body="search.lockedBody" action="search.enterPin" />}
      {sources.length > 0 && !locked && (
        <Pressable onPress={openSources} accessibilityRole="button">
          <Text style={s.subtitle} numberOfLines={1}>
            {active ? active.name : t('search.allSources')} · {t('sources.termCountPlural', { count: glossary.length })} ›
          </Text>
        </Pressable>
      )}
      {loadError && <Text style={s.error}>{loadError}</Text>}
      <FlatList data={results} keyExtractor={item => item.id} renderItem={renderResult}
        extraData={openId} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        contentContainerStyle={s.list} ListEmptyComponent={locked ? undefined : empty}
        ListFooterComponent={hasMore ? (
          <Pressable style={s.secondary} onPress={() => setLimit(n => n + RESULT_PAGE)} accessibilityRole="button">
            <Text style={s.secondaryText}>{t('search.showMore')}</Text>
          </Pressable>
        ) : undefined} />
    </SafeAreaView>
  )
}

const makeStyles = (c: Theme) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  headerButtons: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  headerButton: { color: '#fff', fontSize: 20, paddingHorizontal: 8 },
  input: { margin: 12, padding: 12, fontSize: 16, borderWidth: 1, borderRadius: 10, borderColor: c.border, backgroundColor: c.surface, color: c.text },
  row: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingBottom: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
  chipOn: { backgroundColor: BRAND, borderColor: BRAND },
  secondary: { margin: 12, padding: 12, alignItems: 'center', borderRadius: 10, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
  secondaryText: { color: c.primary, fontSize: 15, fontWeight: '600' },
  chipText: { color: c.secondary, fontSize: 13 },
  chipTextOn: { color: '#fff' },
  subtitle: { color: c.primary, fontSize: 13, paddingHorizontal: 14, paddingVertical: 4 },
  list: { padding: 12, paddingBottom: 40, gap: 8 },
  card: { padding: 12, borderRadius: 10, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, gap: 4 },
  term: { color: c.text, fontSize: 17, fontWeight: '700' },
  fullForm: { color: c.secondary, fontSize: 14 },
  tag: { alignSelf: 'flex-start', color: c.tagText, backgroundColor: c.tag, fontSize: 11, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, overflow: 'hidden' },
  definition: { color: c.secondary, fontSize: 14, lineHeight: 20 },
  detail: { color: c.muted, fontSize: 12 },
  empty: { color: c.muted, textAlign: 'center', padding: 24 },
  spinner: { padding: 24 },
  button: { alignSelf: 'center', backgroundColor: BRAND, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 12 },
  buttonText: { color: '#fff', fontWeight: '600' },
  error: { color: c.error, paddingHorizontal: 12, paddingBottom: 8 },
})
