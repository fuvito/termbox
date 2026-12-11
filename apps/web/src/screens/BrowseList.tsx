import type { TermEntry } from '@termbox/core/types'
import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

// A glossary of tens of thousands of terms must not become tens of thousands of buttons: the page froze for
// seconds on a slow machine (160,000 elements for 20,000 terms). Above this many terms only the blocks of
// terms near the screen are drawn; the rest are empty boxes of the same height, so the scroll bar, the
// letter headings and the A–Z jump behave as before. Smaller glossaries are drawn whole, as they always were
// (and the browser's find-in-page and printing see every term).
export const WINDOW_FROM = 1500
const BLOCK = 40
const GUESS = 150 // pixels a term takes until some have been measured
const MARGIN = '1200px 0px' // how far from the screen a block is still drawn

export interface Group {
  letter: string
  terms: TermEntry[]
}

export function BrowseList({
  groups,
  total,
  keepId,
  heading,
  renderTerm,
}: {
  groups: Group[]
  total: number
  keepId: string | undefined // the opened term's block is always drawn, so focus can return to it
  heading: (letter: string) => ReactNode
  renderTerm: (r: TermEntry) => ReactNode
}) {
  const windowed = total >= WINDOW_FROM
  const [near, setNear] = useState<ReadonlySet<string>>(new Set())
  const heights = useRef(new Map<string, number>())
  const seen = useRef(new Set<HTMLElement>())
  const io = useRef<IntersectionObserver | null>(null)

  useEffect(() => {
    if (!windowed) return
    const observer = new IntersectionObserver(
      entries => {
        setNear(prev => {
          const next = new Set(prev)
          for (const e of entries) {
            const key = (e.target as HTMLElement).dataset.block
            if (!key) continue
            if (e.isIntersecting) next.add(key)
            else next.delete(key)
          }
          return next
        })
      },
      { rootMargin: MARGIN },
    )
    io.current = observer
    for (const el of seen.current) observer.observe(el)
    return () => {
      observer.disconnect()
      io.current = null
    }
  }, [windowed])

  // a block's box is watched while it is on the page (a ref callback may return its own clean-up)
  const watch = (el: HTMLElement | null) => {
    if (!el) return
    seen.current.add(el)
    io.current?.observe(el)
    return () => {
      seen.current.delete(el)
      io.current?.unobserve(el)
    }
  }

  const keepKey = useMemo(() => {
    if (!windowed || !keepId) return null
    for (const g of groups) {
      const i = g.terms.findIndex(t => t.id === keepId)
      if (i >= 0) return `${g.letter}:${Math.floor(i / BLOCK)}`
    }
    return null
  }, [windowed, keepId, groups])

  if (!windowed) {
    return groups.map(g => (
      <section key={g.letter} className="tb-letter-group">
        {heading(g.letter)}
        <ul className="tb-results">
          {g.terms.map(r => (
            <li key={r.id}>{renderTerm(r)}</li>
          ))}
        </ul>
      </section>
    ))
  }

  let measured = 0
  let measuredTerms = 0
  for (const [, h] of heights.current) {
    measured += h
    measuredTerms += BLOCK
  }
  const perTerm = measuredTerms > 0 ? measured / measuredTerms : GUESS

  return groups.map(g => (
    <section key={g.letter} className="tb-letter-group">
      {heading(g.letter)}
      <div className="tb-blocks">
        {chunk(g.terms).map((terms, i) => {
          const key = `${g.letter}:${i}`
          return near.has(key) || key === keepKey ? (
            <Drawn key={key} id={key} terms={terms} heights={heights.current} watch={watch} renderTerm={renderTerm} />
          ) : (
            <div key={key} data-block={key} ref={watch} aria-hidden="true" style={{ height: heights.current.get(key) ?? Math.round(terms.length * perTerm) }} />
          )
        })}
      </div>
    </section>
  ))
}

function chunk(terms: TermEntry[]): TermEntry[][] {
  const out: TermEntry[][] = []
  for (let i = 0; i < terms.length; i += BLOCK) out.push(terms.slice(i, i + BLOCK))
  return out
}

function Drawn({
  id,
  terms,
  heights,
  watch,
  renderTerm,
}: {
  id: string
  terms: TermEntry[]
  heights: Map<string, number>
  watch: (el: HTMLElement | null) => (() => void) | undefined
  renderTerm: (r: TermEntry) => ReactNode
}) {
  const box = useRef<HTMLUListElement>(null)
  // remember how tall it is, so the empty box that replaces it later has the same height (no jump)
  useLayoutEffect(() => {
    if (box.current) heights.set(id, box.current.offsetHeight)
  })
  return (
    <ul className="tb-results" data-block={id} ref={el => {
      box.current = el
      return watch(el)
    }}>
      {terms.map(r => (
        <li key={r.id}>{renderTerm(r)}</li>
      ))}
    </ul>
  )
}
