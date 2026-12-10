import { describe, expect, it } from 'vitest'
import { CONTENT_SECURITY_POLICY, cspForHeader, cspForPage, securityHeaders } from '../security'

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
    const app = rules.find(r => r.source === '/termbox/web/:path*')
    expect(app?.headers.map(h => h.key)).toEqual(
      expect.arrayContaining(['Content-Security-Policy', 'X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy']),
    )
    expect(rules.find(r => r.source === '/termbox/web/sw.js')?.headers).toEqual([
      { key: 'Cache-Control', value: 'no-cache' },
      { key: 'Service-Worker-Allowed', value: '/termbox/web' },
    ])
  })
})
