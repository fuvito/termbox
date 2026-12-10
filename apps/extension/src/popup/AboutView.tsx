import { BRAND } from '@termbox/core/tokens'
import type { GlossarySource } from '@termbox/core/types'
import { getCustomLangCodes, getCustomStrings, useLocale } from '../locale'
import { useEffect, useState } from 'react'
import { BackButton, type Prefs, type Theme } from './shared'

declare const __APP_VERSION__: string

export function AboutView({ onBack, theme, prefs, sources }: {
  onBack: () => void
  theme: Theme
  prefs: Prefs
  sources: GlossarySource[]
}) {
  const fs = prefs.fontSize
  const { t } = useLocale()

  // The key that opens the popup (set in the manifest, changeable at chrome://extensions/shortcuts).
  const [shortcut, setShortcut] = useState<string | null>(null)
  useEffect(() => {
    try {
      chrome.commands?.getAll(all => setShortcut(all.find(c => c.name === '_execute_action')?.shortcut || null))
    } catch { /* not available (Safari without commands, or the test page) */ }
  }, [])

  function openUrl(url: string) {
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const infoRow = (label: string, value: string, url?: string) => (
    <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: `1px solid ${theme.border}` }}>
      <span style={{ fontSize: fs - 1, color: theme.muted }}>{label}</span>
      {url ? (
        <button type="button" onClick={() => openUrl(url)}
          style={{ background: 'none', border: 'none', color: theme.primary, fontSize: fs - 1, cursor: 'pointer', padding: 0, fontFamily: 'inherit' }}>
          {value}
        </button>
      ) : (
        <span style={{ fontSize: fs - 1, color: theme.text, fontWeight: 500 }}>{value}</span>
      )}
    </div>
  )

  const sourcesWithAuthor = sources.filter(s => s.author)
  const customLangCodes = getCustomLangCodes()
  const langPacksWithAuthor = customLangCodes
    .map(code => ({ code, strings: getCustomStrings(code) }))
    .filter(({ strings }) => strings?._author)

  const hasCredits = sourcesWithAuthor.length > 0 || langPacksWithAuthor.length > 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: theme.bg }}>

      <header style={{ background: BRAND, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
        <BackButton onBack={onBack} label={t('pin.back')} />
        <h1 data-screen-title tabIndex={-1} style={{ fontWeight: 700, color: '#fff', fontSize: 18, margin: 0 }}>{t('about.title')}</h1>
      </header>

      <div style={{ flex: 1, overflowY: 'auto', minHeight: 0, padding: '32px 20px 24px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>

        {/* Logo */}
        <div style={{
          width: 64, height: 64, borderRadius: 16, background: BRAND,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          marginBottom: 14, boxShadow: '0 4px 20px rgba(59,75,200,0.28)',
        }}>
          <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
            <rect x="7.5" y="7.5" width="49" height="49" fill="none" stroke="white" strokeWidth="3" />
            <rect x="14" y="18" width="34" height="8" fill="white" />
            <rect x="27" y="26" width="10" height="21" fill="white" />
          </svg>
        </div>

        <h1 style={{ fontSize: fs + 7, fontWeight: 700, color: theme.text, margin: '0 0 4px', letterSpacing: '-0.3px' }}>
          TermBox
        </h1>
        <p style={{ fontSize: fs - 1, color: theme.muted, margin: '0 0 10px' }}>
          {t('about.version', { v: __APP_VERSION__ })}
        </p>
        <p style={{ fontSize: fs - 1, color: theme.secondary, textAlign: 'center', lineHeight: 1.65, maxWidth: 240, margin: '0 0 28px' }}>
          {t('about.tagline')}
        </p>

        {/* Info rows */}
        <div style={{ width: '100%', borderTop: `1px solid ${theme.border}` }}>
          {infoRow(t('about.author'), 'Fuat Yazar')}
          {shortcut && infoRow(t('about.shortcut'), shortcut)}
          {infoRow(t('about.license'), 'MIT')}
          {infoRow(t('about.website'), 'fuatyazar.com/termbox', 'https://fuatyazar.com/termbox')}
          {infoRow(t('about.source'), 'github.com/fuvito/termbox', 'https://github.com/fuvito/termbox')}
        </div>

        {/* Credits */}
        {hasCredits && (
          <div style={{ width: '100%', marginTop: 24 }}>
            <p style={{ fontSize: fs - 2, fontWeight: 700, color: theme.muted, textTransform: 'uppercase', letterSpacing: '0.8px', margin: '0 0 4px' }}>
              {t('about.credits')}
            </p>
            <div style={{ borderTop: `1px solid ${theme.border}` }}>
              {sourcesWithAuthor.map(s => (
                <div key={s.id} style={{ padding: '8px 0', borderBottom: `1px solid ${theme.border}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                    <span style={{ fontSize: fs - 2, color: theme.muted, flexShrink: 0 }}>{t('about.glossaryCredits')}</span>
                    <span style={{ fontSize: fs - 1, color: theme.secondary, fontWeight: 500, textAlign: 'right' }}>{s.name}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: fs - 1, color: theme.muted }}>{s.author}</span>
                    {s.authorUrl && (
                      <button type="button" onClick={() => openUrl(s.authorUrl as string)}
                        style={{ background: 'none', border: 'none', color: theme.primary, fontSize: fs - 2, cursor: 'pointer', padding: 0, fontFamily: 'inherit', flexShrink: 0 }}>
                        {t('about.visitSource')}
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {langPacksWithAuthor.map(({ code, strings }) => (
                <div key={code} style={{ padding: '8px 0', borderBottom: `1px solid ${theme.border}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                    <span style={{ fontSize: fs - 2, color: theme.muted, flexShrink: 0 }}>{t('about.langPackCredits')}</span>
                    <span style={{ fontSize: fs - 1, color: theme.secondary, fontWeight: 500, textAlign: 'right', fontFamily: 'monospace', letterSpacing: '0.5px' }}>{code}</span>
                  </div>
                  <span style={{ fontSize: fs - 1, color: theme.muted }}>{strings?._author}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Links */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 16, marginTop: 24 }}>
          {[
            { label: t('about.userGuide'),       url: 'https://github.com/fuvito/termbox/blob/main/USER-GUIDE.md' },
            { label: t('about.whatsNew'),         url: 'https://github.com/fuvito/termbox/blob/main/CHANGELOG.md' },
            { label: t('about.privacyPolicy'),    url: 'https://github.com/fuvito/termbox/blob/main/PRIVACY.md' },
            { label: t('about.termsConditions'),  url: 'https://github.com/fuvito/termbox/blob/main/TERMS.md' },
          ].map(({ label, url }) => (
            <button key={label} type="button" onClick={() => openUrl(url)}
              style={{ background: 'none', border: 'none', color: theme.primary, fontSize: fs - 1, cursor: 'pointer', padding: 0, fontFamily: 'inherit', textDecoration: 'underline' }}>
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── LanguageModal ────────────────────────────────────────────────────────────

