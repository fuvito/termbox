// The smallest storage the app needs: named values, saved and read as a whole.
// The web app uses IndexedDB for glossaries and sessionStorage for the unlocked-PIN session;
// tests use the in-memory version. The functions in store.ts do not know which one they have.

export interface KeyValueStore {
  get<T>(key: string): Promise<T | undefined>
  set(key: string, value: unknown): Promise<void>
  remove(key: string): Promise<void>
  keys(): Promise<string[]>
}

export function memoryKv(): KeyValueStore {
  const data = new Map<string, unknown>()
  return {
    async get<T>(key: string) {
      return data.has(key) ? (structuredClone(data.get(key)) as T) : undefined
    },
    async set(key, value) {
      data.set(key, structuredClone(value))
    },
    async remove(key) {
      data.delete(key)
    },
    async keys() {
      return [...data.keys()]
    },
  }
}

// True when the browser refused to save because there is no space left.
export function isQuotaError(e: unknown): boolean {
  return (
    typeof e === 'object' &&
    e !== null &&
    'name' in e &&
    (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED')
  )
}

// IndexedDB. The database has its own name, so it cannot collide with other pages on the same
// origin (fuatyazar.com), which share localStorage and any other database.
export function idbKv(dbName = 'termbox-web', storeName = 'kv'): KeyValueStore {
  let opened: Promise<IDBDatabase> | null = null
  const open = () => {
    opened ??= new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open(dbName, 1)
      req.onupgradeneeded = () => req.result.createObjectStore(storeName)
      req.onsuccess = () => {
        const db = req.result
        // Another tab, a newer version of the app or the browser's "clear data" wants to delete or upgrade
        // the database: let go of it (it would wait for this connection otherwise) and reopen on next use.
        const release = () => {
          db.close()
          opened = null
        }
        db.onversionchange = release
        db.onclose = () => {
          opened = null
        }
        resolve(db)
      }
      req.onerror = () => {
        opened = null // a later call may try again
        reject(req.error)
      }
    })
    return opened
  }
  async function run<R>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<R>): Promise<R> {
    const db = await open()
    return new Promise<R>((resolve, reject) => {
      const tx = db.transaction(storeName, mode)
      const req = work(tx.objectStore(storeName))
      tx.oncomplete = () => resolve(req.result)
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error)
    })
  }
  return {
    get: <T>(key: string) => run('readonly', s => s.get(key) as IDBRequest<T | undefined>),
    set: async (key, value) => {
      await run('readwrite', s => s.put(value, key))
    },
    remove: async key => {
      await run('readwrite', s => s.delete(key))
    },
    keys: async () => (await run('readonly', s => s.getAllKeys())).map(String),
  }
}

type WebStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>

// sessionStorage: lives as long as the tab, like chrome.storage.session in the extension.
export function sessionKv(storage: WebStorage, prefix = 'termbox_web_session_'): KeyValueStore {
  return {
    async get<T>(key: string) {
      const raw = storage.getItem(prefix + key)
      return raw === null ? undefined : (JSON.parse(raw) as T)
    },
    async set(key, value) {
      storage.setItem(prefix + key, JSON.stringify(value))
    },
    async remove(key) {
      storage.removeItem(prefix + key)
    },
    async keys() {
      const out: string[] = []
      for (let i = 0; i < storage.length; i++) {
        const k = storage.key(i)
        if (k?.startsWith(prefix)) out.push(k.slice(prefix.length))
      }
      return out
    },
  }
}
