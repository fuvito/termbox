import { plainLabel } from '@termbox/core/labels'
import type { TermEntry } from '@termbox/core/types'
import * as Clipboard from 'expo-clipboard'
import { router } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native'
import { Icon } from './Icon'
import { useLibrary } from './LibraryContext'
import { useSettings } from './settings'
import { useStyles, useTheme } from './theme'

// Copy, edit and delete controls shown under an expanded term.
export function TermActions({ term }: { term: TermEntry }) {
  const { t } = useSettings()
  const theme = useTheme()
  const s = useStyles(makeStyles)
  const { deleteTerm } = useLibrary()
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  async function copy() {
    await Clipboard.setStringAsync(term.definition)
    setCopied(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(false), 1500)
  }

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

  const action = (icon: 'copy' | 'pencil' | 'trash', label: string, color: string, onPress: () => void) => (
    <Pressable style={s.action} hitSlop={6} accessibilityRole="button" onPress={onPress}>
      <Icon name={icon} size={16} color={color} />
      <Text style={[s.actionText, { color }]}>{label}</Text>
    </Pressable>
  )

  return (
    <View style={s.row}>
      {action('copy', copied ? plainLabel(t('search.copied')) : t('search.context.copy'), theme.secondary, () => { void copy() })}
      {action('pencil', plainLabel(t('search.context.edit')), theme.primary,
        () => router.push({ pathname: '/term', params: { sourceId: term.sourceId, termId: term.id } }))}
      {action('trash', plainLabel(t('search.context.delete')), theme.error, confirmDelete)}
    </View>
  )
}

const makeStyles = () => StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'flex-end', gap: 20, paddingTop: 10 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4 },
  actionText: { fontSize: 14, fontWeight: '600' },
})
