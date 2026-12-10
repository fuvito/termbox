import { LinkError } from '@termbox/core/link'
import { timeAgo } from '@termbox/core/time'
import type { GlossarySource } from '@termbox/core/types'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { plain, useT } from '../i18n'
import { Button, Card, Dialog, EmptyState, Icon, IconButton, Menu, Tag, TextField, useToast } from '../ui'
import { AlreadyHaveError, type GlossaryActions, type PendingUpdate, type PinActions } from '../useLibrary'
import { PinFlow } from './PinFlow'
import { TermFormDialog } from './TermFormDialog'

// The list of glossaries on this device, and ways to add more. It gets the library and the actions
// as input and never touches storage itself.
export function GlossariesScreen({
  sources,
  activeId,
  actions,
  unlocked,
  pin,
}: {
  sources: GlossarySource[]
  activeId: string | 'all' | null
  actions: GlossaryActions
  unlocked: string[]
  pin: PinActions
}) {
  const t = useT()
  const toast = useToast()
  const fileInput = useRef<HTMLInputElement>(null)
  const [address, setAddress] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [have, setHave] = useState<GlossarySource | null>(null)
  const [deleting, setDeleting] = useState<GlossarySource | null>(null)
  const [update, setUpdate] = useState<{ source: GlossarySource; pending: PendingUpdate } | null>(null)
  const [dragging, setDragging] = useState(false)
  const [adding, setAdding] = useState<GlossarySource | null>(null)
  const [pinFlow, setPinFlow] = useState<{ mode: 'set' | 'unlock'; source: GlossarySource } | null>(null)
  const [removingPin, setRemovingPin] = useState<GlossarySource | null>(null)

  const goSearch = (id: string | 'all') => {
    actions.select(id)
    window.location.hash = '#/'
  }

  function describe(e: unknown, fileName?: string): string {
    if (e instanceof LinkError) {
      if (fileName && e.key === 'import.error.notGlossary') return t('import.error.file', { name: fileName })
      return t(e.key === 'import.error.download' ? 'import.error.downloadWeb' : e.key)
    }
    return fileName ? t('import.error.file', { name: fileName }) : t('import.error.download')
  }

  async function run(what: string, work: () => Promise<void>) {
    setBusy(what)
    setError(null)
    setHave(null)
    try {
      await work()
    } finally {
      setBusy(null)
    }
  }

  async function addFiles(files: FileList | File[]) {
    for (const file of Array.from(files)) {
      await run('file', async () => {
        try {
          const s = await actions.addFile(file, t('autoName.default'))
          toast(t('glossaries.added', { name: s.name, count: s.termCount }))
        } catch (e) {
          setError(describe(e, file.name))
        }
      })
    }
  }

  async function addAddress(e: FormEvent) {
    e.preventDefault()
    if (!address.trim()) return
    await run('address', async () => {
      try {
        const s = await actions.addAddress(address, t('autoName.default'))
        setAddress('')
        toast(t('glossaries.added', { name: s.name, count: s.termCount }))
      } catch (err) {
        if (err instanceof AlreadyHaveError) setHave(err.source)
        else setError(describe(err))
      }
    })
  }

  async function create(e: FormEvent) {
    e.preventDefault()
    await run('create', async () => {
      const s = await actions.create(name, t('sources.newGlossary.defaultName'))
      setName('')
      toast(t('glossaries.added', { name: s.name, count: 0 }))
    })
  }

  async function check(source: GlossarySource) {
    await run(`check-${source.id}`, async () => {
      try {
        const pending = await actions.checkUpdate(source.id)
        const { added, changed, removed } = pending.changes
        if (added + changed + removed === 0) toast(t('update.upToDate'))
        else setUpdate({ source, pending })
      } catch (err) {
        setError(describe(err))
      }
    })
  }

  // Dropping a file anywhere on the page adds it.
  useEffect(() => {
    const hasFiles = (e: DragEvent) => !!e.dataTransfer && [...e.dataTransfer.types].includes('Files')
    const over = (e: DragEvent) => {
      if (!hasFiles(e)) return
      e.preventDefault()
      setDragging(true)
    }
    const leave = (e: DragEvent) => {
      if (!e.relatedTarget) setDragging(false)
    }
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return
      e.preventDefault()
      setDragging(false)
      if (e.dataTransfer?.files.length) void addFiles(e.dataTransfer.files)
    }
    window.addEventListener('dragover', over)
    window.addEventListener('dragleave', leave)
    window.addEventListener('drop', drop)
    return () => {
      window.removeEventListener('dragover', over)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('drop', drop)
    }
  })

  const total = sources.reduce((n, s) => n + s.termCount, 0)

  return (
    <div className="tb-glossaries">
      <section className="tb-stack" aria-labelledby="gl-title">
        <div>
          <h1 id="gl-title" className="tb-pagetitle">
            {t('glossaries.title')}
          </h1>
          <p className="tb-muted">{t('glossaries.intro')}</p>
        </div>

        {sources.length === 0 ? (
          <Card>
            <EmptyState icon="book" title={t('sources.noSources')}>
              {t('search.empty.body')}
            </EmptyState>
          </Card>
        ) : (
          <>
            {sources.length > 1 && (
              <Card className="tb-source">
                <div>
                  <p className="tb-source__name">{t('sources.allSources')}</p>
                  <p className="tb-small tb-muted">{t('glossaries.total', { count: total.toLocaleString(), sources: sources.length })}</p>
                </div>
                <div className="tb-source__actions">
                  {activeId === 'all' && <Tag>{t('glossaries.active')}</Tag>}
                  <Button icon="search" onClick={() => goSearch('all')}>
                    {t('glossaries.allSources')}
                  </Button>
                </div>
              </Card>
            )}
            <ul className="tb-sourcelist" aria-label={t('glossaries.title')}>
              {sources.map(s => {
                const locked = !!s.secured && !unlocked.includes(s.id)
                return (
                  <li key={s.id}>
                    <Card className="tb-source">
                      <div className="tb-source__main">
                        <p className="tb-source__name">
                          {s.secured && <Icon name="lock" size={16} />} {s.name}
                        </p>
                        <p className="tb-small tb-muted">
                          {t(s.termCount === 1 ? 'sources.termCount' : 'sources.termCountPlural', { count: s.termCount })}
                          {' · '}
                          {t('sources.loadedAgo', { ago: timeAgo(t, s.lastLoaded) })}
                          {s.author ? ` · ${s.author}` : ''}
                        </p>
                      </div>
                      <div className="tb-source__actions">
                        {activeId === s.id && <Tag>{t('glossaries.active')}</Tag>}
                        {s.secured && <Tag tone="source">{t(locked ? 'pin.tagLocked' : 'pin.tagUnlocked')}</Tag>}
                        {locked ? (
                          <Button
                            icon="unlock"
                            variant="primary"
                            aria-label={`${t('pin.unlockButton')}: ${s.name}`}
                            onClick={() => setPinFlow({ mode: 'unlock', source: s })}
                          >
                            {t('pin.unlockButton')}
                          </Button>
                        ) : (
                          <Button icon="search" onClick={() => goSearch(s.id)}>
                            {t('glossaries.search')}
                          </Button>
                        )}
                        {!locked && (
                          <Menu
                            label={`${t('glossaries.download')}: ${s.name}`}
                            icon="download"
                            items={[
                              { label: plain(t('sources.download.csv')), onSelect: () => void actions.download(s.id, 'csv') },
                              { label: plain(t('sources.download.json')), onSelect: () => void actions.download(s.id, 'json') },
                            ]}
                          />
                        )}
                        {s.type === 'url' && s.url && !s.secured && (
                          <IconButton
                            icon="refresh"
                            label={`${t('update.check')}: ${s.name}`}
                            disabled={busy !== null}
                            onClick={() => void check(s)}
                          />
                        )}
                        {!locked && (
                          <IconButton icon="plus" label={t('term.addTo', { name: s.name })} onClick={() => setAdding(s)} />
                        )}
                        {!s.secured && (
                          <IconButton
                            icon="lock"
                            label={`${t('sources.lock.addPin')}: ${s.name}`}
                            onClick={() => setPinFlow({ mode: 'set', source: s })}
                          />
                        )}
                        {s.secured && !locked && (
                          <Menu
                            label={`${t('sources.lock.securedUnlocked')}: ${s.name}`}
                            icon="unlock"
                            items={[
                              {
                                label: plain(t('sources.lock.lockNow')),
                                icon: 'lock',
                                onSelect: () => {
                                  void pin.lock(s.id).then(() => toast(t('pin.locked', { name: s.name })))
                                },
                              },
                              { label: t('sources.lock.removePin'), icon: 'trash', onSelect: () => setRemovingPin(s) },
                            ]}
                          />
                        )}
                        <IconButton icon="trash" label={`${t('sources.delete.title')}: ${s.name}`} onClick={() => setDeleting(s)} />
                      </div>
                    </Card>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </section>

      <section className="tb-stack tb-addpanel" aria-labelledby="add-title">
        <h2 id="add-title" className="tb-sectiontitle">
          {t('glossaries.add.title')}
        </h2>

        {error && (
          <p role="alert" className="tb-alert">
            {error}
          </p>
        )}
        {have && (
          <p role="status" className="tb-alert tb-alert--info">
            {t('import.exists', { name: have.name })}{' '}
            <Button variant="ghost" onClick={() => goSearch(have.id)}>
              {t('import.open')}
            </Button>
          </p>
        )}

        <Card>
          <div className="tb-stack">
            <h3 className="tb-subtitle">{t('glossaries.add.file')}</h3>
            <p className="tb-small tb-muted">{t('glossaries.add.fileHint')}</p>
            <p className="tb-small tb-muted">
              {t('glossaries.fileHint')} <a href="#/help">{t('header.help')}</a>
            </p>
            <input
              ref={fileInput}
              type="file"
              accept=".csv,.json,text/csv,application/json"
              multiple
              className="tb-sr"
              tabIndex={-1}
              aria-hidden="true"
              onChange={e => {
                if (e.target.files?.length) void addFiles(e.target.files)
                e.target.value = ''
              }}
            />
            <div>
              <Button variant="primary" icon="plus" disabled={busy !== null} onClick={() => fileInput.current?.click()}>
                {busy === 'file' ? t('glossaries.working') : t('glossaries.add.file')}
              </Button>
            </div>
          </div>
        </Card>

        <Card>
          <form className="tb-stack" onSubmit={addAddress}>
            <h3 className="tb-subtitle">{t('glossaries.add.address')}</h3>
            <TextField
              label={t('glossaries.add.addressLabel')}
              value={address}
              onChange={setAddress}
              placeholder="https://example.com/glossary.csv"
              hint={`${t('glossaries.add.addressHint')} ${t('import.warning')}`}
              type="url"
              inputMode="url"
              disabled={busy !== null}
            />
            <div>
              <Button type="submit" icon="download" disabled={busy !== null || !address.trim()}>
                {busy === 'address' ? t('glossaries.working') : t('import.add')}
              </Button>
            </div>
          </form>
        </Card>

        <Card>
          <form className="tb-stack" onSubmit={create}>
            <h3 className="tb-subtitle">{t('glossaries.add.create')}</h3>
            <TextField
              label={t('sources.newGlossary.namePlaceholder')}
              value={name}
              onChange={setName}
              placeholder={t('sources.newGlossary.defaultName')}
              hint={t('glossaries.add.createHint')}
              disabled={busy !== null}
            />
            <div>
              <Button type="submit" icon="plus" disabled={busy !== null}>
                {t('sources.newGlossary.create')}
              </Button>
            </div>
          </form>
        </Card>
      </section>

      {dragging && (
        <div className="tb-drop" aria-hidden="true">
          <Icon name="download" size={40} />
          <p>{t('glossaries.drop')}</p>
        </div>
      )}

      {pinFlow && (
        <PinFlow
          key={`${pinFlow.mode}-${pinFlow.source.id}`}
          mode={pinFlow.mode}
          source={pinFlow.source}
          pin={pin}
          onClose={() => setPinFlow(null)}
        />
      )}

      <Dialog
        open={removingPin !== null}
        onClose={() => setRemovingPin(null)}
        title={t('pin.removeTitle')}
        actions={
          <>
            <Button onClick={() => setRemovingPin(null)}>{t('pin.cancel')}</Button>
            <Button
              variant="danger"
              onClick={() => {
                const target = removingPin
                setRemovingPin(null)
                if (target) void pin.remove(target.id)
              }}
            >
              {t('sources.lock.removePin')}
            </Button>
          </>
        }
      >
        <p>{t('pin.removeBody', { name: removingPin?.name ?? '' })}</p>
      </Dialog>

      <TermFormDialog
        open={adding !== null}
        onClose={() => setAdding(null)}
        glossaryName={adding?.name ?? ''}
        initial={null}
        onSave={async draft => {
          if (!adding) return
          await actions.saveTerm(adding.id, draft, null)
          toast(t('term.added', { term: draft.term.trim(), name: adding.name }))
        }}
      />

      <Dialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={t('sources.delete.confirm', { name: deleting?.name ?? '' })}
        actions={
          <>
            <Button onClick={() => setDeleting(null)}>{t('sources.delete.cancel')}</Button>
            <Button
              variant="danger"
              onClick={async () => {
                const gone = deleting
                setDeleting(null)
                if (!gone) return
                await actions.remove(gone.id)
                toast(t('glossaries.deleted', { name: gone.name }))
              }}
            >
              {t('sources.delete.delete')}
            </Button>
          </>
        }
      >
        <p>{t('glossaries.deleteWarn')}</p>
      </Dialog>

      <Dialog
        open={update !== null}
        onClose={() => setUpdate(null)}
        title={t('update.title')}
        actions={
          <>
            <Button onClick={() => setUpdate(null)}>{t('sources.delete.cancel')}</Button>
            <Button
              variant="primary"
              onClick={async () => {
                const u = update
                setUpdate(null)
                if (!u) return
                await u.pending.apply()
                toast(t('glossaries.updated', { name: u.source.name }))
              }}
            >
              {t('update.apply')}
            </Button>
          </>
        }
      >
        <p>{update ? t('update.summary', { ...update.pending.changes }) : ''}</p>
        <p className="tb-small tb-muted">{t('update.warning')}</p>
      </Dialog>
    </div>
  )
}
