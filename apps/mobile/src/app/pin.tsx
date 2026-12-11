import { newPinProblem, PIN_MIN_LENGTH } from '@termbox/core/secure'
import { Column } from '../Column'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { ActivityIndicator, Platform, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLibrary } from '../LibraryContext'
import { KeyboardAvoid } from '../KeyboardAvoid'
import { useSettings } from '../settings'
import { useFormStyles } from '../ui'

type Step = 'enter' | 'setup' | 'show-recovery' | 'forgot' | 'new-pin'

export default function PinScreen() {
  const { t } = useSettings()
  const { s, theme } = useFormStyles()
  const { sourceId, mode } = useLocalSearchParams<{ sourceId: string; mode: 'setup' | 'unlock' }>()
  const { library, select, protect, unlock, recover, resetPin } = useLibrary()
  const [step, setStep] = useState<Step>(mode === 'setup' ? 'setup' : 'enter')
  const [pin, setPin] = useState('')
  const [confirm, setConfirm] = useState('')
  const [recoveryInput, setRecoveryInput] = useState('')
  const [recoveryKey, setRecoveryKey] = useState('')
  const [saved, setSaved] = useState(false)
  const [dekHex, setDekHex] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const source = library?.sources.find(x => x.id === sourceId)

  function go(next: Step) {
    setStep(next)
    setPin('')
    setConfirm('')
    setError(null)
  }

  // Key derivation takes a while, so the screen stays put until it finishes.
  async function work(task: () => Promise<void>, failure: string) {
    setBusy(true)
    setError(null)
    try {
      await task()
    } catch {
      setError(t(failure))
    } finally {
      setBusy(false)
    }
  }

  async function done() {
    if (mode === 'unlock') await select(sourceId)
    router.back()
  }

  function submitUnlock() {
    if (pin.length < PIN_MIN_LENGTH) return setError(t('pin.error.tooShort'))
    void work(async () => {
      if (await unlock(sourceId, pin)) await done()
      else setError(t('pin.error.incorrect'))
    }, 'pin.error.unlockFailed')
  }

  async function submitSetup() {
    const problem = newPinProblem(pin, confirm)
    if (problem) return setError(t(problem))
    try {
      setRecoveryKey((await import('../crypto')).generateRecoveryKey())
    } catch {
      return setError(t('pin.error.unlockFailed'))
    }
    setError(null)
    setStep('show-recovery')    // keeps the chosen PIN
  }

  function finishSetup() {
    void work(async () => {
      await protect(sourceId, pin, recoveryKey)
      router.back()
    }, 'pin.error.unlockFailed')
  }

  function submitRecovery() {
    if (!recoveryInput.trim()) return setError(t('pin.error.enterRecovery'))
    void work(async () => {
      const key = await recover(sourceId, recoveryInput.trim().toLowerCase())
      if (!key) return setError(t('pin.error.invalidRecovery'))
      setDekHex(key)
      go('new-pin')
    }, 'pin.error.invalidRecovery')
  }

  function submitNewPin() {
    const problem = newPinProblem(pin, confirm)
    if (problem) return setError(t(problem))
    void work(async () => {
      await resetPin(sourceId, dekHex, pin)
      await done()
    }, 'pin.error.failedSetNewPin')
  }

  const pinInput = (value: string, onChange: (v: string) => void, placeholder: string, onSubmit: () => void, focus = false) => (
    <TextInput style={s.input} value={value} onChangeText={onChange} placeholder={t(placeholder)} accessibilityLabel={t(placeholder)}
      placeholderTextColor={theme.muted} secureTextEntry autoFocus={focus} editable={!busy}
      autoCapitalize="none" autoCorrect={false} onSubmitEditing={onSubmit} />
  )

  const button = (label: string, busyLabel: string, onPress: () => void, disabled = false) => (
    <Pressable style={[s.button, (busy || disabled) && s.disabled]} onPress={onPress} disabled={busy || disabled}
      accessibilityRole="button">
      {busy
        ? <View style={{ flexDirection: 'row', gap: 10 }}><ActivityIndicator color="#fff" /><Text style={s.buttonText}>{t(busyLabel)}</Text></View>
        : <Text style={s.buttonText}>{t(label)}</Text>}
    </Pressable>
  )

  const title = {
    enter: 'pin.unlock.title', setup: 'pin.setup.title', 'show-recovery': 'pin.setup.showRecovery.title',
    forgot: 'pin.forgot.title', 'new-pin': 'pin.newPin.title',
  }[step]

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={s.screen}>
      <Column>
      <Stack.Screen options={{ title: '', gestureEnabled: !busy, headerBackVisible: !busy }} />
      <KeyboardAvoid><ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <Text style={s.title} accessibilityRole="header">{t(title)}</Text>
        <Text style={s.note}>{source?.name ?? t('pin.thisSource')}</Text>

        {step === 'enter' && (
          <>
            {pinInput(pin, setPin, 'pin.unlock.pinPlaceholder', submitUnlock, true)}
            {button('pin.unlock.submit', 'pin.unlock.submitting', submitUnlock)}
            <Pressable style={s.secondary} onPress={() => go('forgot')} disabled={busy} accessibilityRole="button">
              <Text style={s.secondaryText}>{t('pin.unlock.forgotPin')}</Text>
            </Pressable>
          </>
        )}

        {step === 'setup' && (
          <>
            {pinInput(pin, setPin, 'pin.setup.pinPlaceholder', submitSetup, true)}
            {pinInput(confirm, setConfirm, 'pin.setup.confirmPlaceholder', () => { void submitSetup() })}
            {button('pin.setup.next', 'pin.setup.next', () => { void submitSetup() })}
          </>
        )}

        {step === 'show-recovery' && (
          <>
            <Text style={s.note}>{t('pin.setup.showRecovery.body')}</Text>
            <Text style={[s.input, { fontFamily: Platform.select({ ios: 'Courier', default: 'monospace' }) }]} selectable>{recoveryKey}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Switch value={saved} onValueChange={setSaved} disabled={busy} />
              <Text style={[s.note, { flex: 1 }]}>{t('pin.setup.showRecovery.confirm')}</Text>
            </View>
            {button('pin.setup.finish', 'pin.setup.finishing', finishSetup, !saved)}
          </>
        )}

        {step === 'forgot' && (
          <>
            <TextInput style={s.input} value={recoveryInput} onChangeText={setRecoveryInput}
              placeholder={t('pin.forgot.placeholder')} accessibilityLabel={t('pin.forgot.placeholder')} placeholderTextColor={theme.muted} autoFocus
              autoCapitalize="none" autoCorrect={false} editable={!busy} onSubmitEditing={submitRecovery} />
            {button('pin.forgot.submit', 'pin.forgot.submitting', submitRecovery)}
          </>
        )}

        {step === 'new-pin' && (
          <>
            {pinInput(pin, setPin, 'pin.newPin.pinPlaceholder', submitNewPin, true)}
            {pinInput(confirm, setConfirm, 'pin.newPin.confirmPlaceholder', submitNewPin)}
            {button('pin.newPin.submit', 'pin.newPin.submitting', submitNewPin)}
          </>
        )}

        {error && <Text style={s.error}>{error}</Text>}
      </ScrollView></KeyboardAvoid>
      </Column>
    </SafeAreaView>
  )
}
