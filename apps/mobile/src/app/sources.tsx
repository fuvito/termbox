import { timeAgo } from '@termbox/core/time'
import type { GlossarySource } from '@termbox/core/types'
import * as DocumentPicker from 'expo-document-picker'
import { File } from 'expo-file-system'
import { router } from 'expo-router'
import { useMemo, useState } from 'react'
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { t } from '../i18n'
import { useLibrary } from '../LibraryContext'
import { BRAND, type Theme, useTheme } from '../theme'

export default function SourcesScreen() {
  const theme = useTheme()
  const s = useMemo(() => makeStyles(theme), [theme])
  const { library, loadError, select, remove, add } = useLibrary()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const sources = library?.sources ?? []
  const total = sources.reduce((sum, x) => sum + x.termCount, 0)
  const allSelected = !sources.some(x => x.id === library?.activeId)
  const fail = (e: Error) => setError(e.message || t('sources.error.failedToLoad'))

  function choose(id: string) {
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
      await add(await new File(asset.uri).text(), asset.name)
      router.back()
    } catch (e) {
      fail(e as Error)
    } finally {
      setBusy(false)
    }
  }

  function confirmDelete(source: GlossarySource) {
    Alert.alert(t('sources.delete.confirm', { name: source.name }), undefined, [
      { text: t('sources.delete.cancel'), style: 'cancel' },
      { text: t('sources.delete.delete'), style: 'destructive', onPress: () => { remove(source.id).catch(fail) } },
    ])
  }

  function row(id: string, name: string, detail: string, selected: boolean, onDelete?: () => void) {
    return (
      <View style={[s.card, selected && s.cardOn]}>
        <Pressable style={s.main} onPress={() => choose(id)} accessibilityRole="button"
          accessibilityState={{ selected }}>
          <Text style={s.name}>{selected ? '✓ ' : ''}{name}</Text>
          <Text style={s.detail}>{detail}</Text>
        </Pressable>
        {onDelete && (
          <Pressable onPress={onDelete} hitSlop={8} style={s.delete} accessibilityRole="button"
            accessibilityLabel={t('sources.delete.title')}>
            <Text style={s.deleteText}>✕</Text>
          </Pressable>
        )}
      </View>
    )
  }

  const count = (n: number) => t(n === 1 ? 'sources.termCount' : 'sources.termCountPlural', { count: n })

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={s.screen}>
      <FlatList data={sources} keyExtractor={x => x.id} contentContainerStyle={s.list}
        extraData={library?.activeId}
        ListHeaderComponent={sources.length > 1 ? row('all', t('sources.allSources'), count(total), allSelected) : undefined}
        renderItem={({ item }) => row(
          item.id, item.name,
          `${count(item.termCount)} · ${t('sources.loadedAgo', { ago: timeAgo(t, item.lastLoaded) })}`,
          item.id === library?.activeId, () => confirmDelete(item),
        )}
        ListEmptyComponent={library ? <Text style={s.empty}>{t('sources.noSources')}</Text> : undefined} />
      {(error ?? loadError) && <Text style={s.error}>{error ?? loadError}</Text>}
      <Pressable style={s.button} onPress={addFromFile} disabled={!library || busy} accessibilityRole="button">
        {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.buttonText}>{t('sources.btn.addFromFile')}</Text>}
      </Pressable>
    </SafeAreaView>
  )
}

const makeStyles = (c: Theme) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  list: { padding: 12, gap: 8 },
  card: { flexDirection: 'row', alignItems: 'center', borderRadius: 10, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
  cardOn: { borderColor: c.primary, borderWidth: 2 },
  main: { flex: 1, padding: 12, gap: 4 },
  name: { color: c.text, fontSize: 16, fontWeight: '600' },
  detail: { color: c.muted, fontSize: 12 },
  delete: { padding: 14 },
  deleteText: { color: c.error, fontSize: 18 },
  empty: { color: c.muted, textAlign: 'center', padding: 24 },
  error: { color: c.error, paddingHorizontal: 12 },
  button: { margin: 12, alignItems: 'center', backgroundColor: BRAND, borderRadius: 10, padding: 14 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
})
