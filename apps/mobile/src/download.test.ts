import { MAX_DOWNLOAD_BYTES } from '@termbox/core/link'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { downloadGlossary } from './download'

const request = vi.hoisted(() => vi.fn())
vi.mock('expo/fetch', () => ({ fetch: request }))

const respond = (body: BodyInit, init: ResponseInit & { url?: string } = {}) => {
  const response = new Response(body, init)
  Object.defineProperty(response, 'url', { value: init.url ?? 'https://x.test/a.csv' })
  request.mockResolvedValue(response)
}
const failsWith = (key: string, address = 'https://x.test/a.csv') =>
  expect(downloadGlossary(address)).rejects.toMatchObject({ key })

beforeEach(() => request.mockReset())

describe('downloadGlossary', () => {
  it('returns the content, a file name and the address', async () => {
    respond('term,definition\nÇay,中文')
    expect(await downloadGlossary('https://x.test/a.csv'))
      .toEqual({ content: 'term,definition\nÇay,中文', filename: 'a.csv', url: 'https://x.test/a.csv' })
  })

  it('never requests an address that is not https', async () => {
    await failsWith('import.error.invalidUrl', 'http://x.test/a.csv')
    expect(request).not.toHaveBeenCalled()
  })

  it('rejects a redirect away from https', async () => {
    respond('term,definition', { url: 'http://x.test/a.csv' })
    await failsWith('import.error.invalidUrl')
  })

  it('rejects a declared or actual size over the limit', async () => {
    respond('x', { headers: { 'content-length': String(MAX_DOWNLOAD_BYTES + 1) } })
    await failsWith('import.error.tooLarge')
    respond(new Uint8Array(MAX_DOWNLOAD_BYTES + 1))
    await failsWith('import.error.tooLarge')
  })

  it('reports failed requests and web pages', async () => {
    respond('missing', { status: 404 })
    await failsWith('import.error.download')
    request.mockRejectedValue(new Error('offline'))
    await failsWith('import.error.download')
    respond('<html></html>')
    await failsWith('import.error.notGlossary')
  })
})
