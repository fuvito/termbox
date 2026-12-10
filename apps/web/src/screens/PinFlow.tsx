import { newPinProblem } from '@termbox/core/secure'
import type { GlossarySource } from '@termbox/core/types'
import { type FormEvent, useId, useState } from 'react'
import { useT } from '../i18n'
import { newRecoveryKey } from '../protection'
import { Button, Dialog, TextField, useToast } from '../ui'
import type { PinActions } from '../useLibrary'

type Step = 'pin' | 'recovery' | 'forgot' | 'newPin'

// The PIN dialogs for one glossary. mode "set": choose a PIN, then save the recovery key (shown once).
// mode "unlock": enter the PIN, or "Forgot PIN?": recovery key, then a new PIN.
// Opened with a different glossary or mode, it starts again from the first step (give it a key).
export function PinFlow({
  mode,
  source,
  pin,
  onClose,
}: {
  mode: 'set' | 'unlock'
  source: GlossarySource
  pin: PinActions
  onClose: () => void
}) {
  const t = useT()
  const toast = useToast()
  const formId = useId()
  const [step, setStep] = useState<Step>('pin')
  const [value, setValue] = useState('')
  const [confirm, setConfirm] = useState('')
  const [recoveryKey, setRecoveryKey] = useState('')
  const [issued] = useState(newRecoveryKey) // the key shown in "set" mode, made once per dialog
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function run(work: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await work()
    } catch {
      setError(t(mode === 'set' ? 'pin.error.failedSetNewPin' : 'pin.error.unlockFailed'))
    } finally {
      setBusy(false)
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    if (step === 'pin' && mode === 'set') {
      const problem = newPinProblem(value, confirm)
      if (problem) return setError(t(problem))
      setError(null)
      return setStep('recovery')
    }
    if (step === 'recovery') {
      if (!saved) return
      return void run(async () => {
        await pin.add(source.id, value, issued)
        toast(t('pin.protected', { name: source.name }))
        onClose()
      })
    }
    if (step === 'pin') {
      return void run(async () => {
        if (await pin.unlock(source.id, value)) {
          toast(t('pin.unlocked', { name: source.name }))
          onClose()
        } else setError(t('pin.error.incorrect'))
      })
    }
    if (step === 'forgot') {
      if (!recoveryKey.trim()) return setError(t('pin.error.enterRecovery'))
      return void run(async () => {
        if (await pin.checkRecovery(source.id, recoveryKey)) {
          setValue('')
          setConfirm('')
          setStep('newPin')
        } else setError(t('pin.error.invalidRecovery'))
      })
    }
    const problem = newPinProblem(value, confirm)
    if (problem) return setError(t(problem))
    return void run(async () => {
      await pin.resetPin(source.id, recoveryKey, value)
      toast(t('pin.unlocked', { name: source.name }))
      onClose()
    })
  }

  const title =
    mode === 'set'
      ? step === 'recovery'
        ? t('pin.setup.showRecovery.title')
        : t('pin.setup.title')
      : step === 'forgot'
        ? t('pin.forgot.title')
        : step === 'newPin'
          ? t('pin.newPin.title')
          : t('pin.unlock.title')

  const submitLabel =
    mode === 'set'
      ? step === 'recovery'
        ? busy
          ? t('pin.setup.finishing')
          : t('pin.setup.finish')
        : t('pin.setup.next')
      : step === 'forgot'
        ? busy
          ? t('pin.forgot.submitting')
          : t('pin.forgot.submit')
        : step === 'newPin'
          ? busy
            ? t('pin.newPin.submitting')
            : t('pin.newPin.submit')
          : busy
            ? t('pin.unlock.submitting')
            : t('pin.unlock.submit')

  const back = () => {
    setError(null)
    if (step === 'recovery') setStep('pin')
    else if (step === 'forgot') setStep('pin')
    else onClose()
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={title}
      actions={
        <>
          <Button onClick={back} disabled={busy}>
            {step === 'pin' || step === 'newPin' ? t('pin.cancel') : t('pin.back')}
          </Button>
          <Button variant="primary" type="submit" form={formId} disabled={busy || (step === 'recovery' && !saved)}>
            {submitLabel}
          </Button>
        </>
      }
    >
      <form id={formId} className="tb-stack" onSubmit={submit}>
        <p className="tb-small tb-muted">{source.name}</p>

        {step === 'recovery' && (
          <>
            <p>{t('pin.setup.showRecovery.body')}</p>
            <p className="tb-recovery" data-testid="recovery-key">
              {issued}
            </p>
            <label className="tb-check">
              <input type="checkbox" checked={saved} onChange={e => setSaved(e.target.checked)} />
              <span>{t('pin.setup.showRecovery.confirm')}</span>
            </label>
          </>
        )}

        {step === 'pin' && mode === 'set' && <p className="tb-small tb-muted">{t('pin.hint')}</p>}

        {step === 'pin' && (
          <>
            <TextField
              label={mode === 'set' ? t('pin.setup.pinPlaceholder') : t('pin.unlock.pinPlaceholder')}
              type="password"
              value={value}
              onChange={setValue}
              required
            />
            {mode === 'set' && (
              <TextField label={t('pin.setup.confirmPlaceholder')} type="password" value={confirm} onChange={setConfirm} required />
            )}
            {mode === 'unlock' && (
              <div>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setError(null)
                    setStep('forgot')
                  }}
                >
                  {t('pin.unlock.forgotPin')}
                </Button>
              </div>
            )}
          </>
        )}

        {step === 'forgot' && (
          <TextField label={t('pin.forgot.title')} value={recoveryKey} onChange={setRecoveryKey} placeholder={t('pin.forgot.placeholder')} required />
        )}

        {step === 'newPin' && (
          <>
            <TextField label={t('pin.newPin.pinPlaceholder')} type="password" value={value} onChange={setValue} required />
            <TextField label={t('pin.newPin.confirmPlaceholder')} type="password" value={confirm} onChange={setConfirm} required />
          </>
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
