const CACHE_NAME = 'read-later-shell-v2'
const APP_SHELL = ['/', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png']

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  const requestUrl = new URL(event.request.url)
  if (event.request.method === 'POST' && requestUrl.origin === self.location.origin && requestUrl.pathname === '/share-target') {
    event.respondWith(receiveSharedLink(event.request))
    return
  }
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).then((response) => {
      const copy = response.clone()
      caches.open(CACHE_NAME).then((cache) => cache.put('/', copy))
      return response
    }).catch(() => caches.match('/')))
    return
  }
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request).then((response) => {
    if (response.ok) {
      const copy = response.clone()
      caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy))
    }
    return response
  })))
})

async function receiveSharedLink(request) {
  try {
    const form = await request.formData()
    const title = stringField(form.get('title'))
    const text = stringField(form.get('text'))
    const directUrl = stringField(form.get('url'))
    const url = firstHttpUrl(directUrl) || firstHttpUrl(text) || firstHttpUrl(title)
    await writePendingShare({ url, title: title === url ? '' : title, text, receivedAt: Date.now() })
    return Response.redirect(new URL('/?shared=1', self.location.origin).toString(), 303)
  } catch {
    return Response.redirect(new URL('/?shared-error=1', self.location.origin).toString(), 303)
  }
}

function stringField(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function firstHttpUrl(value) {
  const candidate = value.match(/https?:\/\/[^\s<>"']+/i)?.[0]?.replace(/[),.;!?]+$/, '')
  if (!candidate) return ''
  try {
    const url = new URL(candidate)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : ''
  } catch {
    return ''
  }
}

function writePendingShare(payload) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('read-later-share-inbox', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('shares')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const transaction = open.result.transaction('shares', 'readwrite')
      transaction.objectStore('shares').put(payload, 'pending')
      transaction.oncomplete = () => { open.result.close(); resolve() }
      transaction.onerror = () => { open.result.close(); reject(transaction.error) }
    }
  })
}
