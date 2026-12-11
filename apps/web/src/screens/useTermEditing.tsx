import { draftOf, type TermDraft } from '@termbox/core/edit'
import type { GlossarySource, TermEntry } from '@termbox/core/types'
import { useMemo, useState } from 'react'
import { useT } from '../i18n'
import { Button, Dialog, useToast } from '../ui'
import { BulkEntryDialog } from './BulkEntryDialog'
import { TermFormDialog } from './TermFormDialog'

type Form = { mode: 'add'; prefill: string } | { mode: 'edit'; term: TermEntry }

// The add, edit and delete dialogs for terms, shared by the screens that list terms.
// `target` is the glossary new terms go to (none when several are shown or it is locked).
export function useTermEditing({
  sources,
  unlocked,
  target,
  terms,
  onSaveTerm,
  onSaveTerms,
  onDeleteTerm,
  onDeleted,
}: {
  sources: GlossarySource[]
  unlocked: string[]
  target: GlossarySource | undefined
  terms: TermEntry[] // the terms of `target`, to point out repeats
  onSaveTerm: (sourceId: string, draft: TermDraft, termId: string | null) => Promise<void>
  onSaveTerms: (sourceId: string, drafts: TermDraft[]) => Promise<void>
  onDeleteTerm: (sourceId: string, termId: string) => Promise<void>
  onDeleted?: () => void
}) {
  const t = useT()
  const toast = useToast()
  const [form, setForm] = useState<Form | null>(null)
  const [many, setMany] = useState(false)
  const [deleting, setDeleting] = useState<TermEntry | null>(null)
  const sourceById = useMemo(() => new Map(sources.map(s => [s.id, s])), [sources])
  const formInitial = useMemo<TermDraft | null>(
    () =>
      form?.mode === 'edit'
        ? draftOf(form.term)
        : null,
    [form],
  )
  const formSource = form?.mode === 'edit' ? sourceById.get(form.term.sourceId) : target

  async function save(draft: TermDraft) {
    if (!form || !formSource) return
    await onSaveTerm(formSource.id, draft, form.mode === 'edit' ? form.term.id : null)
    toast(t(form.mode === 'edit' ? 'term.saved' : 'term.added', { term: draft.term.trim(), name: formSource.name }))
  }
  async function saveMany(drafts: TermDraft[]) {
    if (!target) return
    await onSaveTerms(target.id, drafts)
    toast(t('bulk.saved', { count: drafts.length, name: target.name }))
  }
  async function confirmDelete() {
    const gone = deleting
    setDeleting(null)
    if (!gone) return
    await onDeleteTerm(gone.sourceId, gone.id)
    onDeleted?.()
    toast(t('term.deleted', { term: gone.term }))
  }

  const dialogs = (
    <>
      <TermFormDialog
        open={form !== null}
        onClose={() => setForm(null)}
        glossaryName={formSource?.name ?? ''}
        initial={formInitial}
        prefillTerm={form?.mode === 'add' ? form.prefill : ''}
        onSave={save}
      />
      <BulkEntryDialog open={many} onClose={() => setMany(false)} glossaryName={target?.name ?? ''} existing={terms} onSave={saveMany} />
      <Dialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={t('search.context.deleteThisTerm')}
        actions={
          <>
            <Button onClick={() => setDeleting(null)}>{t('search.context.confirm.cancel')}</Button>
            <Button variant="danger" onClick={() => void confirmDelete()}>
              {t('search.context.confirm.delete')}
            </Button>
          </>
        }
      >
        <p>
          {deleting ? t('term.deleteBody', { term: deleting.term, name: sourceById.get(deleting.sourceId)?.name ?? '' }) : ''}
        </p>
      </Dialog>
    </>
  )

  return {
    sourceById,
    // a protected glossary can be changed once it is unlocked
    canEdit: (term: TermEntry) => {
      const source = sourceById.get(term.sourceId)
      return !source?.secured || unlocked.includes(source.id)
    },
    addMany: () => setMany(true),
    add: (prefill = '') => setForm({ mode: 'add', prefill }),
    edit: (term: TermEntry) => setForm({ mode: 'edit', term }),
    remove: (term: TermEntry) => setDeleting(term),
    dialogs,
  }
}
