import type { TermDraft } from '@termbox/core/edit'
import { isCompleteDraft } from '@termbox/core/edit'
import { type FormEvent, useId, useState } from 'react'
import { useT } from '../i18n'
import { Button, Dialog, TextField } from '../ui'

const BLANK: TermDraft = { term: '', fullForm: '', definition: '', aliases: '', domain: '', sourceReference: '' }
const hasMore = (d: TermDraft) => !!(d.aliases || d.domain || d.sourceReference)

// Adding a term keeps the dialog open so several can be entered in a row ("Add term", then "Done");
// editing saves and closes.
export function TermFormDialog({
  open,
  onClose,
  glossaryName,
  initial,
  prefillTerm = '',
  onSave,
}: {
  open: boolean
  onClose: () => void
  glossaryName: string
  initial: TermDraft | null // null: a new term
  prefillTerm?: string // for a new term: what to put in the Term field
  onSave: (draft: TermDraft) => Promise<void>
}) {
  const t = useT()
  const formId = useId()
  const [draft, setDraft] = useState<TermDraft>(BLANK)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [more, setMore] = useState(false)
  const editing = initial !== null

  // Fill the form as the dialog opens, before anything is drawn (an effect would show it empty first).
  const [wasOpen, setWasOpen] = useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      const start = initial ?? { ...BLANK, term: prefillTerm }
      setDraft(start)
      setMore(hasMore(start)) // an edit of a term that has them shows them
      setError(null)
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!isCompleteDraft(draft)) {
      setError(t('term.required'))
      return
    }
    setSaving(true)
    setError(null)
    try {
      await onSave(draft)
      if (editing) onClose()
      else setDraft({ ...BLANK })
    } catch {
      setError(t('term.error'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={editing ? t('term.editTitle') : t('sources.addTerm.title')}
      actions={
        <>
          <Button onClick={onClose}>{editing ? t('search.edit.cancel') : t('sources.addTerm.done')}</Button>
          <Button variant="primary" type="submit" form={formId} disabled={saving}>
            {editing ? t('search.edit.save') : t('sources.addTerm.add')}
          </Button>
        </>
      }
    >
      <form id={formId} className="tb-stack" onSubmit={submit}>
        <p className="tb-small tb-muted">
          {t(editing ? 'term.in' : 'sources.addTerm.addingTo', { name: glossaryName })}
        </p>
        <TextField
          label={t('search.edit.termPlaceholder')}
          value={draft.term}
          onChange={term => setDraft(d => ({ ...d, term }))}
          required
        />
        <TextField
          label={t('search.edit.fullFormPlaceholder')}
          value={draft.fullForm}
          onChange={fullForm => setDraft(d => ({ ...d, fullForm }))}
        />
        <TextField
          label={t('search.edit.definitionPlaceholder')}
          value={draft.definition}
          onChange={definition => setDraft(d => ({ ...d, definition }))}
          multiline
          required
        />
        <Button
          variant="ghost"
          aria-expanded={more}
          aria-controls={`${formId}-more`}
          onClick={() => setMore(m => !m)}
          className="tb-more-toggle"
        >
          {more ? '▾' : '▸'} {t('sources.addTerm.moreFields')}
        </Button>
        {more && (
          <div id={`${formId}-more`} className="tb-stack">
            <TextField
              label={t('sources.addTerm.aliasesPlaceholder')}
              value={draft.aliases ?? ''}
              onChange={aliases => setDraft(d => ({ ...d, aliases }))}
            />
            <TextField
              label={t('sources.addTerm.domainPlaceholder')}
              value={draft.domain ?? ''}
              onChange={domain => setDraft(d => ({ ...d, domain }))}
            />
            <TextField
              label={t('sources.addTerm.sourceReferencePlaceholder')}
              value={draft.sourceReference ?? ''}
              onChange={sourceReference => setDraft(d => ({ ...d, sourceReference }))}
            />
          </div>
        )}
        {error && (
          <p role="alert" className="tb-alert">
            {error}
          </p>
        )}
      </form>
    </Dialog>
  )
}
