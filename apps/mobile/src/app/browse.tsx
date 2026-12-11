import { groupByLetter } from '@termbox/core/browse'
import type { TermEntry } from '@termbox/core/types'
import * as Clipboard from 'expo-clipboard'
import { useRouter } from 'expo-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, ScrollView, SectionList, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Column } from '../Column'
import { Icon } from '../Icon'
import { useGlossary } from '../LibraryContext'
import { LockedNotice } from '../LockedNotice'
import { useSettings } from '../settings'
import { TermActions } from '../TermActions'
import { type Theme, useStyles, useTheme } from '../theme'

export default function BrowseScreen() {
  const { t, copyOnOpen } = useSettings()
  const s = useStyles(makeStyles)
  const router = useRouter()
  const theme = useTheme()
  const { sources, active, glossary, locked } = useGlossary()
  const sections = useMemo(
    () => groupByLetter(glossary).map(g => ({ title: g.letter, data: g.terms })),
    [glossary],
  )
  const [openId, setOpenId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [current, setCurrent] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  async function press(item: TermEntry) {
    setOpenId(openId === item.id ? null : item.id)
    if (!copyOnOpen) return
    await Clipboard.setStringAsync(item.definition)
    setCopiedId(item.id)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopiedId(null), 1500)
  }

  // The rows differ in height, so jumping to a far letter by position is a guess that often failed. Instead the
  // list is drawn from the chosen letter on (a fresh list, so it starts exactly there); a button at the top brings
  // the earlier letters back.
  // the choice belongs to the glossary it was made in; another glossary starts at its first letter
  const [pick, setPick] = useState({ of: sections, at: 0 })
  const from = pick.of === sections ? pick.at : 0
  const shown = useMemo(() => sections.slice(from), [sections, from])
  function jumpTo(index: number) {
    setPick({ of: sections, at: index })
    setCurrent(sections[index]?.title ?? null)
  }
  const viewable = useRef(({ viewableItems }: { viewableItems: { section?: { title: string } }[] }) => {
    const first = viewableItems[0]?.section?.title
    if (first) setCurrent(first)
  })

  if (locked && active) {
    return <LockedNotice source={active} title="browse.lockedTitle" body="browse.lockedBody" action="browse.enterPin" />
  }

  function renderItem({ item }: { item: TermEntry }) {
    const open = openId === item.id
    const copied = copiedId === item.id
    const sourceName = !active && sources.length > 1 ? sources.find(x => x.id === item.sourceId)?.name : null
    return (
      <Pressable style={s.item} onPress={() => { void press(item) }} accessibilityRole="button">
        <Text style={s.term}>{item.term}</Text>
        {item.fullForm && <Text style={s.fullForm}>{item.fullForm}</Text>}
        {item.domain && <Text style={s.tag}>{item.domain}</Text>}
        <Text style={[s.definition, copied && s.highlight]} numberOfLines={open ? undefined : 2}>{item.definition}</Text>
        {copied && <Text style={s.copied}>{t('browse.copied')}</Text>}
        {open && item.aliases.length > 0 &&
          <Text style={s.detail}>{t('browse.alsoKnownAs', { aliases: item.aliases.join(', ') })}</Text>}
        {open && item.sourceReference &&
          <Text style={s.detail}>{t('browse.sourceRef', { ref: item.sourceReference })}</Text>}
        {sourceName && <Text style={s.detail}>{sourceName}</Text>}
        {open && <TermActions term={item} />}
      </Pressable>
    )
  }

  return (
    <SafeAreaView edges={['left', 'right']} style={s.screen}>
      <Column>
      <View style={s.summary}>
        <Pressable onPress={() => router.push('/sources')} accessibilityRole="button" style={s.chip}>
          <Icon name="book" size={14} color={theme.secondary} />
          <Text style={s.summaryText} numberOfLines={1}>{active ? active.name : t('browse.allSources')}</Text>
          <Icon name="chevronDown" size={14} color={theme.secondary} />
        </Pressable>
        <Text style={s.detail}>{t('browse.termCount', { count: glossary.length })}</Text>
      </View>
      {sections.length > 1 &&
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.strip} contentContainerStyle={s.stripContent}
          accessibilityLabel={t('browse.letters')}>
          {sections.map((sec, i) => (
            <Pressable key={sec.title} onPress={() => jumpTo(i)} accessibilityRole="button"
              accessibilityState={{ selected: current === sec.title }} style={[s.stripBtn, current === sec.title && s.stripOn]}>
              <Text style={[s.stripText, current === sec.title && s.stripTextOn]}>{sec.title}</Text>
            </Pressable>
          ))}
        </ScrollView>}
      <SectionList key={from} onViewableItemsChanged={viewable.current} sections={shown}
        ListHeaderComponent={from > 0 ? (
          <Pressable onPress={() => jumpTo(0)} accessibilityRole="button" accessibilityLabel={t('browse.letters')} style={s.earlier}>
            <Text style={s.earlierText}>{`‹ ${sections[0]?.title}–${sections[from - 1]?.title}`}</Text>
          </Pressable>
        ) : undefined} keyExtractor={item => item.id} renderItem={renderItem}
        extraData={`${openId} ${copiedId}`} stickySectionHeadersEnabled
        renderSectionHeader={({ section }) => <Text style={s.letter} accessibilityRole="header">{section.title}</Text>}
        contentContainerStyle={s.list}
        ListEmptyComponent={<Text style={s.empty}>{t('browse.noTerms')}</Text>} />
      </Column>
    </SafeAreaView>
  )
}

const makeStyles = (c: Theme) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  summary: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 8 },
  chip: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  summaryText: { flexShrink: 1, color: c.text, fontSize: 14, fontWeight: '600' },
  strip: { flexGrow: 0, borderBottomWidth: 1, borderBottomColor: c.border },
  stripContent: { paddingHorizontal: 8, paddingVertical: 4, gap: 2 },
  stripBtn: { minWidth: 32, minHeight: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 6, paddingHorizontal: 6 },
  stripOn: { backgroundColor: c.primary },
  stripText: { color: c.secondary, fontSize: 14, fontWeight: '700' },
  stripTextOn: { color: '#fff' },
  earlier: { alignSelf: 'flex-start', margin: 10, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
  earlierText: { color: c.primary, fontSize: 14, fontWeight: '700' },
  list: { paddingBottom: 40 },
  letter: { backgroundColor: c.border, color: c.secondary, fontSize: 13, fontWeight: '700', paddingHorizontal: 14, paddingVertical: 4 },
  item: { paddingHorizontal: 14, paddingVertical: 10, gap: 4, backgroundColor: c.surface, borderBottomWidth: 1, borderBottomColor: c.border },
  term: { color: c.text, fontSize: 16, fontWeight: '700' },
  fullForm: { color: c.secondary, fontSize: 14 },
  tag: { alignSelf: 'flex-start', color: c.tagText, backgroundColor: c.tag, fontSize: 11, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, overflow: 'hidden' },
  definition: { color: c.secondary, fontSize: 14, lineHeight: 20 },
  highlight: { backgroundColor: '#fef9c3', color: '#111827' },
  copied: { color: c.primary, fontSize: 12, textAlign: 'right' },
  detail: { color: c.muted, fontSize: 12 },
  empty: { color: c.muted, textAlign: 'center', padding: 24 },
})
