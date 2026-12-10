import { useEffect, useState } from 'react'

// Making the app work offline and be installable. Only runs in the built app (the dev server has no
// service worker), and only where the browser supports it.

const HOUR = 60 * 60 * 1000

// Registers the service worker. `onUpdate` is called with a function that switches to the new
// version when a newer one has been downloaded; the page reloads by itself afterwards.
export function registerServiceWorker(onUpdate: (apply: () => void) => void): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const base = import.meta.env.BASE_URL
  // without the trailing slash, so the app is also covered when opened as /termbox/web
  const scope = base.replace(/\/$/, '')
  let applying = false

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (applying) window.location.reload()
  })

  navigator.serviceWorker
    .register(`${base}sw.js`, { scope })
    .then(registration => {
      const offer = () => {
        const waiting = registration.waiting
        // a waiting worker with no current one is the very first install: nothing to switch from
        if (!waiting || !navigator.serviceWorker.controller) return
        onUpdate(() => {
          applying = true
          waiting.postMessage('SKIP_WAITING')
        })
      }
      offer()
      registration.addEventListener('updatefound', () => {
        const next = registration.installing
        next?.addEventListener('statechange', () => {
          if (next.state === 'installed') offer()
        })
      })
      // look for a newer version when the page comes back to the front, and once an hour
      const check = () => void registration.update().catch(() => undefined)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check()
      })
      setInterval(check, HOUR)
    })
    .catch(() => undefined) // the app still works online without it
}

// The function that switches to a waiting new version, or null when there is none.
export function useAppUpdate(): (() => void) | null {
  const [apply, setApply] = useState<(() => void) | null>(null)
  useEffect(() => {
    registerServiceWorker(fn => setApply(() => fn))
  }, [])
  return apply
}

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export type InstallState = {
  installed: boolean // running as an installed app right now
  canInstall: boolean // the browser offers an install prompt
  install: () => Promise<void>
}

// Install as an app: Chrome and Edge offer a prompt; Safari has Share, then Add to Home Screen.
export function useInstall(): InstallState {
  const [event, setEvent] = useState<InstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(
    () => window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true,
  )
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setEvent(e as InstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setEvent(null)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])
  return {
    installed,
    canInstall: event !== null,
    install: async () => {
      if (!event) return
      await event.prompt()
      await event.userChoice
      setEvent(null)
    },
  }
}
