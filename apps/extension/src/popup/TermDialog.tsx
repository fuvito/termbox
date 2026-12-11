import { isCompleteDraft, type TermDraft } from '@termbox/core/edit'
import { plainLabel } from '@termbox/core/labels'
import { BRAND } from '@termbox/core/tokens'
import { useState } from 'react'
import { useLocale } from '../locale'
import { StorageError } from '../storage'
import { describeStorageError, type Theme } from './shared'
import { useModal } from './useModal'

const BLANK: TermDraft = { term: '', fullForm: '', definition: '', aliases: '', domain: '', sourceReference: '' }

const hasMore = (d: TermDraft) => !!(d.aliases || d.domain || d.sourceReference)

// Adds terms to one glossary, or (with `initial`) changes one term. Adding stays open after each term so
// several can be entered in a row ("Add term", then "Done"); the glossary list behind it keeps its full size.
// Editing saves once and closes.
export function TermDialog({ glossaryName, theme, fontSize, initial, onSave, onClose }: {
  glossaryName: string
  theme: Theme
  fontSize: number
  initial?: TermDraft
  onSave: (draft: TermDraft) => Promise<void>
  onClose: () => void
}) {
  const { t } = useLocale()
  const dialogRef = useModal<HTMLDivElement>(onClose)
  const editing = initial !== undefined
  const [draft, setDraft] = useState<TermDraft>(initial ?? BLANK)
  const [more, setMore] = useState(initial ? hasMore(initial) : false)
  const [error, setError] = useState<string | null>(null)
  const [added, setAdded] = useState(0)
  const [saving, setSaving] = useState(false)
  const fs = fontSize
  const ready = isCompleteDraft(draft) && !saving

  async function submit() {
    if (!ready) return
    setSaving(true)
    setError(null)
    try {
      await onSave(draft)
      if (editing) {
        onClose()
        return
      }
      setDraft(BLANK)
      setAdded(n => n + 1)
      document.getElementById('term-dialog-term')?.focus()
    } catch (err) {
      setError(err instanceof StorageError ? describeStorageError(t, err) : t('sources.error.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  const field: React.CSSProperties = {
    border: `1px solid ${theme.fieldBorder}`, borderRadius: 6, padding: '7px 10px', fontSize: fs, outline: 'none',
    background: theme.bg, color: theme.text, width: '100%', boxSizing: 'border-box', fontFamily: 'inherit',
  }
  const set = (key: keyof TermDraft) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setDraft(d => ({ ...d, [key]: e.target.value }))
  const input = (key: keyof TermDraft, placeholder: string, id?: string) => (
    <input id={id} type="text" placeholder={placeholder} aria-label={placeholder} value={draft[key] ?? ''} onChange={set(key)} style={field} />
  )

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: modal backdrop closes on outside click
    <div role="presentation" onClick={e => { if (e.target === e.currentTarget) onClose() }}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.48)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 500 }}>
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={editing ? plainLabel(t('search.context.edit')) : t('sources.addTerm.title')}
        style={{ background: theme.surface, borderRadius: 10, padding: 18, width: 'min(330px, calc(100% - 24px))', maxHeight: 'calc(100% - 24px)', overflowY: 'auto', boxShadow: '0 8px 32px rgba(0,0,0,0.28)', border: `1px solid ${theme.border}` }}>
        <form onSubmit={e => { e.preventDefault(); void submit() }} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <p style={{ fontWeight: 700, fontSize: fs + 1, color: theme.text, margin: 0 }}>{editing ? plainLabel(t('search.context.edit')) : t('sources.addTerm.title')}</p>
          <p style={{ fontSize: fs - 1, color: theme.muted, margin: 0, overflowWrap: 'anywhere' }}>
            {editing ? glossaryName : t('sources.addTerm.addingTo', { name: glossaryName })}
          </p>
          {input('term', t('sources.addTerm.termPlaceholder'), 'term-dialog-term')}
          {input('fullForm', t('sources.addTerm.fullFormPlaceholder'))}
          <textarea placeholder={t('sources.addTerm.definitionPlaceholder')} aria-label={t('sources.addTerm.definitionPlaceholder')}
            value={draft.definition} rows={3} onChange={set('definition')}
            onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); void submit() } }}
            style={{ ...field, resize: 'vertical', maxHeight: 140 }} />
          <button type="button" aria-expanded={more} onClick={() => setMore(m => !m)}
            style={{ alignSelf: 'flex-start', background: 'none', border: 'none', padding: '2px 0', color: theme.primary, fontSize: fs - 1, cursor: 'pointer', fontFamily: 'inherit' }}>
            {more ? '▾' : '▸'} {t('sources.addTerm.moreFields')}
          </button>
          {more && (
            <>
              {input('aliases', t('sources.addTerm.aliasesPlaceholder'))}
              {input('domain', t('sources.addTerm.domainPlaceholder'))}
              {input('sourceReference', t('sources.addTerm.sourceReferencePlaceholder'))}
            </>
          )}
          {error && <p role="alert" style={{ fontSize: fs - 1, color: theme.error, margin: 0 }}>{error}</p>}
          <p role="status" style={{ fontSize: fs - 1, color: theme.secondary, margin: 0 }}>{added > 0 ? `✓ ${added}` : ''}</p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" disabled={!ready}
              style={{ flex: 1, background: BRAND, color: '#fff', border: 'none', borderRadius: 6, padding: '8px 0', fontSize: fs, cursor: ready ? 'pointer' : 'not-allowed', opacity: ready ? 1 : 0.5, fontFamily: 'inherit' }}>
              {editing ? t('search.edit.save') : t('sources.addTerm.add')}
            </button>
            <button type="button" onClick={onClose}
              style={{ background: 'none', border: `1px solid ${theme.border}`, borderRadius: 6, padding: '8px 12px', fontSize: fs, cursor: 'pointer', color: theme.secondary, fontFamily: 'inherit' }}>
              {editing ? t('search.edit.cancel') : t('sources.addTerm.done')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
