import type { StorageError } from '../storage'
import { matchRange, splitMatch } from '@termbox/core/highlight'
import { ICONS, type IconName } from '@termbox/core/icons'
import type { Palette } from '@termbox/core/tokens'
import { useCallback, useState } from 'react'

export type Theme = Palette

export const RESULT_PAGE = 10    // results shown at first, and added by each "show more"


// ─── Types ────────────────────────────────────────────────────────────────────

export interface Prefs {
  dark: boolean
  setDark: (v: boolean) => void
  fontSize: number
  setFontSize: (v: number) => void
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useStoredPref<T>(key: string, defaultValue: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = localStorage.getItem(key)
      if (stored !== null) return JSON.parse(stored) as T
    } catch {}
    return defaultValue
  })
  const set = useCallback((v: T) => {
    setValue(v)
    try { localStorage.setItem(key, JSON.stringify(v)) } catch {}
  }, [key])
  return [value, set]
}

// ─── Utilities ────────────────────────────────────────────────────────────────

export function loadFromFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = e => resolve(e.target?.result as string)
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsText(file, 'utf-8')
  })
}

export async function loadFromUrl(url: string): Promise<string> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.text()
}

export function requestOriginPermission(url: string): Promise<boolean> {
  return new Promise(resolve => {
    try {
      if (!chrome.permissions?.request) { resolve(false); return }
      const origin = new URL(url).origin
      chrome.permissions.request({ origins: [`${origin}/*`] }, resolve)
    } catch { resolve(false) }
  })
}

export function hasOriginPermission(url: string): Promise<boolean> {
  return new Promise(resolve => {
    try {
      const origin = new URL(url).origin
      chrome.permissions.contains({ origins: [`${origin}/*`] }, resolve)
    } catch { resolve(false) }
  })
}


// ─── AboutView ────────────────────────────────────────────────────────────────

// The back button in the header of every screen except search.
export function BackButton({ onBack, label }: { onBack: () => void; label: string }) {
  return (
    <button type="button" onClick={onBack} title={label} aria-label={label}
      style={{
        background: 'rgba(255,255,255,0.16)', border: 'none', borderRadius: 8, color: '#fff', cursor: 'pointer',
        width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, flexShrink: 0,
      }}>
      <Icon name="chevronLeft" size={20} />
    </button>
  )
}

// Dark mode starts from the system setting until the person chooses.
export function prefersDark(): boolean {
  try { return window.matchMedia('(prefers-color-scheme: dark)').matches } catch { return false }
}

export function Icon({ name, size = 18, width = 2 }: { name: IconName; size?: number; width?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      {ICONS[name].map(d => <path key={d} d={d} />)}
    </svg>
  )
}

// Text with the part that matches the search marked.
export function Marked({ text, query, theme }: { text: string; query: string; theme: Theme }) {
  const { before, match, after } = splitMatch(text, matchRange(text, query))
  if (!match) return <>{text}</>
  return <>{before}<mark style={{ background: theme.mark, color: 'inherit', borderRadius: 3, padding: '0 1px' }}>{match}</mark>{after}</>
}


// What to tell the person when a save fails.
export function describeStorageError(t: (key: string) => string, err: StorageError): string {
  return t(err.quota ? 'sources.error.storageFull' : 'sources.error.saveFailed')
}
