import { describe, expect, it } from 'vitest'
import { BackupError, backupFileName, createBackup, mergeBackup, parseBackup } from './backup'
import type { GlossarySource, TermEntry } from './types'

const source = (id: string, name: string, secured = false): GlossarySource => ({
  id, name, type: 'file', url: null, termCount: 1, lastLoaded: '2026-01-01T00:00:00.000Z', autoRefresh: false, secured, author: 'Jo', authorUrl: null,
})
const term = (id: string): TermEntry => ({
  id: `${id}_0`, term: 'API', fullForm: null, definition: 'Türkçe 中文', domain: null, sourceReference: null, aliases: ['a'], sourceId: id,
})
const blob = { iv: 'aa', ct: 'bb' }
const secure = (id: string) => ({
  [id]: { blob, meta: { sourceId: id, pinSalt: 's', pinEncDek: blob, recoverySalt: 'r', recoveryEncDek: blob, recoveryKeyHash: 'h' } },
})
const library = {
  sources: [source('a', 'Alpha'), source('b', 'Beta', true)],
  terms: { a: [term('a')] },
  secure: secure('b'),
}

describe('backup', () => {
  it('round-trips plain and protected glossaries', () => {
    expect(parseBackup(createBackup(library))).toEqual(library)
  })

  it('names the file by date', () => {
    expect(backupFileName(new Date('2026-12-05T10:00:00Z'))).toBe('termbox-backup-2026-12-05.json')
  })

  it('rejects anything that is not a backup', () => {
    const wrong = [
      'nope', '[]', '{}', JSON.stringify({ format: 'x', version: 1, sources: [] }),
      JSON.stringify({ format: 'termbox-backup', version: 2, sources: [] }),
      JSON.stringify({ format: 'termbox-backup', version: 1, sources: [{ id: 'a', name: 'A' }] }),    // no terms
      JSON.stringify({ format: 'termbox-backup', version: 1, sources: [{ id: 'a', name: 'A', secured: true }] }),    // no secure data
      JSON.stringify({ format: 'termbox-backup', version: 1, sources: [{ id: 'a', name: 'A' }], terms: { a: [{ term: 1 }] } }),
    ]
    for (const content of wrong) expect(() => parseBackup(content), content).toThrow(BackupError)
  })

  it('drops unknown fields and fixes the term count', () => {
    const odd = JSON.parse(createBackup(library))
    odd.sources[0].termCount = 99
    odd.sources[0].extra = 'x'
    odd.terms.a[0].sourceId = 'zzz'
    const parsed = parseBackup(JSON.stringify(odd))
    expect(parsed.sources[0].termCount).toBe(1)
    expect(parsed.sources[0]).not.toHaveProperty('extra')
    expect(parsed.terms.a[0].sourceId).toBe('a')
  })
})

describe('mergeBackup', () => {
  it('adds only what is missing and leaves the rest alone', () => {
    const current = { sources: [source('a', 'Alpha')], terms: { a: [term('a')] }, secure: {} }
    const { library: merged, added, skipped } = mergeBackup(current, library)
    expect({ added, skipped }).toEqual({ added: 1, skipped: 1 })
    expect(merged.sources.map(s => s.id)).toEqual(['a', 'b'])
    expect(merged.secure).toEqual(secure('b'))
  })

  it('skips a glossary of the same name and size under another id', () => {
    const current = { sources: [source('x', 'Alpha')], terms: { x: [term('x')] }, secure: {} }
    expect(mergeBackup(current, library).skipped).toBe(1)
  })

  it('keeps names unique', () => {
    const current = { sources: [source('x', 'Beta')], terms: { x: [term('x'), term('x')] }, secure: {} }
    current.sources[0].termCount = 2
    const names = mergeBackup(current, library).library.sources.map(s => s.name)
    expect(names).toEqual(['Beta', 'Alpha', 'Beta - 2'])
  })
})
