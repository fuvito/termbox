import type { GlossarySource } from '@termbox/core/types'
import { useState } from 'react'
import { Button, Card, EmptyState } from '../ui'
import type { PinActions } from '../useLibrary'
import { PinFlow } from './PinFlow'

// Shown instead of terms while a protected glossary is locked, with the way to unlock it.
export function LockedNotice({
  source,
  title,
  body,
  buttonLabel,
  pin,
}: {
  source: GlossarySource
  title: string
  body: string
  buttonLabel: string
  pin: PinActions
}) {
  const [open, setOpen] = useState(false)
  return (
    <Card>
      <EmptyState
        icon="lock"
        title={title}
        action={
          <Button variant="primary" icon="unlock" onClick={() => setOpen(true)}>
            {buttonLabel}
          </Button>
        }
      >
        {body}
      </EmptyState>
      {open && <PinFlow key={source.id} mode="unlock" source={source} pin={pin} onClose={() => setOpen(false)} />}
    </Card>
  )
}
