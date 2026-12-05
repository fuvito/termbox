import type { TermEntry } from '@termbox/core/types'
import { router } from 'expo-router'
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native'
import { useSettings } from './settings'
import { useLibrary } from './LibraryContext'
import { useStyles, useTheme } from './theme'

// Edit and delete controls shown under an expanded term.
export function TermActions({ term }: { term: TermEntry }) {
  const { t } = useSettings()
  const theme = useTheme()
  const s = useStyles(makeStyles)
  const { deleteTerm } = useLibrary()

  function confirmDelete() {
    Alert.alert(t('search.context.deleteThisTerm'), term.term, [
      { text: t('search.context.confirm.cancel'), style: 'cancel' },
      {
        text: t('search.context.confirm.delete'),
        style: 'destructive',
        onPress: () => { deleteTerm(term.sourceId, term.id).catch((e: Error) => Alert.alert(e.message)) },
      },
    ])
  }

  return (
    <View style={s.row}>
      <Pressable hitSlop={8} accessibilityRole="button"
        onPress={() => router.push({ pathname: '/term', params: { sourceId: term.sourceId, termId: term.id } })}>
        <Text style={[s.action, { color: theme.primary }]}>{t('search.context.edit')}</Text>
      </Pressable>
      <Pressable hitSlop={8} accessibilityRole="button" onPress={confirmDelete}>
        <Text style={[s.action, { color: theme.error }]}>{t('search.context.delete')}</Text>
      </Pressable>
    </View>
  )
}

const makeStyles = () => StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'flex-end', gap: 24, paddingTop: 8 },
  action: { fontSize: 14, fontWeight: '600' },
})
