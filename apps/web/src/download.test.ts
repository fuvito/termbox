import { MAX_DOWNLOAD_BYTES } from '@termbox/core/link'
import { describe, expect, it, vi } from 'vitest'
import { downloadGlossary } from './download'

const respond = (body: BodyInit | null, init: ResponseInit & { url?: string } = {}) => {
  const res = new Response(body, init)
  if (init.url) Object.defineProperty(res, 'url', { value: init.url })
  return vi.fn(async () => res)
}

describe('downloadGlossary', () => {
  it('downloads a CSV and names it after the address', async () => {
    const f = respond('term,definition\nA,B\n', { status: 200 })
    const r = await downloadGlossary('https://example.com/files/my-terms.csv', f)
    expect(r.content).toContain('A,B')
    expect(r.filename).toBe('my-terms.csv')
    expect(r.url).toBe('https://example.com/files/my-terms.csv')
  })
  it('turns a GitHub file page into the file itself', async () => {
    const f = respond('term,definition\nA,B\n')
    const r = await downloadGlossary('https://github.com/me/repo/blob/main/x.csv', f)
    expect(r.url).toBe('https://raw.githubusercontent.com/me/repo/main/x.csv')
  })
  it('recognises JSON content', async () => {
    const r = await downloadGlossary('https://example.com/pack', respond('{"terms":[]}'))
    expect(r.filename).toBe('pack.json')
  })
  it('sends no cookies', async () => {
    const f = respond('term,definition\nA,B\n')
    await downloadGlossary('https://example.com/x.csv', f)
    expect(f).toHaveBeenCalledWith('https://example.com/x.csv', expect.objectContaining({ credentials: 'omit' }))
  })
  it('refuses addresses that are not plain https', async () => {
    for (const bad of ['http://example.com/x.csv', 'ftp://x/y', 'not a url', 'https://user:pw@example.com/x.csv', '']) {
      await expect(downloadGlossary(bad, respond('x'))).rejects.toMatchObject({ key: 'import.error.invalidUrl' })
    }
  })
  it('refuses a redirect that leaves https', async () => {
    const f = respond('x', { url: 'http://example.com/x.csv' })
    await expect(downloadGlossary('https://example.com/x.csv', f)).rejects.toMatchObject({ key: 'import.error.invalidUrl' })
  })
  it('reports a failed or empty download', async () => {
    await expect(downloadGlossary('https://example.com/x.csv', respond('no', { status: 404 }))).rejects.toMatchObject({ key: 'import.error.download' })
    await expect(downloadGlossary('https://example.com/x.csv', respond(null, { status: 200 }))).rejects.toMatchObject({ key: 'import.error.download' })
  })
  it('reports a network or cross-site refusal as a failed download', async () => {
    const f = vi.fn(async () => { throw new TypeError('Failed to fetch') })
    await expect(downloadGlossary('https://example.com/x.csv', f)).rejects.toMatchObject({ key: 'import.error.download' })
  })
  it('rejects a web page', async () => {
    await expect(downloadGlossary('https://example.com/x', respond('<html></html>'))).rejects.toMatchObject({ key: 'import.error.notGlossary' })
  })
  it('stops at 5 MB, by the declared size or by what arrives', async () => {
    const declared = respond('x', { headers: { 'content-length': String(MAX_DOWNLOAD_BYTES + 1) } })
    await expect(downloadGlossary('https://example.com/x.csv', declared)).rejects.toMatchObject({ key: 'import.error.tooLarge' })
    const arriving = respond(new Uint8Array(MAX_DOWNLOAD_BYTES + 1))
    await expect(downloadGlossary('https://example.com/x.csv', arriving)).rejects.toMatchObject({ key: 'import.error.tooLarge' })
  })
})
