import { checkContent, DOWNLOAD_TIMEOUT_MS, LinkError, MAX_DOWNLOAD_BYTES, parseSourceUrl, sourceFileName } from '@termbox/core/link'
import { fetch } from 'expo/fetch'

// Downloads a glossary file, stopping as soon as it breaks a limit.
export async function downloadGlossary(address: string): Promise<{ content: string; filename: string; url: string }> {
  const url = parseSourceUrl(address)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS)
  try {
    const response = await fetch(url.href, { signal: controller.signal, credentials: 'omit' })
    // a redirect must not leave https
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
    controller.abort()    // releases the connection if we stopped early
  }
}
