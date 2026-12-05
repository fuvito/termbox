import { rewriteImportLink } from '@termbox/core/link'

// Expo Router calls this with each incoming link before parsing it.
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  return rewriteImportLink(path)
}
