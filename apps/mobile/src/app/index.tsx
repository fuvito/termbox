import type { IconName } from '@termbox/core/icons'
import { Column } from '../Column'
import { matchedAlias } from '@termbox/core/highlight'
import { rankTerms, type SearchResult } from '@termbox/core/search'
import { router, Stack } from 'expo-router'
import * as Clipboard from 'expo-clipboard'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Icon } from '../Icon'
import { Marked } from '../Marked'
import { useSettings } from '../settings'
import { LockedNotice } from '../LockedNotice'
import { TermActions } from '../TermActions'
import { useGlossary, useLibrary } from '../LibraryContext'
import { BRAND, type Theme, useStyles, useTheme } from '../theme'

const RESULT_PAGE = 20    // shown at first, and added by each "show more"

export default function SearchScreen() {
  const { t, copyOnOpen } = useSettings()
  const theme = useTheme()
  const s = useStyles(makeStyles)
  const { library, loadError } = useLibrary()
  const [query, setQuery] = useState('')
  const [mode, setMode] = useState<'term' | 'definition'>('term')
  const [openId, setOpenId] = useState<string | null>(null)
  const [limit, setLimit] = useState(RESULT_PAGE)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const copyTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(copyTimer.current), [])

  const { sources, active, glossary, locked } = useGlossary()
  const { results, hasMore } = useMemo(
    () => rankTerms(glossary, query, mode, limit),
    [glossary, query, mode, limit],
  )

  async function copyOpened(item: SearchResult) {
    await Clipboard.setStringAsync(item.definition)
    setCopiedId(item.id)
    clearTimeout(copyTimer.current)
    copyTimer.current = setTimeout(() => setCopiedId(null), 1500)
  }

  const openSources = () => router.push('/sources')

  const headerButton = (icon: IconName, description: string, onPress: () => void) => (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button" accessibilityLabel={description} style={s.headerButton}>
      <Icon name={icon} size={22} color="#fff" />
    </Pressable>
  )

  function renderResult({ item }: { item: SearchResult }) {
    const open = openId === item.id
    const sourceName = !active && sources.length > 1 ? sources.find(x => x.id === item.sourceId)?.name : null
    return (
      <Pressable style={s.card} onPress={() => { setOpenId(open ? null : item.id); if (!open && copyOnOpen) void copyOpened(item) }} accessibilityRole="button"
        accessibilityState={{ expanded: open }}>
        <Text style={s.term}>{mode === 'term' ? <Marked text={item.term} query={query} /> : item.term}</Text>
        {item.fullForm && <Text style={s.fullForm}>{item.fullForm}</Text>}
        {item.domain && <Text style={s.tag}>{item.domain}</Text>}
        <Text style={s.definition} numberOfLines={open ? undefined : 2}>
          {mode === 'definition' ? <Marked text={item.definition} query={query} /> : item.definition}
        </Text>
        {!open && mode === 'term' && item.matchType === 'alias' && matchedAlias(item, query) &&
          <Text style={s.detail}>{t('search.matchedAlias', { alias: matchedAlias(item, query) as string })}</Text>}
        {open && item.aliases.length > 0 &&
          <Text style={s.detail}>{t('search.alsoKnownAs', { aliases: item.aliases.join(', ') })}</Text>}
        {open && item.sourceReference &&
          <Text style={s.detail}>{t('search.sourceRef', { ref: item.sourceReference })}</Text>}
        {sourceName && <Text style={s.detail}>{sourceName}</Text>}
        {copiedId === item.id && <Text style={s.copied}>{t('browse.copied')}</Text>}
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
      <Column>
      <Stack.Screen options={{
        headerLeft: () => (
          <View style={s.headerButtons}>
            {headerButton('info', t('header.about'), () => router.push('/about'))}
            {headerButton('sliders', t('settings.title'), () => router.push('/settings'))}
          </View>
        ),
        headerRight: () => (
          <View style={s.headerButtons}>
            {headerButton('list', t('header.browseAZ'), () => router.push('/browse'))}
            {headerButton('book', t('header.manageSources'), openSources)}
          </View>
        ),
      }} />
      {sources.length > 0 && !locked && (
        <Pressable onPress={openSources} accessibilityRole="button" style={s.glossaryChip}>
          <Icon name="book" size={14} color={theme.secondary} />
          <Text style={s.glossaryChipText} numberOfLines={1}>{active ? active.name : t('search.allSources')}</Text>
          <Icon name="chevronDown" size={14} color={theme.secondary} />
        </Pressable>
      )}
      <View style={s.field}>
        <Icon name="search" size={18} color={theme.muted} />
        <TextInput style={s.fieldInput} value={query} onChangeText={text => { setQuery(text); setLimit(RESULT_PAGE) }}
          placeholder={t('search.placeholder')} accessibilityLabel={t('search.placeholder')} placeholderTextColor={theme.muted}
          autoCapitalize="none" autoCorrect={false} returnKeyType="search" />
        {query.length > 0 && (
          <Pressable onPress={() => { setQuery(''); setLimit(RESULT_PAGE) }} hitSlop={10} accessibilityRole="button"
            accessibilityLabel={t('search.clearSearch')}>
            <Icon name="x" size={18} color={theme.muted} />
          </Pressable>
        )}
      </View>
      <View style={s.row}>
        {(['term', 'definition'] as const).map(m => (
          <Pressable key={m} onPress={() => { setMode(m); setLimit(RESULT_PAGE) }} accessibilityRole="button"
            accessibilityState={{ selected: mode === m }} style={[s.chip, mode === m && s.chipOn]}>
            <Text style={[s.chipText, mode === m && s.chipTextOn]}>{t(`search.mode.${m}`)}</Text>
          </Pressable>
        ))}
      </View>
      {locked && active && <LockedNotice source={active} title="search.lockedTitle" body="search.lockedBody" action="search.enterPin" />}
      {loadError && <Text style={s.error}>{loadError}</Text>}
      <FlatList data={results} keyExtractor={item => item.id} renderItem={renderResult}
        extraData={`${openId} ${copiedId}`} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        contentContainerStyle={s.list} ListEmptyComponent={locked ? undefined : empty}
        ListFooterComponent={hasMore ? (
          <Pressable style={s.secondary} onPress={() => setLimit(n => n + RESULT_PAGE)} accessibilityRole="button">
            <Text style={s.secondaryText}>{t('search.showMore')}</Text>
          </Pressable>
        ) : undefined} />
      </Column>
    </SafeAreaView>
  )
}

const makeStyles = (c: Theme) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  copied: { color: c.primary, fontSize: 12, textAlign: 'right' },
  headerButtons: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  headerButton: { paddingHorizontal: 8, paddingVertical: 4 },
  glossaryChip: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, marginHorizontal: 12, marginTop: 12, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, maxWidth: '92%' },
  glossaryChipText: { color: c.secondary, fontSize: 13, flexShrink: 1 },
  field: { flexDirection: 'row', alignItems: 'center', gap: 10, margin: 12, paddingHorizontal: 14, height: 48, borderRadius: 14, borderWidth: 1, borderColor: c.fieldBorder, backgroundColor: c.surface },
  fieldInput: { flex: 1, fontSize: 17, color: c.text, paddingVertical: 0 },
  row: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingBottom: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
  chipOn: { backgroundColor: BRAND, borderColor: BRAND },
  secondary: { margin: 12, padding: 12, alignItems: 'center', borderRadius: 10, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
  secondaryText: { color: c.primary, fontSize: 15, fontWeight: '600' },
  chipText: { color: c.secondary, fontSize: 13 },
  chipTextOn: { color: '#fff' },
  list: { padding: 12, paddingBottom: 40, gap: 8 },
  card: { padding: 14, borderRadius: 14, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, gap: 6 },
  term: { color: c.text, fontSize: 17, fontWeight: '700' },
  fullForm: { color: c.secondary, fontSize: 14 },
  tag: { alignSelf: 'flex-start', color: c.tagText, backgroundColor: c.tag, fontSize: 11, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, overflow: 'hidden' },
  definition: { color: c.secondary, fontSize: 15, lineHeight: 22 },
  detail: { color: c.muted, fontSize: 12 },
  empty: { color: c.muted, textAlign: 'center', padding: 24 },
  spinner: { padding: 24 },
  button: { alignSelf: 'center', backgroundColor: BRAND, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 12 },
  buttonText: { color: '#fff', fontWeight: '600' },
  error: { color: c.error, paddingHorizontal: 12, paddingBottom: 8 },
})
