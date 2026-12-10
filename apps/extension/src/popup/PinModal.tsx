import { decryptStr, deriveKeyFromPin, deriveKeyFromRecoveryKey, encryptStr, generateDekHex, generateRecoveryKey, generateSaltHex, hashStr } from '@termbox/core/crypto'
import { BRAND } from '@termbox/core/tokens'
import type { GlossarySource, SecureSourceMeta } from '@termbox/core/types'
import { useState } from 'react'
import { useModal } from './useModal'
import { useLocale } from '../locale'
import { deleteTerms, getSecureMeta, getSources, getTerms, setSecureMeta, setSecureTerms, setSources } from '../storage'
import type { Prefs, Theme } from './shared'

export type PinModalMode = 'setup' | 'unlock'

export function PinModal({
  mode, sourceId, sources, theme, prefs, onSuccess, onClose,
}: {
  mode: PinModalMode
  sourceId: string
  sources: GlossarySource[]
  theme: Theme
  prefs: Prefs
  onSuccess: (sourceId: string, dekHex: string) => Promise<void>
  onClose: () => void
}) {
  type Step = 'enter' | 'setup' | 'show-recovery' | 'forgot' | 'new-pin'
  const [step, setStep] = useState<Step>(mode === 'setup' ? 'setup' : 'enter')
  const [pin, setPin] = useState('')
  const [pinConfirm, setPinConfirm] = useState('')
  const [recoveryInput, setRecoveryInput] = useState('')
  const [recoveryAck, setRecoveryAck] = useState(false)
  const [generatedRecovery, setGeneratedRecovery] = useState('')
  const [recoveryDekHex, setRecoveryDekHex] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const fs = prefs.fontSize
  const { t } = useLocale()
  const dialogRef = useModal<HTMLDivElement>(onClose)
  const sourceName = sources.find(s => s.id === sourceId)?.name ?? t('pin.thisSource')

  async function handleUnlock() {
    if (pin.length < 4) { setError(t('pin.error.tooShort')); return }
    setBusy(true); setError('')
    try {
      const meta = await getSecureMeta(sourceId)
      if (!meta) { setError(t('pin.error.noSecurityData')); setBusy(false); return }
      const kek = await deriveKeyFromPin(pin, meta.pinSalt)
      let dekHex: string
      try { dekHex = await decryptStr(kek, meta.pinEncDek.iv, meta.pinEncDek.ct) }
      catch { setError(t('pin.error.incorrect')); setBusy(false); return }
      await onSuccess(sourceId, dekHex)
    } catch { setError(t('pin.error.unlockFailed')) }
    setBusy(false)
  }

  function handleSetupNext() {
    if (pin.length < 4) { setError(t('pin.error.tooShort')); return }
    if (pin !== pinConfirm) { setError(t('pin.error.noMatch')); return }
    setError('')
    setGeneratedRecovery(generateRecoveryKey())
    setStep('show-recovery')
  }

  async function handleSetupFinalize() {
    setBusy(true); setError('')
    try {
      const dekHex = generateDekHex()
      const pinSalt = generateSaltHex()
      const kek = await deriveKeyFromPin(pin, pinSalt)
      const pinEncDek = await encryptStr(kek, dekHex)
      const recoverySalt = generateSaltHex()
      const rkek = await deriveKeyFromRecoveryKey(generatedRecovery, recoverySalt)
      const recoveryEncDek = await encryptStr(rkek, dekHex)
      const recoveryKeyHash = await hashStr(generatedRecovery)
      const meta: SecureSourceMeta = { sourceId, pinSalt, pinEncDek, recoverySalt, recoveryEncDek, recoveryKeyHash }
      await setSecureMeta(meta)
      // Encrypt existing plain terms
      const plain = await getTerms(sourceId)
      await setSecureTerms(sourceId, plain, dekHex)
      await deleteTerms(sourceId)
      // Mark source secured
      const srcs = await getSources()
      await setSources(srcs.map(s => s.id === sourceId ? { ...s, secured: true } : s))
      await onSuccess(sourceId, dekHex)
    } catch (e) { setError((e as Error).message || t('pin.error.unlockFailed')) }
    setBusy(false)
  }

  async function handleForgotVerify() {
    if (!recoveryInput.trim()) { setError(t('pin.error.enterRecovery')); return }
    setBusy(true); setError('')
    try {
      const meta = await getSecureMeta(sourceId)
      if (!meta) { setError(t('pin.error.noSecurityData')); setBusy(false); return }
      const hash = await hashStr(recoveryInput.trim())
      if (hash !== meta.recoveryKeyHash) { setError(t('pin.error.invalidRecovery')); setBusy(false); return }
      const rkek = await deriveKeyFromRecoveryKey(recoveryInput.trim(), meta.recoverySalt)
      const dekHex = await decryptStr(rkek, meta.recoveryEncDek.iv, meta.recoveryEncDek.ct)
      setRecoveryDekHex(dekHex)
      setPin(''); setPinConfirm(''); setStep('new-pin')
    } catch { setError(t('pin.error.invalidRecovery')) }
    setBusy(false)
  }

  async function handleNewPin() {
    if (pin.length < 4) { setError(t('pin.error.tooShort')); return }
    if (pin !== pinConfirm) { setError(t('pin.error.noMatch')); return }
    setBusy(true); setError('')
    try {
      const meta = await getSecureMeta(sourceId)
      if (!meta) { setError(t('pin.error.noSecurityData')); setBusy(false); return }
      const newSalt = generateSaltHex()
      const kek = await deriveKeyFromPin(pin, newSalt)
      const newPinEncDek = await encryptStr(kek, recoveryDekHex)
      await setSecureMeta({ ...meta, pinSalt: newSalt, pinEncDek: newPinEncDek })
      await onSuccess(sourceId, recoveryDekHex)
    } catch { setError(t('pin.error.failedSetNewPin')) }
    setBusy(false)
  }

  const inp: React.CSSProperties = {
    border: `1px solid ${theme.fieldBorder}`, borderRadius: 6, padding: '8px 10px',
    fontSize: fs, outline: 'none', background: theme.bg, color: theme.text, width: '100%', boxSizing: 'border-box',
  }
  const btnPrimary: React.CSSProperties = {
    background: BRAND, color: '#fff', border: 'none', borderRadius: 6,
    padding: '9px 0', fontSize: fs, cursor: 'pointer', width: '100%',
  }
  const btnGhost: React.CSSProperties = {
    background: 'none', border: `1px solid ${theme.border}`, borderRadius: 6,
    padding: '9px 0', fontSize: fs, cursor: 'pointer', color: theme.secondary, width: '100%',
  }

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: modal backdrop closes on outside click
    <div role="presentation" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.48)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 500 }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={sourceName} style={{ background: theme.surface, borderRadius: 10, padding: 22, width: 272, boxShadow: '0 8px 32px rgba(0,0,0,0.28)', border: `1px solid ${theme.border}` }}>

        {step === 'enter' && (
          <>
            <p style={{ fontWeight: 700, fontSize: fs + 1, color: theme.text, margin: '0 0 4px' }}>{t('pin.unlock.title')}</p>
            <p style={{ fontSize: fs - 1, color: theme.muted, margin: '0 0 16px' }}>{sourceName}</p>
            {/* biome-ignore lint/a11y/noAutofocus: modal dialog should receive focus immediately */}
            <input type="password" placeholder={t('pin.unlock.pinPlaceholder')} autoFocus value={pin}
              onChange={e => setPin(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') void handleUnlock() }}
              style={{ ...inp, marginBottom: 12 }} />
            {error && <p style={{ fontSize: fs - 2, color: theme.error, margin: '0 0 10px' }}>{error}</p>}
            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <button type="button" style={{ ...btnPrimary, opacity: busy ? 0.6 : 1 }} onClick={() => void handleUnlock()} disabled={busy}>
                {busy ? t('pin.unlock.submitting') : t('pin.unlock.submit')}
              </button>
              <button type="button" style={btnGhost} onClick={onClose}>{t('pin.cancel')}</button>
            </div>
            <button type="button"
              onClick={() => { setStep('forgot'); setError(''); setPin('') }}
              style={{ background: 'none', border: 'none', color: theme.primary, fontSize: fs - 2, cursor: 'pointer', padding: 0, fontFamily: 'inherit' }}>
              {t('pin.unlock.forgotPin')}
            </button>
          </>
        )}

        {step === 'setup' && (
          <>
            <p style={{ fontWeight: 700, fontSize: fs + 1, color: theme.text, margin: '0 0 4px' }}>{t('pin.setup.title')}</p>
            <p style={{ fontSize: fs - 1, color: theme.muted, margin: '0 0 16px' }}>{sourceName}</p>
            {/* biome-ignore lint/a11y/noAutofocus: modal dialog should receive focus immediately */}
            <input type="password" placeholder={t('pin.setup.pinPlaceholder')} autoFocus value={pin}
              onChange={e => setPin(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleSetupNext() }}
              style={{ ...inp, marginBottom: 8 }} />
            <input type="password" placeholder={t('pin.setup.confirmPlaceholder')} value={pinConfirm}
              onChange={e => setPinConfirm(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleSetupNext() }}
              style={{ ...inp, marginBottom: 12 }} />
            {error && <p style={{ fontSize: fs - 2, color: theme.error, margin: '0 0 10px' }}>{error}</p>}
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" style={btnPrimary} onClick={handleSetupNext}>{t('pin.setup.next')}</button>
              <button type="button" style={btnGhost} onClick={onClose}>{t('pin.cancel')}</button>
            </div>
          </>
        )}

        {step === 'show-recovery' && (
          <>
            <p style={{ fontWeight: 700, fontSize: fs + 1, color: theme.text, margin: '0 0 8px' }}>{t('pin.setup.showRecovery.title')}</p>
            <p style={{ fontSize: fs - 1, color: theme.secondary, margin: '0 0 12px', lineHeight: 1.55 }}>
              {t('pin.setup.showRecovery.body')}
            </p>
            <div style={{ background: theme.bg, border: `1px solid ${theme.border}`, borderRadius: 6, padding: '10px 12px', marginBottom: 12, fontFamily: 'monospace', fontSize: fs - 1, color: theme.text, wordBreak: 'break-all', letterSpacing: '0.5px' }}>
              {generatedRecovery}
            </div>
            <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: fs - 1, color: theme.secondary, marginBottom: 14, cursor: 'pointer' }}>
              <input type="checkbox" checked={recoveryAck} onChange={e => setRecoveryAck(e.target.checked)}
                style={{ marginTop: 2, accentColor: BRAND, cursor: 'pointer', flexShrink: 0 }} />
              {t('pin.setup.showRecovery.confirm')}
            </label>
            {error && <p style={{ fontSize: fs - 2, color: theme.error, margin: '0 0 10px' }}>{error}</p>}
            <button type="button"
              style={{ ...btnPrimary, opacity: recoveryAck && !busy ? 1 : 0.5, cursor: recoveryAck && !busy ? 'pointer' : 'not-allowed' }}
              disabled={!recoveryAck || busy}
              onClick={() => void handleSetupFinalize()}>
              {busy ? t('pin.setup.finishing') : t('pin.setup.finish')}
            </button>
          </>
        )}

        {step === 'forgot' && (
          <>
            <p style={{ fontWeight: 700, fontSize: fs + 1, color: theme.text, margin: '0 0 8px' }}>{t('pin.forgot.title')}</p>
            <p style={{ fontSize: fs - 1, color: theme.muted, margin: '0 0 12px' }}>{sourceName}</p>
            {/* biome-ignore lint/a11y/noAutofocus: modal dialog should receive focus immediately */}
            <input type="text" placeholder={t('pin.forgot.placeholder')} autoFocus value={recoveryInput}
              onChange={e => setRecoveryInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') void handleForgotVerify() }}
              style={{ ...inp, fontFamily: 'monospace', marginBottom: 12 }} />
            {error && <p style={{ fontSize: fs - 2, color: theme.error, margin: '0 0 10px' }}>{error}</p>}
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" style={{ ...btnPrimary, opacity: busy ? 0.6 : 1 }} onClick={() => void handleForgotVerify()} disabled={busy}>
                {busy ? t('pin.forgot.submitting') : t('pin.forgot.submit')}
              </button>
              <button type="button" style={btnGhost} onClick={() => { setStep('enter'); setError('') }}>{t('pin.back')}</button>
            </div>
          </>
        )}

        {step === 'new-pin' && (
          <>
            <p style={{ fontWeight: 700, fontSize: fs + 1, color: theme.text, margin: '0 0 8px' }}>{t('pin.newPin.title')}</p>
            {/* biome-ignore lint/a11y/noAutofocus: modal dialog should receive focus immediately */}
            <input type="password" placeholder={t('pin.newPin.pinPlaceholder')} autoFocus value={pin}
              onChange={e => setPin(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') void handleNewPin() }}
              style={{ ...inp, marginBottom: 8 }} />
            <input type="password" placeholder={t('pin.newPin.confirmPlaceholder')} value={pinConfirm}
              onChange={e => setPinConfirm(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') void handleNewPin() }}
              style={{ ...inp, marginBottom: 12 }} />
            {error && <p style={{ fontSize: fs - 2, color: theme.error, margin: '0 0 10px' }}>{error}</p>}
            <button type="button" style={{ ...btnPrimary, opacity: busy ? 0.6 : 1 }} onClick={() => void handleNewPin()} disabled={busy}>
              {busy ? t('pin.newPin.submitting') : t('pin.newPin.submit')}
            </button>
          </>
        )}

      </div>
    </div>
  )
}

// ─── SourcesView ──────────────────────────────────────────────────────────────

