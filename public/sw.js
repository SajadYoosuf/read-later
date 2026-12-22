const CACHE_NAME = 'read-later-shell-v3'
const APP_SHELL = ['/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png']

self.addEventListener('install', (event) => {
  event.waitUntil(cacheAppShell())
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith('read-later-shell-') && key !== CACHE_NAME).map((key) => caches.delete(key))))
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
    const refresh = fetch(event.request).then(async (response) => {
      if (!response.ok) return null
      await caches.open(CACHE_NAME).then((cache) => cache.put('/', response.clone()))
      return response
    }).catch(() => null)
    event.waitUntil(refresh.then(() => undefined))
    event.respondWith((async () => {
      const cached = await caches.match('/')
      if (!cached) return (await refresh) || Response.error()
      const timeout = new Promise((resolve) => setTimeout(() => resolve(null), 1200))
      return (await Promise.race([refresh, timeout])) || cached
    })())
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

async function cacheAppShell() {
  const cache = await caches.open(CACHE_NAME)
  const response = await fetch('/')
  if (!response.ok) throw new Error('Unable to fetch the app shell')
  const html = await response.clone().text()
  await Promise.all([
    cache.put('/', response),
    cache.addAll(APP_SHELL),
  ])
  const assets = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/gi)]
    .map((match) => new URL(match[1], self.location.origin))
    .filter((url) => url.origin === self.location.origin && /\.(?:js|css)$/.test(url.pathname))
  await Promise.all(assets.map((url) => cache.add(url.toString()).catch(() => undefined)))
  // Include dynamically imported application code and its styles for offline launches.
  try {
    const assetList = await fetch('/app-shell-assets.json')
    if (assetList.ok && assetList.headers.get('content-type')?.includes('application/json')) {
      await cache.addAll(await assetList.json())
    }
  } catch { /* Development servers may not provide a build asset list. */ }
}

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
    const open = indexedDB.open('read-later-share-inbox', 2)
    open.onupgradeneeded = () => {
      if (!open.result.objectStoreNames.contains('shares')) open.result.createObjectStore('shares')
    }
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const transaction = open.result.transaction('shares', 'readwrite')
      transaction.objectStore('shares').put(payload, 'pending')
      transaction.oncomplete = () => { open.result.close(); resolve() }
      transaction.onerror = () => { open.result.close(); reject(transaction.error) }
    }
  })
}
