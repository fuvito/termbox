import { describe, expect, it } from 'vitest'
import { SUGGESTION_EMAIL, suggestionLink } from './suggestion'

describe('suggestionLink', () => {
  const url = new URL(suggestionLink('1.2.3'))
  it('writes to the TermBox address', () => {
    expect(url.protocol).toBe('mailto:')
    expect(url.pathname).toBe(SUGGESTION_EMAIL)
    expect(SUGGESTION_EMAIL).toBe('termbox365@gmail.com')
  })
  it('has a subject and a body that mentions the version, and nothing about the person', () => {
    expect(url.searchParams.get('subject')).toBe('TermBox on the web: suggestion')
    const body = url.searchParams.get('body') ?? ''
    expect(body).toContain('TermBox on the web 1.2.3')
    expect(body).not.toMatch(/glossar(y|ies) (named|called)|navigator|userAgent/i)
  })
  it('keeps line breaks and special characters intact', () => {
    expect(suggestionLink('1.0.0')).not.toContain('\n')
    expect(url.searchParams.get('body')).toContain('\n')
  })
})
