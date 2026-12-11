import { groupByLetter } from '@termbox/core/browse'
import { BRAND } from '@termbox/core/tokens'
import type { GlossarySource, TermEntry } from '@termbox/core/types'
import { useRef, useState } from 'react'
import { useLocale } from '../locale'
import { BackButton, type Prefs, type Theme } from './shared'
import { WINDOW_FROM, useWindowedBlocks } from './useWindowedBlocks'

export function BrowseView({
  glossary, sources, activeSourceId, unlockedSources, onBack, onRequestUnlock, theme, prefs,
}: {
  glossary: TermEntry[]
  sources: GlossarySource[]
  activeSourceId: string | 'all' | null
  unlockedSources: Set<string>
  onBack: () => void
  onRequestUnlock: (sourceId: string) => void
  theme: Theme
  prefs: Prefs
}) {
  const fs = prefs.fontSize
  const { t } = useLocale()
  const [expanded, setExpanded] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  const activeSrc = sources.find(s => s.id === activeSourceId)
  const isLocked = activeSrc?.secured && !unlockedSources.has(activeSrc.id)
  const showSourceBadge = activeSourceId === 'all'
  const sourceMap = Object.fromEntries(sources.map(s => [s.id, s.name]))
  const subtitle = activeSourceId === 'all' ? t('browse.allSources') : (activeSrc?.name ?? '')

  const groups = groupByLetter(glossary)
  const scroller = useRef<HTMLDivElement>(null)
  const [current, setCurrent] = useState<string | null>(null)
  const win = useWindowedBlocks(scroller, glossary.length, expanded, groups)

  function jumpTo(letter: string) {
    const box = scroller.current
    const head = box?.querySelector<HTMLElement>(`[data-letter-head="${CSS.escape(letter)}"]`)
    if (!box || !head) return
    const go = () => { box.scrollTop = head.offsetTop }
    go()
    // in a big glossary the blocks above are drawn only now, with their real height: line up again
    if (glossary.length >= WINDOW_FROM) for (const ms of [80, 300]) setTimeout(go, ms)
    setCurrent(letter)
  }

  function trackLetter() {
    const box = scroller.current
    if (!box) return
    let found: string | null = null
    for (const head of box.querySelectorAll<HTMLElement>('[data-letter-head]')) {
      if (head.offsetTop > box.scrollTop + 4) break
      found = head.dataset.letterHead ?? null
    }
    setCurrent(found)
  }

  function copyDef(id: string, definition: string) {
    void navigator.clipboard.writeText(definition).then(() => {
      setCopiedId(id)
      setTimeout(() => setCopiedId(prev => prev === id ? null : prev), 1500)
    })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: theme.bg }}>
      <header style={{ background: BRAND, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
        <BackButton onBack={onBack} label={t('pin.back')} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 data-screen-title tabIndex={-1} style={{ fontWeight: 700, color: '#fff', fontSize: 18, margin: 0 }}>{t('browse.title')}</h1>
          {subtitle && (
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.85)', marginTop: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {subtitle}
            </div>
          )}
        </div>
        {!isLocked && glossary.length > 0 && (
          <span style={{ fontSize: fs - 2, color: 'rgba(255,255,255,0.85)', whiteSpace: 'nowrap' }}>
            {t('browse.termCount', { count: glossary.length })}
          </span>
        )}
      </header>

      {isLocked ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px 20px' }}>
          <span style={{ fontSize: 40, marginBottom: 14 }}>🔒</span>
          <p style={{ fontSize: fs, color: theme.text, fontWeight: 600, margin: '0 0 6px', textAlign: 'center' }}>
            {t('browse.lockedTitle', { name: activeSrc?.name ?? '' })}
          </p>
          <p style={{ fontSize: fs - 1, color: theme.muted, margin: '0 0 20px', textAlign: 'center', lineHeight: 1.5 }}>
            {t('browse.lockedBody')}
          </p>
          <button type="button"
            onClick={() => { if (activeSrc) onRequestUnlock(activeSrc.id) }}
            style={{ background: BRAND, color: '#fff', border: 'none', borderRadius: 6, padding: '9px 24px', fontSize: fs, cursor: 'pointer' }}>
            {t('browse.enterPin')}
          </button>
        </div>
      ) : glossary.length === 0 ? (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 20px' }}>
          <p style={{ fontSize: fs, color: theme.muted, textAlign: 'center' }}>{t('browse.noTerms')}</p>
        </div>
      ) : (
        <>
        <nav aria-label={t('browse.letters')} style={{
          display: 'flex', gap: 2, overflowX: 'auto', flexShrink: 0, padding: '4px 8px',
          background: theme.surface, borderBottom: `1px solid ${theme.border}`,
        }}>
          {groups.map(({ letter }) => (
            <button key={letter} type="button" data-letter={letter}
              aria-current={current === letter ? 'true' : undefined}
              onClick={() => jumpTo(letter)}
              style={{
                flexShrink: 0, minWidth: 24, border: 'none', borderRadius: 4, padding: '3px 5px', cursor: 'pointer',
                fontFamily: 'inherit', fontSize: fs - 1, fontWeight: 700,
                background: current === letter ? BRAND : 'transparent',
                color: current === letter ? '#fff' : theme.secondary,
              }}>
              {letter}
            </button>
          ))}
        </nav>
        <div ref={scroller} onScroll={trackLetter} style={{ flex: 1, overflowY: 'auto', position: 'relative' }}>
          {groups.map(({ letter, terms }) => (
            <div key={letter} data-letter-head={letter}>
              <div style={{
                position: 'sticky', top: 0, zIndex: 1,
                background: theme.border, color: theme.secondary,
                fontSize: fs - 2, fontWeight: 700, letterSpacing: '0.5px',
                padding: '3px 14px',
              }}>
                {letter}
              </div>
              {win.blocks(letter, terms, term => {
                const isExpanded = expanded === term.id
                const isCopied = copiedId === term.id
                return (
                  <button key={term.id} type="button"
                    onMouseEnter={() => setHoveredId(term.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onClick={() => { copyDef(term.id, term.definition); setExpanded(isExpanded ? null : term.id) }}
                    style={{
                      display: 'block', width: '100%', textAlign: 'left',
                      padding: '9px 14px',
                      border: 'none', borderBottom: `1px solid ${theme.border}`,
                      cursor: 'pointer',
                      background: isExpanded || hoveredId === term.id ? theme.bg : theme.surface,
                      transition: 'background-color 0.1s',
                      fontFamily: 'inherit',
                    }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: fs, color: theme.text }}>{term.term}</strong>
                      {term.fullForm && (
                        <span style={{ fontSize: fs - 1, color: theme.secondary }}>{term.fullForm}</span>
                      )}
                      {term.domain && (
                        <span style={{ fontSize: fs - 2, color: theme.tagText, background: theme.tag, borderRadius: 4, padding: '1px 6px' }}>
                          {term.domain}
                        </span>
                      )}
                      {showSourceBadge && sourceMap[term.sourceId] && (
                        <span style={{ fontSize: fs - 2, color: theme.secondary, background: theme.border, borderRadius: 4, padding: '1px 6px', marginLeft: 'auto' }}>
                          {sourceMap[term.sourceId]}
                        </span>
                      )}
                    </div>
                    <p style={{
                      fontSize: fs - 1, color: isCopied ? '#111827' : theme.secondary, lineHeight: 1.5, margin: 0,
                      background: isCopied ? '#fef9c3' : 'transparent',
                      borderRadius: isCopied ? 4 : 0,
                      padding: isCopied ? '3px 5px' : '0',
                    }}>
                      {term.definition}
                    </p>
                    {isCopied && (
                      <p style={{ fontSize: fs - 2, color: theme.warn, margin: '4px 0 0', textAlign: 'right' }}>
                        {t('browse.copied')}
                      </p>
                    )}
                    {isExpanded && term.aliases.length > 0 && (
                      <p style={{ fontSize: fs - 2, color: theme.muted, margin: '5px 0 0' }}>
                        {t('browse.alsoKnownAs', { aliases: term.aliases.join(', ') })}
                      </p>
                    )}
                    {isExpanded && term.sourceReference && (
                      <p style={{ fontSize: fs - 2, color: theme.muted, margin: '4px 0 0' }}>
                        {t('browse.sourceRef', { ref: term.sourceReference })}
                      </p>
                    )}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
        </>
      )}
    </div>
  )
}

// ─── SearchView ───────────────────────────────────────────────────────────────

