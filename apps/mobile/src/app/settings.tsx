import { BackupError, createBackup } from '@termbox/core/backup'
import { Column } from '../Column'
import { IDLE_LOCK_CHOICES } from '@termbox/core/idle'
import { BUILTIN_LOCALES, BUILTIN_NAMES, normalizeLangCode, parseLanguagePack, type Strings } from '@termbox/core/i18n'
import * as DocumentPicker from 'expo-document-picker'
import { File } from 'expo-file-system'
import { useState } from 'react'
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { exportBackup } from '../exportGlossary'
import { KeyboardAvoid } from '../KeyboardAvoid'
import { useLibrary } from '../LibraryContext'
import { TEXT_SIZE_MAX, TEXT_SIZE_MIN, type ThemeChoice, useSettings } from '../settings'
import { Icon } from '../Icon'
import { BRAND, type Theme, useStyles, useTheme } from '../theme'

export default function SettingsScreen() {
  const { t, theme: themeChoice, textSize, locale, packs, autoLock, idleLock, copyOnOpen, update } = useSettings()
  const { library, restore } = useLibrary()
  const theme = useTheme()
  const s = useStyles(makeStyles)
  const [pending, setPending] = useState<Strings | null>(null)    // pack waiting for a code
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const fail = (e: Error) => setError(e.message)
  const save: typeof update = fn => update(fn).catch(fail)

  const themes: [ThemeChoice, string][] = [
    ['system', t('settings.system')], ['light', t('header.lightMode')], ['dark', t('header.darkMode')],
  ]

  async function pickPack() {
    setError(null)
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true })
      if (picked.canceled) return
      const copy = new File(picked.assets[0].uri)
      const text = await copy.text()
      copy.delete()    // the picker's temporary copy
      const pack = parseLanguagePack(text)
      setPending(pack.strings)
      setCode(pack.suggestedCode)
    } catch {
      setError(t('lang.error.invalidJson'))
    }
  }

  async function backUp() {
    if (!library || busy) return
    setError(null)
    setBusy(true)
    try {
      await exportBackup(createBackup(library))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function restoreBackup() {
    if (busy) return
    setError(null)
    setBusy(true)
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true })
      if (picked.canceled) return
      const copy = new File(picked.assets[0].uri)
      const content = await copy.text()
      copy.delete()    // the picker's temporary copy
      const { added, skipped } = await restore(content)
      Alert.alert(t('backup.done', { added, skipped }))
    } catch (e) {
      setError(e instanceof BackupError ? t('backup.error') : (e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function install() {
    if (!pending || !code.trim()) return
    const name = normalizeLangCode(code)
    if (name === '???') return
    const apply = () => {
      save(current => ({ packs: { ...current.packs, [name]: pending }, locale: name }))
      setPending(null)
    }
    if (!packs[name]) return apply()
    Alert.alert(t('lang.overwrite.title', { code: name }), t('lang.overwrite.body'), [
      { text: t('lang.overwrite.back'), style: 'cancel' },
      { text: t('lang.overwrite.confirm'), onPress: apply },
    ])
  }

  function confirmRemove(name: string) {
    Alert.alert(t('lang.remove.title'), name, [
      { text: t('lang.remove.cancel'), style: 'cancel' },
      {
        text: t('lang.remove.confirm'),
        style: 'destructive',
        onPress: () => {
          save(current => {
            const { [name]: _removed, ...rest } = current.packs
            return { packs: rest, locale: current.locale === name ? null : current.locale }
          })
        },
      },
    ])
  }

  const button = (label: string, onPress: () => void, selected = false, description?: string) => (
    <Pressable key={description ?? label} onPress={onPress} accessibilityRole="button"
      accessibilityLabel={description} accessibilityState={{ selected }} style={[s.chip, selected && s.chipOn]}>
      <Text style={[s.chipText, selected && s.chipTextOn]}>{label}</Text>
    </Pressable>
  )

  const language = (value: string | null, label: string) => (
    <View key={value ?? 'device'} style={s.language}>
      <Pressable style={s.languageName} onPress={() => { save(() => ({ locale: value })) }}
        accessibilityRole="button" accessibilityState={{ selected: locale === value }}>
        <View style={s.languageLabel}>
          {locale === value && <Icon name="check" size={16} color={theme.primary} width={2.6} />}
          <Text style={[s.languageText, locale === value && s.selected]}>{label}</Text>
        </View>
      </Pressable>
      {value && packs[value] && (
        <Pressable onPress={() => confirmRemove(value)} hitSlop={8} style={s.remove}
          accessibilityRole="button" accessibilityLabel={t('lang.remove.title')}>
          <Text style={s.removeText}>✕</Text>
        </Pressable>
      )}
    </View>
  )

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={s.screen}>
      <Column>
      <KeyboardAvoid><ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <View style={s.row}>
          {themes.map(([value, label]) => button(label, () => { save(() => ({ theme: value })) }, themeChoice === value))}
        </View>

        <Text style={s.section} accessibilityRole="header">{t('settings.textSize')}</Text>
        <View style={s.row}>
          {button('A−', () => { save(c => ({ textSize: Math.max(TEXT_SIZE_MIN, c.textSize - 1) })) }, false, t('header.decreaseFontSize'))}
          {button('A+', () => { save(c => ({ textSize: Math.min(TEXT_SIZE_MAX, c.textSize + 1) })) }, false, t('header.increaseFontSize'))}
          <Text style={s.size}>{textSize > 0 ? `+${textSize}` : textSize}</Text>
        </View>

        <Text style={s.section} accessibilityRole="header">{t('settings.copyOnOpen')}</Text>
        <View style={s.row}>
          {button(t('settings.on'), () => { save(() => ({ copyOnOpen: true })) }, copyOnOpen, 'copy-on')}
          {button(t('settings.off'), () => { save(() => ({ copyOnOpen: false })) }, !copyOnOpen, 'copy-off')}
        </View>

        <Text style={s.section} accessibilityRole="header">{t('settings.autoLock')}</Text>
        <View style={s.row}>
          {([0, 1, 5, 15, -1] as const).map(minutes => button(
            minutes === 0 ? t('settings.autoLock.now') : minutes < 0 ? t('settings.autoLock.never') : t('settings.autoLock.minutes', { count: minutes }),
            () => { save(() => ({ autoLock: minutes })) }, autoLock === minutes, `lock-${minutes}`))}
        </View>

        <Text style={s.section} accessibilityRole="header">{t('settings.autoLockIdle')}</Text>
        <View style={s.row}>
          {IDLE_LOCK_CHOICES.map(minutes => button(
            minutes < 0 ? t('settings.autoLockIdle.never') : t('settings.autoLock.minutes', { count: minutes }),
            () => { save(() => ({ idleLock: minutes })) }, idleLock === minutes, `idle-${minutes}`))}
        </View>

        <Text style={s.section} accessibilityRole="header">{t('backup.title')}</Text>
        <Text style={s.hint}>{t('backup.warning')}</Text>
        <View style={s.row}>
          {button(t('backup.create'), () => { void backUp() })}
          {button(t('backup.restore'), () => { void restoreBackup() })}
        </View>

        <Text style={s.section} accessibilityRole="header">{t('lang.title')}</Text>
        <View>
          {language(null, t('settings.system'))}
          {BUILTIN_LOCALES.map(l => language(l, BUILTIN_NAMES[l]))}
          {Object.keys(packs).map(l => language(l, l))}
        </View>

        {pending ? (
          <View style={s.naming}>
            <Text style={s.hint}>{t('lang.naming.hint')}</Text>
            <TextInput style={s.input} value={code} onChangeText={setCode} maxLength={3} autoFocus accessibilityLabel={t('lang.naming.placeholder')}
              autoCapitalize="characters" autoCorrect={false}
              placeholder={t('lang.naming.placeholder')} placeholderTextColor={theme.muted} />
            <View style={s.row}>
              {button(t('lang.naming.install'), install, true)}
              {button(t('lang.naming.cancel'), () => setPending(null))}
            </View>
          </View>
        ) : button(t('lang.installFromFile'), () => { void pickPack() })}
        {error && <Text style={s.error}>{error}</Text>}
      </ScrollView></KeyboardAvoid>
      </Column>
    </SafeAreaView>
  )
}

const makeStyles = (c: Theme) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  content: { padding: 14, gap: 12 },
  section: { color: c.muted, fontSize: 12, fontWeight: '700', marginTop: 10 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  chip: { alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
  chipOn: { backgroundColor: BRAND, borderColor: BRAND },
  chipText: { color: c.text, fontSize: 14, fontWeight: '600' },
  chipTextOn: { color: '#fff' },
  size: { color: c.muted, fontSize: 14 },
  language: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: c.border },
  languageLabel: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  languageName: { flex: 1, paddingVertical: 12 },
  languageText: { color: c.text, fontSize: 16 },
  selected: { color: c.primary, fontWeight: '700' },
  remove: { paddingHorizontal: 10 },
  removeText: { color: c.error, fontSize: 18 },
  naming: { gap: 10 },
  hint: { color: c.secondary, fontSize: 13 },
  input: { padding: 14, fontSize: 16, borderWidth: 1, borderRadius: 12, borderColor: c.fieldBorder, backgroundColor: c.surface, color: c.text },
  error: { color: c.error, fontSize: 14 },
})
