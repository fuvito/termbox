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
  countChange: () => void
  dismissReminder: () => void
}

const DEFAULTS: PrefsState = { theme: 'system', textSize: 'normal', locale: 'en', packs: {}, lastBackup: null, welcomeSeen: true, changes: 0, reminderDismissedAt: null, ready: false }

// Display and language choices: loaded once, applied to the page as they change, and saved.
// Needs a browser, so it is covered by the browser tests rather than unit tests.
export function usePrefs(): { prefs: PrefsState; actions: PrefsActions } {
  const [prefs, setPrefs] = useState<PrefsState>(DEFAULTS)
  const current = useRef(prefs)
  current.current = prefs

  useEffect(() => {
    let cancelled = false
    void Promise.all([store.getPrefs(), store.getLangPacks()]).then(([p, packs]) => {
      if (cancelled) return
      setPrefs({
        theme: p.theme ?? 'system',
        textSize: p.textSize ?? 'normal',
        locale: knownLocale(p.locale, packs),
        packs,
        lastBackup: p.lastBackup ?? null,
        welcomeSeen: p.welcomeSeen ?? false,
        changes: p.changesSinceBackup ?? 0,
        reminderDismissedAt: p.reminderDismissedAt ?? null,
        ready: true,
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
      setPrefs(p => ({ ...p, theme }))
      void store.setPrefs({ theme })
    }, []),
    setTextSize: useCallback(textSize => {
      setPrefs(p => ({ ...p, textSize }))
      void store.setPrefs({ textSize })
    }, []),
    setLocale: useCallback(locale => {
      setPrefs(p => ({ ...p, locale }))
      void store.setPrefs({ locale })
    }, []),
    installPack: useCallback((code, strings) => {
      const packs = withPack(current.current.packs, code, strings)
      setPrefs(p => ({ ...p, packs, locale: code }))
      void store.setLangPacks(packs)
      void store.setPrefs({ locale: code })
    }, []),
    removePack: useCallback(code => {
      const packs = withoutPack(current.current.packs, code)
      const locale = current.current.locale === code ? 'en' : current.current.locale
      setPrefs(p => ({ ...p, packs, locale }))
      void store.setLangPacks(packs)
      void store.setPrefs({ locale })
    }, []),
    setWelcomeSeen: useCallback(welcomeSeen => {
      setPrefs(p => ({ ...p, welcomeSeen }))
      void store.setPrefs({ welcomeSeen })
    }, []),
    markBackup: useCallback(() => {
      const lastBackup = new Date().toISOString()
      setPrefs(p => ({ ...p, lastBackup, changes: 0, reminderDismissedAt: null }))
      void store.setPrefs({ lastBackup, changesSinceBackup: 0, reminderDismissedAt: undefined })
    }, []),
    countChange: useCallback(() => {
      const changes = current.current.changes + 1
      current.current = { ...current.current, changes } // two quick changes must both count
      setPrefs(p => ({ ...p, changes }))
      void store.setPrefs({ changesSinceBackup: changes })
    }, []),
    dismissReminder: useCallback(() => {
      const reminderDismissedAt = new Date().toISOString()
      setPrefs(p => ({ ...p, reminderDismissedAt }))
      void store.setPrefs({ reminderDismissedAt })
    }, []),
  }
  return { prefs, actions }
}
