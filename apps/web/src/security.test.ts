import { describe, expect, it } from 'vitest'
import { CONTENT_SECURITY_POLICY, cspForEmbed, cspForHeader, cspForPage, securityHeaders } from '../security'

describe('content security policy', () => {
  it('never allows inline code, eval or other sites’ scripts', () => {
    for (const policy of [cspForPage(), cspForHeader()]) {
      expect(policy).not.toContain('unsafe-inline')
      expect(policy).not.toContain('unsafe-eval')
      expect(policy).not.toMatch(/script-src[^;]*https?:/)
      expect(policy).not.toMatch(/script-src[^;]*\*/)
    }
  })
  it('starts from nothing allowed and lets scripts and styles come only from the app itself', () => {
    expect(CONTENT_SECURITY_POLICY['default-src']).toEqual(["'none'"])
    expect(CONTENT_SECURITY_POLICY['script-src']).toEqual(["'self'"])
    expect(CONTENT_SECURITY_POLICY['style-src']).toEqual(["'self'"])
    expect(CONTENT_SECURITY_POLICY['object-src']).toEqual(["'none'"])
    expect(CONTENT_SECURITY_POLICY['frame-src']).toEqual(["'none'"])
  })
  it('lets the network be used for https only (glossary downloads)', () => {
    expect(CONTENT_SECURITY_POLICY['connect-src']).toEqual(["'self'", 'https:'])
    expect(cspForPage()).not.toMatch(/connect-src[^;]*http:/)
  })
  it('keeps frame-ancestors out of the page rules (a meta tag ignores it) and in the header', () => {
    expect(cspForPage()).not.toContain('frame-ancestors')
    expect(cspForHeader()).toContain("frame-ancestors 'none'")
  })
  it('gives the host headers for the app and a no-cache rule for the service worker', () => {
    const rules = securityHeaders('/termbox/web/')
    const app = rules.find(r => r.source.startsWith('/termbox/web/:path'))
    expect(app?.headers.map(h => h.key)).toEqual(
      expect.arrayContaining(['Content-Security-Policy', 'X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy']),
    )
    expect(rules.find(r => r.source === '/termbox/web/sw.js')?.headers).toEqual([
      { key: 'Cache-Control', value: 'no-cache' },
      { key: 'Service-Worker-Allowed', value: '/termbox/web' },
    ])
  })

  it('lets only the embeddable page be framed, by any site, and keeps the app unframeable', () => {
    expect(cspForHeader()).toContain("frame-ancestors 'none'")
    expect(cspForEmbed()).toContain('frame-ancestors *')
    expect(cspForEmbed()).not.toContain("frame-ancestors 'none'")
    // and is otherwise as strict as the app
    expect(cspForEmbed().replace('frame-ancestors *', '')).toBe(cspForHeader().replace("frame-ancestors 'none'", ''))
  })
  it('keeps the app rule away from embed.html so the two policies never both apply', () => {
    const rules = securityHeaders('/termbox/web/')
    const appRule = rules.find(r => r.source.startsWith('/termbox/web/:path'))
    const embedRule = rules.find(r => r.source === '/termbox/web/embed.html')
    expect(embedRule?.headers.find(h => h.key === 'Content-Security-Policy')?.value).toContain('frame-ancestors *')
    // the pattern excludes exactly embed.html
    const pattern = new RegExp(`^${(appRule?.source ?? '').replace('/termbox/web/:path', '/termbox/web/')}$`)
    expect(pattern.test('/termbox/web/index.html')).toBe(true)
    expect(pattern.test('/termbox/web/assets/a.js')).toBe(true)
    expect(pattern.test('/termbox/web/embed.html')).toBe(false)
  })
})
