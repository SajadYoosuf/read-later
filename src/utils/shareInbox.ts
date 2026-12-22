export type SharedLinkDraft = { url: string; title: string; text: string; receivedAt: number }

export function readPendingShare(): Promise<SharedLinkDraft | null> {
  return new Promise((resolve) => {
    if (!('indexedDB' in window)) { resolve(null); return }
    const request = indexedDB.open('read-later-share-inbox', 2)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('shares')) request.result.createObjectStore('shares')
    }
    request.onerror = () => resolve(null)
    request.onsuccess = () => {
      const db = request.result
      if (!db.objectStoreNames.contains('shares')) { db.close(); resolve(null); return }
      const transaction = db.transaction('shares', 'readonly')
      const read = transaction.objectStore('shares').get('pending')
      read.onsuccess = () => { db.close(); resolve((read.result as SharedLinkDraft | undefined) || null) }
      read.onerror = () => { db.close(); resolve(null) }
    }
  })
}

export function clearPendingShare(): Promise<void> {
  try { sessionStorage.removeItem('read-later-pending-share') } catch { /* Storage may be unavailable. */ }
  return new Promise((resolve) => {
    if (!('indexedDB' in window)) { resolve(); return }
    const request = indexedDB.open('read-later-share-inbox', 2)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('shares')) request.result.createObjectStore('shares')
    }
    request.onerror = () => resolve()
    request.onsuccess = () => {
      const db = request.result
      if (!db.objectStoreNames.contains('shares')) { db.close(); resolve(); return }
      const transaction = db.transaction('shares', 'readwrite')
      transaction.objectStore('shares').delete('pending')
      transaction.oncomplete = () => { db.close(); resolve() }
      transaction.onerror = () => { db.close(); resolve() }
    }
  })
}
