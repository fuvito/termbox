import { generateDekHex } from '@termbox/core/crypto'
import type { GlossarySource, TermEntry } from '@termbox/core/types'
import { BackupError } from '@termbox/core/backup'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { looksLikeBackup, makeBackup, restoreFromBackup } from './backup'
import { getSecureBlob, getSecureTerms, getSources, getTerms, setSecureMeta, setSecureTerms, setSources, setTerms } from './storage'

function makeArea(failAfter = Infinity) {
  const store: Record<string, unknown> = {}
  let writes = 0
  return {
    get(key: string, cb: (r: Record<string, unknown>) => void) { cb({ [key]: store[key] }) },
    set(items: Record<string, unknown>, cb: () => void) {
      const g = globalThis as unknown as { chrome: { runtime?: { lastError?: { message: string } } } }
      if (++writes > failAfter) { g.chrome.runtime = { lastError: { message: 'QUOTA_BYTES quota exceeded' } }; try { cb() } finally { g.chrome.runtime = {} }; return }
      Object.assign(store, items); cb()
    },
    remove(key: string, cb: () => void) { delete store[key]; cb() },
    store,
  }
}
const install = (local = makeArea()) => { vi.stubGlobal('chrome', { storage: { local, session: makeArea() }, runtime: {} }); return local }

const src = (id: string, name: string, extra: Partial<GlossarySource> = {}): GlossarySource => ({ id, name, type: 'file', url: null, termCount: 1, lastLoaded: '2026-12-10T00:00:00.000Z', autoRefresh: false, secured: false, author: null, authorUrl: null, ...extra })
const term = (sourceId: string, t: string): TermEntry => ({ id: `${sourceId}_0`, term: t, fullForm: null, definition: `${t} def`, domain: null, sourceReference: null, aliases: [], sourceId })

beforeEach(() => { install() })

describe('backup of the extension library', () => {
  it('holds every glossary with its terms and is recognised as a backup', async () => {
    await setSources([src('a', 'Alpha'), src('b', 'Beta')])
    await setTerms('a', [term('a', 'API')])
    await setTerms('b', [term('b', 'CPU')])
    const { filename, text } = await makeBackup(new Date('2026-12-10T12:00:00Z'))
    expect(filename).toBe('termbox-backup-2026-12-10.json')
    expect(looksLikeBackup(text)).toBe(true)
    expect(looksLikeBackup('term,definition\nA,B')).toBe(false)
    expect(looksLikeBackup('{ nope')).toBe(false)
    expect(looksLikeBackup('{"format":"other"}')).toBe(false)
  })

  it('restores what was deleted, and changes nothing that is already there', async () => {
    await setSources([src('a', 'Alpha'), src('b', 'Beta')])
    await setTerms('a', [term('a', 'API')])
    await setTerms('b', [term('b', 'CPU')])
    const { text } = await makeBackup()
    await setSources([src('a', 'Alpha')])
    await setTerms('a', [term('a', 'EDITED')])
    const result = await restoreFromBackup(text)
    expect(result).toEqual({ added: 1, skipped: 1 })
    expect((await getSources()).map(s => s.name)).toEqual(['Alpha', 'Beta'])
    expect((await getTerms('b')).map(t => t.term)).toEqual(['CPU'])
    expect((await getTerms('a')).map(t => t.term)).toEqual(['EDITED'])
  })

  it('keeps a protected glossary encrypted: no readable terms in the file, and it opens with the same key afterwards', async () => {
    const dek = await generateDekHex()
    await setSources([src('p', 'Private', { secured: true })])
    await setSecureMeta({ sourceId: 'p', pinSalt: 's', pinEncDek: { iv: 'a', ct: 'b' }, recoverySalt: 'r', recoveryEncDek: { iv: 'c', ct: 'd' }, recoveryKeyHash: 'h' })
    await setSecureTerms('p', [term('p', 'SECRET')], dek)
    const { text } = await makeBackup()
    expect(text).not.toContain('SECRET')
    await setSources([])
    const result = await restoreFromBackup(text)
    expect(result.added).toBe(1)
    expect(await getSecureBlob('p')).not.toBeNull()
    expect((await getSecureTerms('p', dek)).map(t => t.term)).toEqual(['SECRET'])
  })

  it('refuses a file that is not a backup', async () => {
    await expect(restoreFromBackup('{"hello":1}')).rejects.toBeInstanceOf(BackupError)
  })

  it('leaves nothing half-written when the storage is full', async () => {
    await setSources([src('a', 'Alpha')])
    await setTerms('a', [term('a', 'API')])
    const { text } = await makeBackup()
    const full = makeArea(2) // the terms fit, the list of glossaries does not
    install(full)
    await setSources([])  // first write allowed; the restore's terms are the second
    await expect(restoreFromBackup(text)).rejects.toThrow()
    expect(full.store.termbox_terms_a).toBeUndefined()
  })
})
