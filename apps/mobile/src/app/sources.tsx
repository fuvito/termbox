import { timeAgo } from '@termbox/core/time'
import { Column } from '../Column'
import * as DocumentPicker from 'expo-document-picker'
import { File } from 'expo-file-system'
import { router } from 'expo-router'
import { useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Icon } from '../Icon'
import { useSettings } from '../settings'
import { useLibrary } from '../LibraryContext'
import { BRAND, type Theme, useStyles, useTheme } from '../theme'

export default function SourcesScreen() {
  const { t } = useSettings()
  const s = useStyles(makeStyles)
  const theme = useTheme()
  const { library, loadError, select, add, isLocked } = useLibrary()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const sources = library?.sources ?? []
  const total = sources.reduce((sum, x) => sum + x.termCount, 0)
  const allSelected = !sources.some(x => x.id === library?.activeId)
  const fail = (e: Error) => setError(e.message || t('sources.error.failedToLoad'))

  function choose(id: string) {
    if (isLocked(id)) return router.push({ pathname: '/pin', params: { sourceId: id, mode: 'unlock' } })
    select(id).then(() => router.back()).catch(fail)
  }

  async function addFromFile() {
    setError(null)
    try {
      // CSV and JSON MIME types vary between file providers, so accept any file
      const picked = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true })
      if (picked.canceled) return
      setBusy(true)
      const asset = picked.assets[0]
      const copy = new File(asset.uri)
      try {
        await add(await copy.text(), asset.name)
      } finally {
        copy.delete()    // the picker's temporary copy
      }
      router.back()
    } catch (e) {
      fail(e as Error)
    } finally {
      setBusy(false)
    }
  }

  function row(id: string, name: string, detail: string, selected: boolean, onMore?: () => void, lock?: 'locked' | 'unlocked') {
    return (
      <View style={[s.card, selected && s.cardOn]}>
        <Pressable style={s.main} onPress={() => choose(id)} accessibilityRole="button"
          accessibilityState={{ selected }}>
          <View style={s.nameRow}>
            {selected && <Icon name="check" size={16} color={theme.primary} width={2.6} />}
            {lock && <Icon name={lock === 'locked' ? 'lock' : 'unlock'} size={16} color={lock === 'locked' ? '#f97316' : '#16a34a'} />}
            <Text style={s.name} numberOfLines={1}>{name}</Text>
          </View>
          <Text style={s.detail}>{detail}</Text>
        </Pressable>
        {onMore && (
          <Pressable onPress={onMore} hitSlop={8} style={s.more} accessibilityRole="button"
            accessibilityLabel={name}>
            <Icon name="more" size={22} color={theme.primary} width={2.8} />
          </Pressable>
        )}
      </View>
    )
  }

  const count = (n: number) => t('sources.termCount', { count: n })

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={s.screen}>
      <Column>
      <FlatList data={sources} keyExtractor={x => x.id} contentContainerStyle={s.list}
        extraData={library?.activeId}
        ListHeaderComponent={sources.length > 1 ? row('all', t('sources.allSources'), count(total), allSelected) : undefined}
        renderItem={({ item }) => row(
          item.id, item.name,
          `${count(item.termCount)} · ${t('sources.loadedAgo', { ago: timeAgo(t, item.lastLoaded) })}`,
          item.id === library?.activeId,
          () => router.push({ pathname: '/source/[id]', params: { id: item.id } }),
          item.secured ? (isLocked(item.id) ? 'locked' : 'unlocked') : undefined,
        )}
        ListEmptyComponent={library ? <Text style={s.empty}>{t('sources.noSources')}</Text> : undefined} />
      {(error ?? loadError) && <Text style={s.error}>{error ?? loadError}</Text>}
      <Pressable style={s.button} onPress={addFromFile} disabled={!library || busy} accessibilityRole="button">
        {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.buttonText}>{t('sources.btn.addFromFile')}</Text>}
      </Pressable>
      <Pressable style={s.secondary} onPress={() => router.push('/import')} disabled={!library}
        accessibilityRole="button">
        <Text style={s.secondaryText}>{t('import.addFromUrl')}</Text>
      </Pressable>
      <Pressable style={s.secondary} onPress={() => router.push('/new-glossary')} disabled={!library}
        accessibilityRole="button">
        <Text style={s.secondaryText}>{t('sources.btn.newGlossary')}</Text>
      </Pressable>
      </Column>
    </SafeAreaView>
  )
}

const makeStyles = (c: Theme) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  list: { padding: 12, gap: 10 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  card: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
  cardOn: { borderColor: c.primary, borderWidth: 2 },
  main: { flex: 1, padding: 14, gap: 4 },
  name: { color: c.text, fontSize: 16, fontWeight: '600' },
  detail: { color: c.muted, fontSize: 12 },
  more: { padding: 14 },
  empty: { color: c.muted, textAlign: 'center', padding: 24 },
  error: { color: c.error, paddingHorizontal: 12 },
  secondary: { marginHorizontal: 12, marginBottom: 12, alignItems: 'center', borderRadius: 14, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, padding: 14 },
  secondaryText: { color: c.primary, fontSize: 16, fontWeight: '600' },
  button: { margin: 12, alignItems: 'center', backgroundColor: BRAND, borderRadius: 14, padding: 15 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
})
