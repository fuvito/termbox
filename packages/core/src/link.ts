// Glossary share links and the rules for downloading from them. Anyone can send
// a link, so everything here treats the address and the file as untrusted.

import { DEFAULT_GLOSSARIES } from './defaults'
import type { GlossarySource } from './types'

export const MAX_DOWNLOAD_BYTES = 5 * 1024 * 1024
export const DOWNLOAD_TIMEOUT_MS = 20_000

export type LinkProblem = 'import.error.invalidUrl' | 'import.error.tooLarge' | 'import.error.download' | 'import.error.notGlossary'

export class LinkError extends Error {
  constructor(readonly key: LinkProblem) {
    super(key)
  }
}

// Accepts only plain https addresses, and turns a GitHub file page into the file itself.
export function parseSourceUrl(input: string): URL {
  let url: URL
  try {
    url = new URL(input.trim())
  } catch {
    throw new LinkError('import.error.invalidUrl')
  }
  if (url.protocol !== 'https:' || url.username || url.password) throw new LinkError('import.error.invalidUrl')
  const page = url.hostname === 'github.com' && url.pathname.match(/^\/([^/]+)\/([^/]+)\/blob\/(.+)$/)
  if (page) return new URL(`https://raw.githubusercontent.com/${page[1]}/${page[2]}/${page[3]}`)
  return url
}

// A file name for the downloaded content: its extension decides how it is parsed.
export function sourceFileName(url: URL, content: string): string {
  let last = url.pathname.split('/').filter(Boolean).pop() ?? ''
  try {
    last = decodeURIComponent(last)
  } catch {}
  const base = last.replace(/\.(csv|json|txt)$/i, '')
  const isJson = content.replace(/^﻿/, '').trimStart().startsWith('{')
  return `${base}.${isJson ? 'json' : 'csv'}`
}

// Rejects web pages, which are what most wrong links return.
export function checkContent(content: string): void {
  if (content.replace(/^﻿/, '').trimStart().startsWith('<')) throw new LinkError('import.error.notGlossary')
}

export function buildShareLink(sourceUrl: string): string {
  return `termbox://import?url=${encodeURIComponent(parseSourceUrl(sourceUrl).href)}`
}

// Routers may decode a link's query more than once, which would cut an address
// at its first `&`. So the app reads the raw link first and passes the address
// on as hex, which no amount of decoding changes.
export function rewriteImportLink(link: string): string {
  const query = link.match(/^(?:termbox:\/\/\/?|exps?:\/\/[^?#]*\/--\/|\/)?import\/?\?([^#]*)/)?.[1]
  const value = query?.split('&').find(part => part.startsWith('url='))?.slice(4)
  if (value === undefined) return link
  let address = value
  try {
    address = decodeURIComponent(value)
  } catch {}
  return `/import?src=${Array.from(new TextEncoder().encode(address), b => b.toString(16).padStart(2, '0')).join('')}`
}

export function decodeLinkSource(hex: string): string {
  if (!/^(?:[0-9a-f]{2})*$/.test(hex)) return ''
  return new TextDecoder().decode(Uint8Array.from(hex.match(/../g) ?? [], pair => Number.parseInt(pair, 16)))
}

// Where the bundled glossaries are published; bundled sources carry no address of their own.
const BUNDLED_BASE = 'https://raw.githubusercontent.com/fuvito/termbox/main/samples/'

// The same file with or without `www.`, or given as a GitHub file page.
function addressKey(address: string): string | null {
  try {
    const url = parseSourceUrl(address)
    return `${url.hostname.replace(/^www\./, '')}${url.port && `:${url.port}`}${url.pathname}${url.search}`
  } catch {
    return null
  }
}

// The glossary a person already has for this address, if any.
export function findExistingSource(sources: GlossarySource[], address: string): GlossarySource | undefined {
  const wanted = addressKey(address)
  if (!wanted) return undefined
  const bundled = DEFAULT_GLOSSARIES.find(g => addressKey(BUNDLED_BASE + g.file) === wanted)
  return sources.find(s => s.url ? addressKey(s.url) === wanted : s.name === bundled?.name)
}
