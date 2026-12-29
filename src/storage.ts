export type LibraryDocument = {
  id: string
  name: string
  size: number
  addedAt: number
  lastOpenedAt: number
  pageCount: number
  page: number
  favorite: boolean
  collection: string
  bookmarks?: number[]
  sourcePath?: string
  sourceModifiedAt?: number
  file: Blob
}

const DB_NAME = 'saumoread-local'
const STORE = 'documents'
const SETTINGS = 'settings'

export type DirectoryHandle = FileSystemDirectoryHandle & {
  queryPermission(options: { mode: 'read' }): Promise<PermissionState>
  entries(): AsyncIterableIterator<[string, FileSystemHandle]>
}
export type FolderPdf = { sourcePath: string; name: string; file: Blob; modifiedAt: number }

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 2)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' })
      if (!db.objectStoreNames.contains(SETTINGS)) db.createObjectStore(SETTINGS, { keyPath: 'key' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function allDocuments(): Promise<LibraryDocument[]> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE).objectStore(STORE).getAll()
    request.onsuccess = () => resolve((request.result as LibraryDocument[]).sort((a, b) => b.lastOpenedAt - a.lastOpenedAt))
    request.onerror = () => reject(request.error)
  })
}

export async function saveDocument(document: LibraryDocument): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(document)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function removeDocument(id: string): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function getFolderHandle(): Promise<DirectoryHandle | null> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const request = db.transaction(SETTINGS).objectStore(SETTINGS).get('watched-folder')
    request.onsuccess = () => resolve((request.result?.value as DirectoryHandle | undefined) ?? null)
    request.onerror = () => reject(request.error)
  })
}

export async function saveFolderHandle(handle: DirectoryHandle | null): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(SETTINGS, 'readwrite')
    if (handle) tx.objectStore(SETTINGS).put({ key: 'watched-folder', value: handle })
    else tx.objectStore(SETTINGS).delete('watched-folder')
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function getFolderPath(): Promise<string | null> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const request = db.transaction(SETTINGS).objectStore(SETTINGS).get('watched-folder-path')
    request.onsuccess = () => resolve((request.result?.value as string | undefined) ?? null)
    request.onerror = () => reject(request.error)
  })
}

export async function saveFolderPath(path: string | null): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(SETTINGS, 'readwrite')
    if (path) tx.objectStore(SETTINGS).put({ key: 'watched-folder-path', value: path })
    else tx.objectStore(SETTINGS).delete('watched-folder-path')
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function syncFolderFiles(found: FolderPdf[]): Promise<{ added: number; updated: number; total: number }> {
  const current = await allDocuments()
  let added = 0
  let updated = 0
  for (const entry of found) {
    const prior = current.find(document => document.sourcePath === entry.sourcePath)
    if (prior) {
      if (prior.size !== entry.file.size || prior.sourceModifiedAt !== entry.modifiedAt) {
        await saveDocument({ ...prior, name: entry.name, file: entry.file, size: entry.file.size, sourceModifiedAt: entry.modifiedAt, lastOpenedAt: Date.now() })
        updated++
      }
    } else {
      await saveDocument({ id: crypto.randomUUID(), name: entry.name, size: entry.file.size, addedAt: Date.now(), lastOpenedAt: Date.now(), pageCount: 0, page: 1, favorite: false, collection: '', bookmarks: [], sourcePath: entry.sourcePath, sourceModifiedAt: entry.modifiedAt, file: entry.file })
      added++
    }
  }
  return { added, updated, total: found.length }
}

export async function syncFolder(handle: DirectoryHandle): Promise<{ added: number; updated: number; total: number }> {
  const found: Array<{ path: string; file: File }> = []
  const walk = async (directory: DirectoryHandle, prefix = ''): Promise<void> => {
    for await (const [name, entry] of directory.entries()) {
      const path = prefix ? `${prefix}/${name}` : name
      if (entry.kind === 'directory') await walk(entry as DirectoryHandle, path)
      else if (name.toLowerCase().endsWith('.pdf')) {
        const file = await (entry as FileSystemFileHandle).getFile()
        const signature = new TextDecoder().decode(new Uint8Array(await file.slice(0, 5).arrayBuffer()))
        if (signature === '%PDF-') found.push({ path, file })
      }
    }
  }
  await walk(handle)
  return syncFolderFiles(found.map(({ path, file }) => ({ sourcePath: path, name: path.split('/').at(-1) || file.name, file, modifiedAt: file.lastModified })))
}

export function formatSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
