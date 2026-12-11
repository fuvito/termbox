import { groupByLetter } from '@termbox/core/browse'
import type { TermDraft } from '@termbox/core/edit'
import type { GlossarySource, TermEntry } from '@termbox/core/types'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useT } from '../i18n'
import { Card, EmptyState, IconButton } from '../ui'
import type { PinActions } from '../useLibrary'
import { useWide } from '../useWide'
import { BrowseList, WINDOW_FROM } from './BrowseList'
import { GlossaryPicker } from './GlossaryPicker'
import { LockedNotice } from './LockedNotice'
import { ResultItem } from './ResultItem'
import { TermDetail } from './TermDetail'
import { useCopyDefinition } from './useCopyDefinition'
import { useTermEditing } from './useTermEditing'

interface BrowseProps {
  sources: GlossarySource[]
  activeId: string | 'all' | null
  terms: TermEntry[]
  loading: boolean
  unlocked: string[]
  pin: PinActions
  onSelectSource: (id: string | 'all') => void
  onSaveTerm: (sourceId: string, draft: TermDraft, termId: string | null) => Promise<void>
  onSaveTerms: (sourceId: string, drafts: TermDraft[]) => Promise<void>
  onDeleteTerm: (sourceId: string, termId: string) => Promise<void>
  copyOnOpen: boolean
}

// Keeps what the sticky bar needs: its height (headings stop below it when jumped to), the letter being
// read, and whether the person has scrolled far enough to want a way back to the top.
function useBrowseScroll(letters: string[], on: boolean) {
  const bar = useRef<HTMLDivElement>(null)
  const strip = useRef<HTMLElement>(null)
  const [current, setCurrent] = useState<string | null>(null)
  const [far, setFar] = useState(false)

  useEffect(() => {
    const el = bar.current
    if (!on || !el) return
    const setHeight = () => document.documentElement.style.setProperty('--tb-browsebar-h', `${el.offsetHeight}px`)
    setHeight()
    const ro = new ResizeObserver(setHeight)
    ro.observe(el)
    return () => {
      ro.disconnect()
      document.documentElement.style.removeProperty('--tb-browsebar-h')
    }
  }, [on])

  useEffect(() => {
    if (!on) return
    let frame = 0
    const update = () => {
      frame = 0
      const line = (bar.current?.getBoundingClientRect().bottom ?? 0) + 8
      let found: string | null = letters[0] ?? null
      for (const l of letters) {
        const h = document.getElementById(letterId(l))
        if (h && h.getBoundingClientRect().top <= line) found = l
        else if (h) break
      }
      setCurrent(found)
      setFar(window.scrollY > window.innerHeight * 1.5)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [letters, on])

  // the strip is one row that scrolls sideways: bring the current letter into it (without moving the page)
  useEffect(() => {
    const row = strip.current
    const btn = current ? row?.querySelector<HTMLElement>(`[data-letter="${CSS.escape(current)}"]`) : null
    if (row && btn) row.scrollTo({ left: btn.offsetLeft - row.clientWidth / 2 + btn.offsetWidth / 2 })
  }, [current])

  return { bar, strip, current, far }
}

const letterId = (letter: string) => `tb-letter-${letter === '#' ? 'other' : letter}`

// Every term of the chosen glossary, A to Z, grouped by first letter with a row of letters to jump to.
// Like the search screen it gets the library as input and never touches storage itself.
export function BrowseScreen({ sources, activeId, terms, loading, unlocked, pin, onSelectSource, onSaveTerm, onSaveTerms, onDeleteTerm, copyOnOpen }: BrowseProps) {
  const t = useT()
  const copy = useCopyDefinition()
  const wide = useWide()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [opened, setOpened] = useState(0) // goes up each time a term is opened, moves focus to it

  const active = activeId === 'all' ? undefined : (sources.find(s => s.id === activeId) ?? sources[0])
  const locked = !!active?.secured && activeId !== 'all' && !unlocked.includes(active.id)
  const target = activeId !== 'all' && active && !locked ? active : undefined
  const groups = useMemo(() => groupByLetter(terms), [terms])
  const letters = useMemo(() => groups.map(g => g.letter), [groups])
  const { sourceById, canEdit, add, addMany, edit, remove, dialogs } = useTermEditing({
    sources,
    unlocked,
    target,
    terms,
    onSaveTerm,
    onSaveTerms,
    onDeleteTerm,
    onDeleted: () => setSelectedId(null),
  })

  // A–Z jump. In a big glossary the boxes above the target are drawn and measured as it arrives, which can
  // move the heading a little, so it is put in place again once they have settled.
  const jumpTo = (letter: string) => {
    const go = () => document.getElementById(letterId(letter))?.scrollIntoView({ block: 'start' })
    go()
    if (terms.length >= WINDOW_FROM) for (const ms of [80, 300]) setTimeout(go, ms)
  }

  const selected = terms.find(x => x.id === selectedId) ?? (wide ? groups[0]?.terms[0] : undefined)
  const detailOnly = !wide && selectedId !== null && selected !== undefined
  const listShown = !loading && sources.length > 0 && !detailOnly && !locked && terms.length > 0
  const { bar, strip, current, far } = useBrowseScroll(letters, listShown)

  if (loading) {
    return (
      <p className="tb-muted" role="status">
        {t('search.loading')}
      </p>
    )
  }
  if (sources.length === 0) {
    return (
      <Card>
        <EmptyState
          icon="book"
          title={t('search.empty.body')}
          action={
            <a className="tb-btn tb-btn--primary" href="#/glossaries">
              {t('search.empty.addGlossary')}
            </a>
          }
        />
      </Card>
    )
  }

  const detail = selected && (
    <TermDetail
      term={selected}
      source={sourceById.get(selected.sourceId)}
      query=""
      mode="term"
      focusSignal={opened}
      onBack={
        detailOnly
          ? () => {
              setSelectedId(null)
              // back to the term in the list, so the keyboard user continues where they were
              const id = selected.id
              setTimeout(() => document.querySelector<HTMLElement>(`[data-term-id="${id}"]`)?.focus(), 0)
            }
          : undefined
      }
      onReturn={detailOnly ? undefined : () => document.querySelector<HTMLElement>(`[data-term-id="${selected.id}"]`)?.focus()}
      onEdit={canEdit(selected) ? () => edit(selected) : undefined}
      onDelete={canEdit(selected) ? () => remove(selected) : undefined}
    />
  )

  if (detailOnly) {
    return (
      <>
        {detail}
        {dialogs}
      </>
    )
  }

  return (
    <div className="tb-split">
      <div className="tb-stack tb-split__list">
        <h1 className="tb-h1">{t('browse.title')}</h1>
        {/* One bar that stays in view while the list scrolls: glossary, count, Add, and the letters. */}
        <div className="tb-browsebar" ref={bar}>
          <GlossaryPicker
            sources={sources}
            value={activeId === 'all' ? 'all' : (active?.id ?? '')}
            onChange={id => {
              onSelectSource(id)
              setSelectedId(null)
            }}
            onAddTerm={target ? () => add() : undefined}
            onAddMany={target ? addMany : undefined}
          />
          {!locked && terms.length > 0 && <p className="tb-small tb-muted">{t('browse.termCount', { count: terms.length.toLocaleString(), plural: terms.length })}</p>}
          {listShown && (
            <nav className="tb-letters" aria-label={t('browse.letters')} ref={strip}>
              {groups.map(g => (
                <button
                  key={g.letter}
                  type="button"
                  className="tb-letters__btn"
                  data-letter={g.letter}
                  aria-current={current === g.letter ? 'true' : undefined}
                  aria-label={t('browse.jump', { letter: g.letter === '#' ? '0–9 / #' : g.letter })}
                  onClick={() => jumpTo(g.letter)}
                >
                  {g.letter}
                </button>
              ))}
            </nav>
          )}
        </div>

        {locked && active ? (
          <LockedNotice
            source={active}
            title={t('browse.lockedTitle', { name: active.name })}
            body={t('browse.lockedBody')}
            buttonLabel={t('pin.unlockButton')}
            pin={pin}
          />
        ) : terms.length === 0 ? (
          <Card>
            <EmptyState icon="book" title={t('browse.noTerms')}>
              {target && <button type="button" className="tb-btn" onClick={() => add()}>{t('sources.addTerm.title')}</button>}
            </EmptyState>
          </Card>
        ) : (
          <BrowseList
            groups={groups}
            total={terms.length}
            keepId={selected?.id}
            heading={letter => (
              <h2 id={letterId(letter)} className="tb-letter">
                {letter}
              </h2>
            )}
            renderTerm={r => (
              <ResultItem
                r={r}
                selected={wide && selected?.id === r.id}
                sourceName={activeId === 'all' ? sourceById.get(r.sourceId)?.name : undefined}
                onOpen={() => {
                  if (copyOnOpen) copy(r.definition)
                  setSelectedId(r.id)
                  setOpened(n => n + 1)
                }}
              />
            )}
          />
        )}
      </div>
      {dialogs}
      {wide && <div className="tb-split__detail">{detail}</div>}
      {far && (
        <div className="tb-totop">
          <IconButton icon="chevronUp" label={t('browse.top')} text={t('browse.top')} onClick={() => window.scrollTo({ top: 0 })} />
        </div>
      )}
    </div>
  )
}
