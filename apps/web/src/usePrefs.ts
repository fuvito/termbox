import { DEFAULT_IDLE_LOCK } from '@termbox/core/idle'
import { useCallback, useEffect, useRef, useState } from 'react'
import { applyTextSize, knownLocale, resolveTheme, type TextSize, type ThemePref, withoutPack, withPack } from './settings'
import { store } from './storage/browser'
import type { LangPacks } from './storage/store'
import { applyTheme, systemTheme } from './theme'

export interface PrefsState {
  theme: ThemePref
  textSize: TextSize
  locale: string
  packs: LangPacks
  lastBackup: string | null
  welcomeSeen: boolean
  autoLock: number // minutes without use before protected glossaries lock; -1 never
  copyOnOpen: boolean // opening a result also copies its definition
  changes: number // edits since the last backup
  reminderDismissedAt: string | null
  ready: boolean // the saved choices have been read
}

export interface PrefsActions {
  setTheme: (theme: ThemePref) => void
  setTextSize: (size: TextSize) => void
  setLocale: (locale: string) => void
  installPack: (code: string, strings: Record<string, string>) => void
  removePack: (code: string) => void
  markBackup: () => void
  setWelcomeSeen: (seen: boolean) => void
  setCopyOnOpen: (on: boolean) => void
  setAutoLock: (minutes: number) => void
  countChange: () => void
  dismissReminder: () => void
}

const DEFAULTS: PrefsState = { theme: 'system', textSize: 'normal', locale: 'en', packs: {}, lastBackup: null, welcomeSeen: true, copyOnOpen: true, autoLock: DEFAULT_IDLE_LOCK, changes: 0, reminderDismissedAt: null, ready: false }

// Display and language choices: loaded once, applied to the page as they change, and saved.
// Needs a browser, so it is covered by the browser tests rather than unit tests.
export function usePrefs(): { prefs: PrefsState; actions: PrefsActions } {
  const [prefs, setPrefs] = useState<PrefsState>(DEFAULTS)
  const current = useRef(prefs)
  current.current = prefs
  // What the person changed before the saved choices finished loading. The load must not overwrite it.
  const chosen = useRef(new Set<keyof PrefsState>())
  const change = useCallback((update: (p: PrefsState) => PrefsState) => {
    setPrefs(p => {
      const next = update(p)
      for (const k of Object.keys(next) as (keyof PrefsState)[]) if (next[k] !== p[k]) chosen.current.add(k)
      return next
    })
  }, [])

  useEffect(() => {
    let cancelled = false
    void Promise.all([store.getPrefs(), store.getLangPacks()]).then(([p, packs]) => {
      if (cancelled) return
      const loaded: PrefsState = {
        theme: p.theme ?? 'system',
        textSize: p.textSize ?? 'normal',
        locale: knownLocale(p.locale, packs),
        packs,
        lastBackup: p.lastBackup ?? null,
        welcomeSeen: p.welcomeSeen ?? false,
        copyOnOpen: p.copyOnOpen ?? true,
        autoLock: p.autoLock ?? DEFAULT_IDLE_LOCK,
        changes: p.changesSinceBackup ?? 0,
        reminderDismissedAt: p.reminderDismissedAt ?? null,
        ready: true,
      }
      setPrefs(now => {
        const merged: Record<string, unknown> = { ...loaded }
        for (const k of chosen.current) if (k !== 'ready') merged[k] = now[k]
        return merged as unknown as PrefsState
      })
    })
    return () => {
      cancelled = true
    }
  }, [])

  // "System" follows the computer, including when it switches between light and dark.
  useEffect(() => {
    const query = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null
    const apply = () => applyTheme(resolveTheme(prefs.theme, query?.matches ?? systemTheme() === 'dark'))
    apply()
    query?.addEventListener('change', apply)
    return () => query?.removeEventListener('change', apply)
  }, [prefs.theme])
  useEffect(() => applyTextSize(prefs.textSize), [prefs.textSize])
  useEffect(() => {
    document.documentElement.lang = /^[a-z]{2}$/.test(prefs.locale) ? prefs.locale : 'en'
  }, [prefs.locale])

  const actions: PrefsActions = {
    setTheme: useCallback(theme => {
      change(p => ({ ...p, theme }))
      void store.setPrefs({ theme })
    }, [change]),
    setTextSize: useCallback(textSize => {
      change(p => ({ ...p, textSize }))
      void store.setPrefs({ textSize })
    }, [change]),
    setLocale: useCallback(locale => {
      change(p => ({ ...p, locale }))
      void store.setPrefs({ locale })
    }, [change]),
    installPack: useCallback((code, strings) => {
      const packs = withPack(current.current.packs, code, strings)
      change(p => ({ ...p, packs, locale: code }))
      void store.setLangPacks(packs)
      void store.setPrefs({ locale: code })
    }, [change]),
    removePack: useCallback(code => {
      const packs = withoutPack(current.current.packs, code)
      const locale = current.current.locale === code ? 'en' : current.current.locale
      change(p => ({ ...p, packs, locale }))
      void store.setLangPacks(packs)
      void store.setPrefs({ locale })
    }, [change]),
    setWelcomeSeen: useCallback(welcomeSeen => {
      change(p => ({ ...p, welcomeSeen }))
      void store.setPrefs({ welcomeSeen })
    }, [change]),
    setCopyOnOpen: useCallback(copyOnOpen => {
      change(p => ({ ...p, copyOnOpen }))
      void store.setPrefs({ copyOnOpen })
    }, [change]),
    setAutoLock: useCallback(autoLock => {
      change(p => ({ ...p, autoLock }))
      void store.setPrefs({ autoLock })
    }, [change]),
    markBackup: useCallback(() => {
      const lastBackup = new Date().toISOString()
      change(p => ({ ...p, lastBackup, changes: 0, reminderDismissedAt: null }))
      void store.setPrefs({ lastBackup, changesSinceBackup: 0, reminderDismissedAt: undefined })
    }, [change]),
    countChange: useCallback(() => {
      const changes = current.current.changes + 1
      current.current = { ...current.current, changes } // two quick changes must both count
      change(p => ({ ...p, changes }))
      void store.setPrefs({ changesSinceBackup: changes })
    }, [change]),
    dismissReminder: useCallback(() => {
      const reminderDismissedAt = new Date().toISOString()
      change(p => ({ ...p, reminderDismissedAt }))
      void store.setPrefs({ reminderDismissedAt })
    }, [change]),
  }
  return { prefs, actions }
}
