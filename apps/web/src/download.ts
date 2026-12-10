import {
  DOWNLOAD_TIMEOUT_MS,
  LinkError,
  MAX_DOWNLOAD_BYTES,
  checkContent,
  parseSourceUrl,
  sourceFileName,
} from '@termbox/core/link'

type FetchLike = (url: string, init: { signal: AbortSignal; credentials: 'omit' }) => Promise<Response>

// Downloads a glossary file, stopping as soon as it breaks a limit (same rules as the iPhone app:
// https only, 5 MB, 20 seconds, no cookies, redirects must stay on https).
// A web page can only read files from sites that allow it (CORS); when a site does not, the browser
// reports a plain network error, so every failure here becomes "could not download".
export async function downloadGlossary(
  address: string,
  fetchFn: FetchLike = (u, i) => fetch(u, i),
): Promise<{ content: string; filename: string; url: string }> {
  const url = parseSourceUrl(address)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS)
  try {
    const response = await fetchFn(url.href, { signal: controller.signal, credentials: 'omit' })
    if (response.url) parseSourceUrl(response.url)
    if (!response.ok || !response.body) throw new LinkError('import.error.download')
    if (Number(response.headers.get('content-length')) > MAX_DOWNLOAD_BYTES) throw new LinkError('import.error.tooLarge')

    // the declared length can be missing or wrong, so count what actually arrives
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let content = ''
    let size = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > MAX_DOWNLOAD_BYTES) throw new LinkError('import.error.tooLarge')
      content += decoder.decode(value, { stream: true })
    }
    content += decoder.decode()
    checkContent(content)
    return { content, filename: sourceFileName(url, content), url: url.href }
  } catch (e) {
    if (e instanceof LinkError) throw e
    throw new LinkError('import.error.download')
  } finally {
    clearTimeout(timer)
    controller.abort() // releases the connection if we stopped early
  }
}
