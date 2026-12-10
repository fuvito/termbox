// Browsers may delete a site's data when space is short, unless the site asks to keep it.
// Both calls are safe where the storage API does not exist.

export interface StorageStatus {
  persisted: boolean | null // null: the browser cannot say
  usedBytes: number | null
  quotaBytes: number | null
}

type StorageManagerLike = Partial<Pick<StorageManager, 'persist' | 'persisted' | 'estimate'>>

export async function requestPersistence(sm: StorageManagerLike | undefined): Promise<boolean> {
  if (!sm?.persist) return false
  try {
    return await sm.persist()
  } catch {
    return false
  }
}

export async function storageStatus(sm: StorageManagerLike | undefined): Promise<StorageStatus> {
  let persisted: boolean | null = null
  let usedBytes: number | null = null
  let quotaBytes: number | null = null
  try {
    if (sm?.persisted) persisted = await sm.persisted()
  } catch {}
  try {
    if (sm?.estimate) {
      const e = await sm.estimate()
      usedBytes = e.usage ?? null
      quotaBytes = e.quota ?? null
    }
  } catch {}
  return { persisted, usedBytes, quotaBytes }
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`
  return `${(n / (1024 * 1024 * 1024)).toFixed(1)} GB`
}
