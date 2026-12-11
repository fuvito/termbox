import type { TermEntry } from '@termbox/core/types'
import { type ReactNode, type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react'

// Browse of a big glossary must not draw every term at once (84,000 page elements for 14,000 terms: 2.4 s at a
// 4x slower CPU). From this many terms only the blocks near the visible part of the list are drawn; the
// rest are empty boxes of the height the block had (or a guess), so the scroll bar and the letter jumps work as before.
// Smaller glossaries are drawn whole.
export const WINDOW_FROM = 1500
const BLOCK = 40
const GUESS = 90 // pixels a term takes until some blocks have been measured
const MARGIN = '1200px 0px'

export interface Windowed {
  /** the blocks of one letter group: drawn blocks, or empty boxes of the same height */
  blocks: (letter: string, terms: TermEntry[], render: (t: TermEntry) => ReactNode) => ReactNode
}

export function useWindowedBlocks(root: RefObject<HTMLElement | null>, total: number, keepId: string | null, all: { letter: string, terms: TermEntry[] }[]): Windowed {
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
      { root: root.current, rootMargin: MARGIN },
    )
    io.current = observer
    for (const el of seen.current) observer.observe(el)
    return () => {
      observer.disconnect()
      io.current = null
    }
  }, [windowed, root])

  const watch = (el: HTMLElement | null) => {
    if (!el) return
    seen.current.add(el)
    io.current?.observe(el)
    return () => {
      seen.current.delete(el)
      io.current?.unobserve(el)
    }
  }

  let keepKey: string | null = null
  if (windowed && keepId) {
    for (const g of all) {
      const i = g.terms.findIndex(t => t.id === keepId)
      if (i >= 0) { keepKey = `${g.letter}:${Math.floor(i / BLOCK)}`; break }
    }
  }

  let measured = 0
  let count = 0
  for (const [, h] of heights.current) { measured += h; count += BLOCK }
  const perTerm = count > 0 ? measured / count : GUESS

  return {
    blocks(letter, terms, render) {
      if (!windowed) return terms.map(render)
      const out: ReactNode[] = []
      for (let i = 0; i < terms.length; i += BLOCK) {
        const part = terms.slice(i, i + BLOCK)
        const key = `${letter}:${i / BLOCK}`
        out.push(near.has(key) || key === keepKey
          ? <Drawn key={key} id={key} heights={heights.current} watch={watch}>{part.map(render)}</Drawn>
          : <div key={key} data-block={key} ref={watch} aria-hidden="true" style={{ height: heights.current.get(key) ?? Math.round(part.length * perTerm) }} />)
      }
      return out
    },
  }
}

function Drawn({ id, heights, watch, children }: {
  id: string
  heights: Map<string, number>
  watch: (el: HTMLElement | null) => (() => void) | undefined
  children: ReactNode
}) {
  const box = useRef<HTMLDivElement | null>(null)
  // remember the height, so the empty box that replaces this block later has the same height (no jump)
  useLayoutEffect(() => {
    if (box.current) heights.set(id, box.current.offsetHeight)
  })
  return <div data-block={id} ref={el => { box.current = el; return watch(el) }}>{children}</div>
}
