import { blankRow, checkRows, isBlankRow, looksLikeTable, rowsFromPaste } from '@termbox/core/bulk'
import type { TermDraft } from '@termbox/core/edit'
import type { TermEntry } from '@termbox/core/types'
import { type ClipboardEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { useT } from '../i18n'
import { Button, Dialog } from '../ui'

type Column = 'term' | 'fullForm' | 'definition' | 'aliases'
const COLUMNS: Column[] = ['term', 'fullForm', 'definition', 'aliases']
const START_ROWS = 5

interface Row {
  key: number
  draft: TermDraft
}

let nextKey = 0
const newRow = (draft: TermDraft = blankRow()): Row => ({ key: nextKey++, draft })
const startRows = () => Array.from({ length: START_ROWS }, () => newRow())

// Table entry: one row per term, typed or pasted from a spreadsheet, checked as a whole and saved
// in one go. The single-term dialog (TermFormDialog) stays for one term at a time.
export function BulkEntryDialog({
  open,
  onClose,
  glossaryName,
  existing,
  onSave,
}: {
  open: boolean
  onClose: () => void
  glossaryName: string
  existing: TermEntry[]
  onSave: (drafts: TermDraft[]) => Promise<void>
}) {
  const t = useT()
  const [rows, setRows] = useState<Row[]>(startRows)
  const [tried, setTried] = useState(false) // saving was attempted, so problems are shown
  const [error, setError] = useState<string | null>(null)
  const [pasted, setPasted] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const cells = useRef(new Map<string, HTMLInputElement | HTMLTextAreaElement>())
  const focusNext = useRef<[number, number] | null>(null)

  const [wasOpen, setWasOpen] = useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setRows(startRows())
      setTried(false)
      setError(null)
      setPasted(null)
    }
  }

  // after rows were added, move to the cell that was asked for
  useEffect(() => {
    const at = focusNext.current
    if (!at) return
    focusNext.current = null
    cells.current.get(`${at[0]}-${at[1]}`)?.focus()
  })

  const checks = checkRows(rows.map(r => r.draft), existing)
  const filled = rows.filter((_, i) => !checks[i].blank)
  const complete = filled.filter((_, i) => !checks.filter(c => !c.blank)[i].missing)
  const label = (c: Column) =>
    t(c === 'term' ? 'search.edit.termPlaceholder' : c === 'fullForm' ? 'search.edit.fullFormPlaceholder' : c === 'definition' ? 'search.edit.definitionPlaceholder' : 'sources.addTerm.aliasesPlaceholder')

  const setCell = (index: number, column: Column, value: string) =>
    setRows(rs => rs.map((r, i) => (i === index ? { ...r, draft: { ...r.draft, [column]: value } } : r)))

  function go(index: number, col: number) {
    if (index >= rows.length) {
      focusNext.current = [index, col]
      setRows(rs => [...rs, newRow()])
    } else cells.current.get(`${index}-${col}`)?.focus()
  }

  function onKeyDown(e: KeyboardEvent, index: number, col: number) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      go(index + 1, col)
    } else if (e.key === 'Tab' && !e.shiftKey && index === rows.length - 1 && col === COLUMNS.length - 1) {
      e.preventDefault()
      go(index + 1, 0)
    }
  }

  function onPaste(e: ClipboardEvent, index: number, col: number) {
    const text = e.clipboardData.getData('text')
    if (!looksLikeTable(text)) return
    e.preventDefault()
    const pastedRows = rowsFromPaste(text, col)
    if (pastedRows.length === 0) return
    setPasted(pastedRows.length)
    setRows(rs => {
      const next = [...rs]
      pastedRows.forEach((p, i) => {
        const at = index + i
        if (at >= next.length) next.push(newRow())
        const draft = { ...next[at].draft }
        COLUMNS.slice(col).forEach(c => { if (p[c] !== undefined && (p[c] !== '' || col === 0)) draft[c] = p[c] })
        next[at] = { ...next[at], draft }
      })
      return next
    })
  }

  async function submit() {
    setTried(true)
    setError(null)
    const active = rows.filter((_, i) => !checks[i].blank)
    if (active.length === 0) {
      setError(t('bulk.nothing'))
      return
    }
    if (checks.some(c => c.missing)) return
    setSaving(true)
    try {
      await onSave(active.map(r => r.draft))
      onClose()
    } catch {
      setError(t('bulk.error'))
    } finally {
      setSaving(false)
    }
  }

  const problems = checks.flatMap((c, i) => (c.missing ? [t(c.missing === 'term' ? 'bulk.missingTerm' : 'bulk.missingDefinition', { n: i + 1 })] : []))
  const notes = checks.flatMap((c, i) =>
    c.duplicate ? [t(c.duplicate === 'table' ? 'bulk.dupTable' : 'bulk.dupGlossary', { n: i + 1, term: rows[i].draft.term.trim() })] : [],
  )

  return (
    <Dialog
      open={open}
      onClose={onClose}
      wide
      title={t('bulk.title')}
      actions={
        <>
          <Button onClick={onClose}>{t('search.edit.cancel')}</Button>
          <Button variant="primary" disabled={saving} onClick={() => void submit()}>
            {t('bulk.save', { count: complete.length })}
          </Button>
        </>
      }
    >
      <div className="tb-stack">
        <p className="tb-small tb-muted">{t('bulk.addTo', { name: glossaryName })}</p>
        <p className="tb-small">{t('bulk.intro')}</p>
        <div className="tb-bulk">
          <table className="tb-bulk__table">
            <thead>
              <tr>
                <th scope="col" className="tb-bulk__n">#</th>
                {COLUMNS.map(c => (
                  <th key={c} scope="col">{label(c)}</th>
                ))}
                <td />
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.key}>
                  <th scope="row" className="tb-bulk__n">{i + 1}</th>
                  {COLUMNS.map((c, col) => {
                    const bad = tried && ((c === 'term' && checks[i].missing === 'term') || (c === 'definition' && checks[i].missing === 'definition'))
                    const common = {
                      className: 'tb-field__input tb-bulk__cell',
                      'aria-label': t('bulk.cell', { column: label(c), n: i + 1 }),
                      'aria-invalid': bad || undefined,
                      value: r.draft[c] ?? '',
                      onKeyDown: (e: KeyboardEvent) => onKeyDown(e, i, col),
                      onPaste: (e: ClipboardEvent) => onPaste(e, i, col),
                      ref: (el: HTMLInputElement | HTMLTextAreaElement | null) => {
                        if (el) cells.current.set(`${i}-${col}`, el)
                        else cells.current.delete(`${i}-${col}`)
                      },
                    }
                    return (
                      <td key={c}>
                        {c === 'definition' ? (
                          <textarea {...common} rows={2} onChange={e => setCell(i, c, e.target.value)} />
                        ) : (
                          <input {...common} type="text" onChange={e => setCell(i, c, e.target.value)} />
                        )}
                      </td>
                    )
                  })}
                  <td>
                    <Button
                      variant="ghost"
                      aria-label={t('bulk.removeRow', { n: i + 1 })}
                      disabled={rows.length === 1 && isBlankRow(r.draft)}
                      onClick={() => setRows(rs => (rs.length === 1 ? [newRow()] : rs.filter((_, k) => k !== i)))}
                    >
                      ✕
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div>
          <Button icon="plus" onClick={() => go(rows.length, 0)}>
            {t('bulk.addRow')}
          </Button>
        </div>
        <div role="status" className="tb-small tb-muted">
          {pasted !== null && <p>{t('bulk.pasted', { count: pasted })}</p>}
          {notes.length > 0 && (
            <>
              <p>{t('bulk.notes')}</p>
              <ul>{notes.map(n => <li key={n}>{n}</li>)}</ul>
            </>
          )}
        </div>
        {tried && (problems.length > 0 || error) && (
          <div role="alert" className="tb-alert">
            {error && <p>{error}</p>}
            {problems.length > 0 && (
              <>
                <p>{t('bulk.problems')}</p>
                <ul>{problems.map(p => <li key={p}>{p}</li>)}</ul>
              </>
            )}
          </div>
        )}
      </div>
    </Dialog>
  )
}
