import { BRAND } from '@termbox/core/tokens'
import { useRef, useState } from 'react'
import { useModal } from './useModal'
import { BUILTIN_LOCALES, BUILTIN_NAMES, getCustomLangCodes, getCustomStrings, normalizeLangCode, removeCustomPack, saveCustomPack, useLocale } from '../locale'
import { loadFromFile, type Prefs, type Theme } from './shared'

export function LanguageModal({ theme, prefs, onClose }: {
  theme: Theme
  prefs: Prefs
  onClose: () => void
}) {
  const { locale, setLocale, t } = useLocale()
  const dialogRef = useModal<HTMLDivElement>(onClose)
  const fs = prefs.fontSize
  const [customCodes, setCustomCodes] = useState(() => getCustomLangCodes())
  const [step, setStep] = useState<'list' | 'naming' | 'overwrite'>('list')
  const [pendingStrings, setPendingStrings] = useState<Record<string, string> | null>(null)
  const [nameInput, setNameInput] = useState('')
  const [error, setError] = useState('')
  const [confirmRemoveCode, setConfirmRemoveCode] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const allLocales = [...BUILTIN_LOCALES, ...customCodes].sort((a, b) =>
    a.toUpperCase().localeCompare(b.toUpperCase())
  )
  const derivedCode = nameInput.trim() ? normalizeLangCode(nameInput) : ''

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    setError('')
    try {
      const text = await loadFromFile(file)
      const parsed = JSON.parse(text) as unknown
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error()
      const strings = parsed as Record<string, string>
      setPendingStrings(strings)
      setNameInput(strings._name ? normalizeLangCode(strings._name) : '')
      setStep('naming')
    } catch {
      setError(t('lang.error.invalidJson'))
    }
  }

  function tryInstall() {
    if (!pendingStrings || !derivedCode || derivedCode === '???') return
    if (customCodes.includes(derivedCode)) {
      setStep('overwrite')
    } else {
      doInstall()
    }
  }

  function doInstall() {
    if (!pendingStrings || !derivedCode) return
    saveCustomPack(derivedCode, pendingStrings)
    setCustomCodes(getCustomLangCodes())
    setLocale(derivedCode)
    onClose()
  }

  function handleRemove(code: string) {
    if (locale === code) setLocale('en')
    removeCustomPack(code)
    setCustomCodes(getCustomLangCodes())
    setConfirmRemoveCode(null)
  }

  function localeDisplayName(l: string) {
    if (BUILTIN_NAMES[l]) return BUILTIN_NAMES[l]
    const raw = getCustomStrings(l)?._name
    return raw ? normalizeLangCode(raw) : ''
  }

  const chip = (_label: string, active: boolean): React.CSSProperties => ({
    fontSize: 10, fontWeight: 700, letterSpacing: '0.5px', fontFamily: 'monospace',
    color: active ? '#fff' : theme.text,
    background: active ? BRAND : theme.border,
    borderRadius: 4, padding: '2px 6px', minWidth: 34, textAlign: 'center',
  })

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: modal backdrop closes on outside click
    <div role="presentation"
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.48)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 500 }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t('lang.title')} style={{ background: theme.surface, borderRadius: 10, width: 272, maxHeight: 400, display: 'flex', flexDirection: 'column', boxShadow: '0 8px 32px rgba(0,0,0,0.28)', border: `1px solid ${theme.border}`, overflow: 'hidden' }}>

        {/* Header */}
        <div style={{ background: BRAND, padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <span style={{ fontWeight: 700, color: '#fff', fontSize: fs + 1 }}>{t('lang.title')}</span>
          <button type="button" onClick={onClose} aria-label={t('pin.cancel')} title={t('pin.cancel')}
            style={{ background: 'none', border: 'none', color: '#fff', fontSize: 16, cursor: 'pointer', lineHeight: 1, padding: '0 2px', opacity: 0.8 }}>
            ✕
          </button>
        </div>

        {step === 'list' && (<>
          {/* Locale list */}
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {allLocales.map(l => {
              const isActive = l === locale
              const isCustom = !BUILTIN_LOCALES.includes(l)
              const name = localeDisplayName(l)
              return (
                <div key={l} style={{ display: 'flex', alignItems: 'center', padding: '8px 14px', borderBottom: `1px solid ${theme.border}`, background: isActive ? `${BRAND}12` : 'transparent' }}>
                  <button type="button"
                    onClick={() => { setLocale(l); onClose() }}
                    style={{ flex: 1, background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', padding: 0, fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={chip(l.toUpperCase(), isActive)}>{l.toUpperCase()}</span>
                    {name && <span style={{ fontSize: fs - 1, color: isActive ? theme.text : theme.secondary }}>{name}</span>}
                    {isActive && <span style={{ fontSize: fs - 2, color: BRAND, marginLeft: 'auto', fontWeight: 700 }}>✓</span>}
                  </button>
                  {isCustom && confirmRemoveCode !== l && (
                    <button type="button" onClick={() => setConfirmRemoveCode(l)} title={t('lang.remove.title')}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: theme.muted, fontSize: 13, padding: '2px 4px', lineHeight: 1, flexShrink: 0 }}>
                      ✕
                    </button>
                  )}
                  {confirmRemoveCode === l && (
                    <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                      <button type="button" onClick={() => handleRemove(l)}
                        style={{ background: theme.error, color: '#fff', border: 'none', borderRadius: 4, padding: '2px 8px', fontSize: fs - 2, cursor: 'pointer', fontFamily: 'inherit' }}>
                        {t('lang.remove.confirm')}
                      </button>
                      <button type="button" onClick={() => setConfirmRemoveCode(null)}
                        style={{ background: 'none', border: `1px solid ${theme.border}`, borderRadius: 4, padding: '2px 6px', fontSize: fs - 2, cursor: 'pointer', color: theme.secondary, fontFamily: 'inherit' }}>
                        {t('lang.remove.cancel')}
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Footer */}
          <div style={{ padding: '10px 14px', borderTop: `1px solid ${theme.border}`, display: 'flex', flexDirection: 'column', gap: 8, flexShrink: 0 }}>
            {error && <p style={{ fontSize: fs - 2, color: theme.error, margin: 0 }}>{error}</p>}
            <button type="button" onClick={() => fileRef.current?.click()}
              style={{ background: 'none', border: `1px solid ${theme.border}`, borderRadius: 6, padding: '8px 0', fontSize: fs - 1, cursor: 'pointer', color: theme.text, fontFamily: 'inherit', width: '100%' }}>
              {t('lang.installFromFile')}
            </button>
          </div>
        </>)}

        {step === 'naming' && (
          <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p style={{ fontSize: fs - 1, color: theme.secondary, margin: 0, lineHeight: 1.5 }}>
              {t('lang.naming.hint')}
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {/* biome-ignore lint/a11y/noAutofocus: focus moves to code input when naming step opens */}
              <input autoFocus type="text" placeholder={t('lang.naming.placeholder')} value={nameInput}
                onChange={e => setNameInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && derivedCode && derivedCode !== '???') tryInstall(); if (e.key === 'Escape') { e.preventDefault(); setStep('list') } }}
                style={{ flex: 1, border: `1px solid ${theme.fieldBorder}`, borderRadius: 6, padding: '7px 10px', fontSize: fs, outline: 'none', background: theme.bg, color: theme.text }} />
              {derivedCode && derivedCode !== '???' && (
                <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.5px', color: '#fff', background: BRAND, borderRadius: 4, padding: '3px 7px', fontFamily: 'monospace', flexShrink: 0 }}>
                  {derivedCode}
                </span>
              )}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" onClick={tryInstall} disabled={!derivedCode || derivedCode === '???'}
                style={{ flex: 1, background: BRAND, color: '#fff', border: 'none', borderRadius: 6, padding: '8px 0', fontSize: fs, cursor: derivedCode && derivedCode !== '???' ? 'pointer' : 'not-allowed', opacity: derivedCode && derivedCode !== '???' ? 1 : 0.4, fontFamily: 'inherit' }}>
                {t('lang.naming.install')}
              </button>
              <button type="button" onClick={() => { setStep('list'); setError('') }}
                style={{ background: 'none', border: `1px solid ${theme.border}`, borderRadius: 6, padding: '8px 12px', fontSize: fs, cursor: 'pointer', color: theme.secondary, fontFamily: 'inherit' }}>
                {t('lang.naming.cancel')}
              </button>
            </div>
          </div>
        )}

        {step === 'overwrite' && (
          <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p style={{ fontSize: fs, color: theme.text, fontWeight: 600, margin: 0 }}>
              {t('lang.overwrite.title', { code: derivedCode })}
            </p>
            <p style={{ fontSize: fs - 1, color: theme.secondary, margin: 0, lineHeight: 1.5 }}>
              {t('lang.overwrite.body')}
            </p>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" onClick={doInstall}
                style={{ flex: 1, background: BRAND, color: '#fff', border: 'none', borderRadius: 6, padding: '8px 0', fontSize: fs, cursor: 'pointer', fontFamily: 'inherit' }}>
                {t('lang.overwrite.confirm')}
              </button>
              <button type="button" onClick={() => setStep('naming')}
                style={{ background: 'none', border: `1px solid ${theme.border}`, borderRadius: 6, padding: '8px 12px', fontSize: fs, cursor: 'pointer', color: theme.secondary, fontFamily: 'inherit' }}>
                {t('lang.overwrite.back')}
              </button>
            </div>
          </div>
        )}

        <input ref={fileRef} type="file" accept=".json" style={{ display: 'none' }} onChange={e => { void handleFile(e) }} />
      </div>
    </div>
  )
}

// ─── PinModal ─────────────────────────────────────────────────────────────────

