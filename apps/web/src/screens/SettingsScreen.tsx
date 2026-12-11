import { BackupError } from '@termbox/core/backup'
import { IDLE_LOCK_CHOICES } from '@termbox/core/idle'
import { BUILTIN_LOCALES, BUILTIN_NAMES, normalizeLangCode, parseLanguagePack } from '@termbox/core/languages'
import { useEffect, useId, useRef, useState } from 'react'
import { isSafari } from '../browser'
import { useT } from '../i18n'
import type { InstallState } from '../pwa'
import type { TextSize, ThemePref } from '../settings'
import { formatBytes, requestPersistence, type StorageStatus, storageStatus } from '../storage/persist'
import { Button, Card, Dialog, Segmented, TextField, useToast } from '../ui'
import type { GlossaryActions } from '../useLibrary'
import type { PrefsActions, PrefsState } from '../usePrefs'

const SIZES: TextSize[] = ['small', 'normal', 'large', 'xlarge']

// Display and language. Gets the choices and the actions as props, so it never touches storage.
export function SettingsScreen({
  prefs,
  actions,
  library,
  ready,
  app,
}: {
  prefs: PrefsState
  actions: PrefsActions
  library: Pick<GlossaryActions, 'backup' | 'restore'>
  ready: boolean // the glossaries have finished loading
  app: InstallState
}) {
  const t = useT()
  const toast = useToast()
  const selectId = useId()
  const fileRef = useRef<HTMLInputElement>(null)
  const backupRef = useRef<HTMLInputElement>(null)
  const [storage, setStorage] = useState<StorageStatus | null>(null)
  const [askDenied, setAskDenied] = useState(false)
  useEffect(() => {
    void storageStatus(navigator.storage).then(setStorage)
  }, [])
  const [backupError, setBackupError] = useState<string | null>(null)
  const [pending, setPending] = useState<{ strings: Record<string, string>; code: string } | null>(null)
  const [replace, setReplace] = useState(false)
  const [removing, setRemoving] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const packCodes = Object.keys(prefs.packs).sort()
  const code = pending ? normalizeLangCode(pending.code) : ''

  async function pick(file: File | undefined) {
    if (!file) return
    setError(null)
    let text: string
    try {
      text = await file.text()
      JSON.parse(text)
    } catch {
      setError(t('lang.error.invalidJson'))
      return
    }
    try {
      const { strings, suggestedCode } = parseLanguagePack(text)
      setPending({ strings, code: suggestedCode.replace(/#/g, '') })
    } catch {
      setError(t('lang.error.notPack'))
    }
  }

  async function makeBackup() {
    setBackupError(null)
    try {
      await library.backup()
      actions.markBackup()
      toast(t('backup.saved'))
    } catch {
      setBackupError(t('backup.failed'))
    }
  }

  async function restore(file: File | undefined) {
    if (!file) return
    setBackupError(null)
    try {
      const { added, skipped } = await library.restore(file)
      toast(t('backup.done', { added, skipped }))
    } catch (e) {
      setBackupError(e instanceof BackupError ? t('backup.error') : t('backup.failed'))
    }
  }

  function install() {
    if (!pending) return
    actions.installPack(code, pending.strings)
    toast(`${t('lang.naming.install')}: ${code}`)
    setPending(null)
    setReplace(false)
  }

  return (
    <div className="tb-stack tb-settings">
      <h1 className="tb-h1">{t('settings.title')}</h1>

      <Card>
        <div className="tb-stack">
          <h2 className="tb-h2">{t('settings.display')}</h2>
          <Segmented<ThemePref>
            label={t('settings.theme')}
            value={prefs.theme}
            onChange={actions.setTheme}
            options={[
              { value: 'system', label: t('settings.system') },
              { value: 'light', label: t('settings.theme.light') },
              { value: 'dark', label: t('settings.theme.dark') },
            ]}
          />
          <Segmented<TextSize>
            label={t('settings.textSize')}
            value={prefs.textSize}
            onChange={actions.setTextSize}
            options={SIZES.map(s => ({ value: s, label: t(`settings.size.${s}`) }))}
          />
          <p className="tb-small tb-muted">{t('settings.sizeHint')}</p>
          <Segmented<'on' | 'off'>
            label={t('settings.copyOnOpen')}
            value={prefs.copyOnOpen ? 'on' : 'off'}
            onChange={v => actions.setCopyOnOpen(v === 'on')}
            options={[
              { value: 'on', label: t('settings.on') },
              { value: 'off', label: t('settings.off') },
            ]}
          />
        </div>
      </Card>

      <Card>
        <div className="tb-stack">
          <h2 className="tb-h2">{t('settings.autoLockIdle')}</h2>
          <Segmented<string>
            label={t('settings.autoLockIdle')}
            value={String(prefs.autoLock)}
            onChange={v => actions.setAutoLock(Number(v))}
            options={IDLE_LOCK_CHOICES.map(m => ({
              value: String(m),
              label: m < 0 ? t('settings.autoLockIdle.never') : t('settings.autoLock.minutes', { count: m }),
            }))}
          />
        </div>
      </Card>

      <Card>
        <div className="tb-stack">
          <h2 className="tb-h2">{t('lang.title')}</h2>
          <p className="tb-small tb-muted">{t('settings.langHint')}</p>
          <div className="tb-field">
            <label className="tb-field__label" htmlFor={selectId}>
              {t('header.language')}
            </label>
            <select id={selectId} className="tb-field__input" value={prefs.locale} onChange={e => actions.setLocale(e.target.value)}>
              {BUILTIN_LOCALES.map(l => (
                <option key={l} value={l}>
                  {BUILTIN_NAMES[l]}
                </option>
              ))}
              {packCodes.map(c => (
                <option key={c} value={c}>
                  {prefs.packs[c]?._name ?? c} ({c})
                </option>
              ))}
            </select>
          </div>
          <div>
            <Button icon="plus" onClick={() => fileRef.current?.click()}>
              {t('lang.installFromFile')}
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              hidden
              onChange={e => {
                void pick(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </div>
          {error && (
            <p role="alert" className="tb-alert">
              {error}
            </p>
          )}
          <h3 className="tb-h3">{t('settings.packs')}</h3>
          {packCodes.length === 0 ? (
            <p className="tb-small tb-muted">{t('settings.noPacks')}</p>
          ) : (
            <ul className="tb-packs">
              {packCodes.map(c => (
                <li key={c} className="tb-row tb-row--spread">
                  <span>
                    {prefs.packs[c]?._name ?? c} <span className="tb-muted">({c})</span>
                  </span>
                  <Button variant="danger" icon="trash" onClick={() => setRemoving(c)}>
                    {t('lang.remove.confirm')}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

      <Card>
        <div className="tb-stack">
          <h2 className="tb-h2">{t('storage.title')}</h2>
          <p data-testid="storage-state">
            {storage === null
              ? ''
              : storage.persisted === true
                ? t('storage.kept')
                : storage.persisted === false
                  ? t('storage.maybeCleared')
                  : t('storage.unknown')}
          </p>
          {storage?.usedBytes != null && storage.quotaBytes != null && (
            <p className="tb-small tb-muted">
              {t('storage.used', { used: formatBytes(storage.usedBytes), quota: formatBytes(storage.quotaBytes) })}
            </p>
          )}
          {storage?.persisted === false && (
            <div>
              <Button
                onClick={() =>
                  void requestPersistence(navigator.storage).then(async granted => {
                    setAskDenied(!granted)
                    setStorage(await storageStatus(navigator.storage))
                  })
                }
              >
                {t('storage.ask')}
              </Button>
            </div>
          )}
          {askDenied && <p className="tb-small tb-muted">{t('storage.askDenied')}</p>}
          {isSafari(navigator.userAgent) && !app.installed && (
            <p role="note" className="tb-note" data-testid="safari-note">
              {t('storage.safari')}
            </p>
          )}
        </div>
      </Card>

      <Card>
        <div className="tb-stack">
          <h2 className="tb-h2">{t('app.installTitle')}</h2>
          <p className="tb-small tb-muted">{t('app.installBody')}</p>
          {app.installed ? (
            <p>{t('app.installed')}</p>
          ) : app.canInstall ? (
            <div>
              <Button variant="primary" icon="download" onClick={() => void app.install()}>
                {t('app.installButton')}
              </Button>
            </div>
          ) : (
            <p className="tb-small">{t('app.installSafari')}</p>
          )}
        </div>
      </Card>

      <Card>
        <div className="tb-stack">
          <h2 className="tb-h2">{t('backup.title')}</h2>
          <p className="tb-small tb-muted">{t('backup.why')}</p>
          <p className="tb-small" data-testid="last-backup">
            {prefs.lastBackup
              ? t('backup.last', { date: new Date(prefs.lastBackup).toLocaleString() })
              : t('backup.never')}
          </p>
          <div>
            <Button variant="primary" icon="download" disabled={!ready} onClick={() => void makeBackup()}>
              {t('backup.create')}
            </Button>
          </div>
          <p className="tb-small tb-muted">{t('backup.warning')}</p>
          <p className="tb-small tb-muted">{t('backup.restoreHint')}</p>
          <div>
            <Button icon="refresh" disabled={!ready} onClick={() => backupRef.current?.click()}>
              {t('backup.restore')}
            </Button>
            <input
              ref={backupRef}
              type="file"
              accept=".json,application/json"
              hidden
              data-testid="backup-file"
              onChange={e => {
                void restore(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </div>
          {backupError && (
            <p role="alert" className="tb-alert">
              {backupError}
            </p>
          )}
        </div>
      </Card>

      <Dialog
        open={pending !== null && !replace}
        onClose={() => setPending(null)}
        title={t('lang.installFromFile').replace('…', '')}
        actions={
          <>
            <Button onClick={() => setPending(null)}>{t('lang.naming.cancel')}</Button>
            <Button
              variant="primary"
              onClick={() => (code in prefs.packs ? setReplace(true) : install())}
            >
              {t('lang.naming.install')}
            </Button>
          </>
        }
      >
        <TextField
          label={t('settings.packCode')}
          value={pending?.code ?? ''}
          onChange={c => setPending(p => (p ? { ...p, code: c.slice(0, 3) } : p))}
          placeholder={t('lang.naming.placeholder')}
          hint={t('lang.naming.hint')}
        />
      </Dialog>

      <Dialog
        open={pending !== null && replace}
        onClose={() => setReplace(false)}
        title={t('lang.overwrite.title', { code })}
        actions={
          <>
            <Button onClick={() => setReplace(false)}>{t('lang.overwrite.back')}</Button>
            <Button variant="danger" onClick={install}>
              {t('lang.overwrite.confirm')}
            </Button>
          </>
        }
      >
        <p>{t('lang.overwrite.body')}</p>
      </Dialog>

      <Dialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title={t('lang.remove.title')}
        actions={
          <>
            <Button onClick={() => setRemoving(null)}>{t('lang.remove.cancel')}</Button>
            <Button
              variant="danger"
              onClick={() => {
                if (removing) actions.removePack(removing)
                setRemoving(null)
              }}
            >
              {t('lang.remove.confirm')}
            </Button>
          </>
        }
      >
        <p>{t('lang.removeBody', { code: removing ?? '' })}</p>
      </Dialog>
    </div>
  )
}
