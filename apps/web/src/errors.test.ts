import { BUILTIN_STRINGS, createT } from '@termbox/core/i18n'
import { LinkError } from '@termbox/core/link'
import { describe, expect, it } from 'vitest'
import { describeImportError } from './errors'
import { WEB_STRINGS } from './strings'

const t = createT({ ...WEB_STRINGS, ...BUILTIN_STRINGS.en })

describe('describeImportError', () => {
  it('points a failed web download to Add from file', () => {
    expect(describeImportError(t, new LinkError('import.error.download'))).toContain('Add from file')
  })
  it('keeps the other link problems as they are', () => {
    expect(describeImportError(t, new LinkError('import.error.invalidUrl'))).toBe('Enter a valid https:// address.')
    expect(describeImportError(t, new LinkError('import.error.tooLarge'))).toContain('5 MB')
  })
  it('names the file when a file is not a glossary', () => {
    expect(describeImportError(t, new LinkError('import.error.notGlossary'), 'notes.csv')).toContain('notes.csv')
    expect(describeImportError(t, new LinkError('import.error.notGlossary'))).toBe('This link is not a CSV or JSON glossary.')
  })
  it('says something sensible for any other failure', () => {
    expect(describeImportError(t, new Error('boom'), 'a.csv')).toContain('a.csv')
    expect(describeImportError(t, new Error('boom'))).toBe('Could not download the file.')
  })

  it('says plainly when the storage is full, not that the file is unreadable', () => {
    const full = Object.assign(new Error('x'), { name: 'QuotaExceededError' })
    expect(describeImportError(t, full, 'a.csv')).toContain('no room left')
    expect(describeImportError(t, full)).toContain('no room left')
    const firefox = Object.assign(new Error('x'), { name: 'NS_ERROR_DOM_QUOTA_REACHED' })
    expect(describeImportError(t, firefox)).toContain('no room left')
  })
})
