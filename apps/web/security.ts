// The security rules for the built web app. One place, used twice:
//  - the build puts the policy into the page itself (a <meta> tag), so it applies wherever the files
//    are served from;
//  - the build also writes dist/headers.json, the same rules as real HTTP headers for the host to
//    send (see docs/WEB-TASKLIST.md, section 9). Headers can do two things a <meta> tag cannot:
//    `frame-ancestors` and a no-cache rule for sw.js.
//
// Why each rule is what it is:
//  - script-src 'self': only the app's own script. No inline scripts and no eval, so text from a
//    glossary file can never run as code even if some part of the page had a flaw.
//  - connect-src 'self' https:: the app talks to the network in one case only, when the person adds a
//    glossary from a web address (it must be https). That address is theirs to choose, so any https
//    site is allowed here, and nothing else.
//  - frame-ancestors 'none': other sites cannot put the app in a frame. Only the embeddable search
//    (embed.html, docs/WEB-TASKLIST.md section 11) may be framed, by any site, because that is its purpose.
//    It is a separate page so these rules can differ by path.

export const CONTENT_SECURITY_POLICY: Record<string, string[]> = {
  'default-src': ["'none'"],
  'script-src': ["'self'"],
  'style-src': ["'self'"],
  'font-src': ["'self'"],
  'img-src': ["'self'", 'data:'],
  'connect-src': ["'self'", 'https:'],
  'manifest-src': ["'self'"],
  'worker-src': ["'self'"],
  'object-src': ["'none'"],
  'base-uri': ["'self'"],
  'form-action': ["'self'"],
  'frame-src': ["'none'"],
}

// Rules that only work as a real header (a <meta> tag ignores them).
const HEADER_ONLY = { 'frame-ancestors': ["'none'"] }
const EMBED_HEADER_ONLY = { 'frame-ancestors': ['*'] }

const render = (policy: Record<string, string[]>) =>
  Object.entries(policy)
    .map(([name, values]) => `${name} ${values.join(' ')}`)
    .join('; ')

export const cspForPage = (): string => render(CONTENT_SECURITY_POLICY)
export const cspForHeader = (): string => render({ ...CONTENT_SECURITY_POLICY, ...HEADER_ONLY })
export const cspForEmbed = (): string => render({ ...CONTENT_SECURITY_POLICY, ...EMBED_HEADER_ONLY })

const COMMON = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
]

// Header rules in Next.js form. The app's rule leaves out embed.html (a path with a negative
// lookahead), because two Content-Security-Policy headers would both apply and the stricter
// frame-ancestors would win.
export function securityHeaders(base: string): { source: string; headers: { key: string; value: string }[] }[] {
  return [
    {
      source: `${base}:path((?!embed\\.html$).*)`,
      headers: [{ key: 'Content-Security-Policy', value: cspForHeader() }, ...COMMON],
    },
    {
      source: `${base}embed.html`,
      headers: [{ key: 'Content-Security-Policy', value: cspForEmbed() }, ...COMMON],
    },
    {
      source: `${base}sw.js`,
      headers: [
        // The service worker must be re-checked every time, or a new version is not noticed.
        { key: 'Cache-Control', value: 'no-cache' },
        // The page can be opened as /termbox/web and as /termbox/web/ (a host may remove the slash),
        // so the worker covers both. A worker may only cover its own folder unless the host says more.
        { key: 'Service-Worker-Allowed', value: base.replace(/\/$/, '') },
      ],
    },
  ]
}
