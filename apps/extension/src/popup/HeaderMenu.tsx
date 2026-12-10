import { useEffect, useRef, useState } from 'react'
import { AUTO_LOCK_CHOICES, Icon, type Prefs, type Theme } from './shared'

// The header's "more" menu: text size, theme, language and About.
export function HeaderMenu({ prefs, onOpenAbout, onOpenLanguage, language, t, theme, button }: {
  prefs: Prefs; onOpenAbout: () => void; onOpenLanguage: () => void; language: string
  t: (key: string, params?: Record<string, string | number>) => string; theme: Theme; button: React.CSSProperties
}) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onAway = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onAway)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onAway); document.removeEventListener('keydown', onKey) }
  }, [open])

  const row: React.CSSProperties = {
    display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '9px 12px', border: 'none',
    background: 'none', color: theme.text, fontSize: 13, fontFamily: 'inherit', cursor: 'pointer', textAlign: 'left',
  }
  const step: React.CSSProperties = {
    border: `1px solid ${theme.border}`, background: theme.bg, color: theme.text, borderRadius: 8,
    padding: '3px 10px', fontSize: 13, cursor: 'pointer', fontFamily: 'inherit',
  }
  const choose = (action: () => void) => () => { setOpen(false); action() }

  return (
    <div ref={box} style={{ position: 'relative' }}>
      <button type="button" data-modal-return style={button} title={t('header.more')} aria-label={t('header.more')}
        aria-haspopup="true" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <Icon name="more" size={20} width={2.6} />
      </button>
      {open && (
        <div style={{
          position: 'absolute', right: 0, top: 40, zIndex: 30, minWidth: 210, padding: '4px 0', background: theme.surface,
          border: `1px solid ${theme.border}`, borderRadius: 12, boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
        }}>
          <div style={{ ...row, cursor: 'default', justifyContent: 'space-between' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Icon name="type" size={16} />{t('settings.textSize')}</span>
            <span style={{ display: 'flex', gap: 4 }}>
              <button type="button" style={step} title={t('header.decreaseFontSize')} aria-label={`A− ${t('header.decreaseFontSize')}`}
                onClick={() => prefs.setFontSize(Math.max(11, prefs.fontSize - 1))}>A−</button>
              <button type="button" style={step} title={t('header.increaseFontSize')} aria-label={`A+ ${t('header.increaseFontSize')}`}
                onClick={() => prefs.setFontSize(Math.min(17, prefs.fontSize + 1))}>A+</button>
            </span>
          </div>
          <button type="button" style={row} role="switch" aria-checked={prefs.copyOnOpen}
            onClick={() => prefs.setCopyOnOpen(!prefs.copyOnOpen)}>
            <Icon name="copy" size={16} />{t('settings.copyOnOpen')}
            <span style={{ marginLeft: 'auto', color: prefs.copyOnOpen ? theme.primary : theme.muted, fontSize: 12, fontWeight: 600 }}>{prefs.copyOnOpen ? t('settings.on') : t('settings.off')}</span>
          </button>
          <label style={{ ...row, cursor: 'default' }}>
            <Icon name="lock" size={16} />{t('settings.autoLockIdle')}
            <select value={prefs.autoLock} onChange={e => prefs.setAutoLock(Number(e.target.value))}
              style={{ marginLeft: 'auto', fontSize: 12, fontFamily: 'inherit', background: theme.bg, color: theme.text, border: `1px solid ${theme.fieldBorder}`, borderRadius: 6, padding: '2px 4px' }}>
              {AUTO_LOCK_CHOICES.map(m => (
                <option key={m} value={m}>{m < 0 ? t('settings.autoLockIdle.never') : t('settings.autoLock.minutes', { count: m })}</option>
              ))}
            </select>
          </label>
          <button type="button" style={row} title={prefs.dark ? t('header.lightMode') : t('header.darkMode')}
            onClick={choose(() => prefs.setDark(!prefs.dark))}>
            <Icon name={prefs.dark ? 'sun' : 'moon'} size={16} />{prefs.dark ? t('header.lightMode') : t('header.darkMode')}
          </button>
          <button type="button" style={row} title={t('header.language')} onClick={choose(onOpenLanguage)}>
            <Icon name="globe" size={16} />{t('header.language')}<span style={{ marginLeft: 'auto', color: theme.muted, fontSize: 12 }}>{language.toUpperCase()}</span>
          </button>
          <button type="button" style={row} title={t('header.about')} onClick={choose(onOpenAbout)}>
            <Icon name="info" size={16} />{t('header.about')}
          </button>
        </div>
      )}
    </div>
  )
}

