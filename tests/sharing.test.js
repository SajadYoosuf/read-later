import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'

const worker = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8')
const manifest = JSON.parse(await readFile(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8'))

function createWorker() {
  let version = 1
  let hasStore = false
  let pending
  const db = {
    objectStoreNames: { contains: () => hasStore },
    createObjectStore: () => { hasStore = true },
    close() {},
    transaction() {
      if (!hasStore) throw new Error('Missing store')
      const transaction = {
        objectStore: () => ({ put: value => { pending = value } }),
      }
      queueMicrotask(() => transaction.oncomplete())
      return transaction
    },
  }
  const indexedDB = {
    open(_name, requestedVersion) {
      const request = { result: db }
      queueMicrotask(() => {
        if (requestedVersion > version) {
          version = requestedVersion
          request.onupgradeneeded?.()
        }
        request.onsuccess()
      })
      return request
    },
  }
  const context = vm.createContext({ self: { location: { origin: 'https://example.test' }, addEventListener() {} }, indexedDB, URL, Response, Date })
  vm.runInContext(worker, context)
  return { receive: context.receiveSharedLink, pending: () => pending }
}

test('installed share target posts to the worker receiver', () => {
  assert.equal(manifest.share_target.action, '/share-target')
  assert.equal(manifest.share_target.method, 'POST')
  assert.equal(manifest.share_target.enctype, 'application/x-www-form-urlencoded')
})

test('shared text is saved after upgrading an older database without a store', async () => {
  const worker = createWorker()
  const response = await worker.receive({ formData: async () => new Map([
    ['title', 'An article'], ['text', 'Read this https://example.org/story.'],
  ]) })
  assert.equal(response.status, 303)
  assert.equal(response.headers.get('location'), 'https://example.test/?shared=1')
  assert.equal(worker.pending().url, 'https://example.org/story')
  assert.equal(worker.pending().title, 'An article')
})

test('direct shared URL takes precedence over URLs in text', async () => {
  const worker = createWorker()
  await worker.receive({ formData: async () => new Map([
    ['url', 'https://example.org/direct'], ['text', 'https://example.org/other'],
  ]) })
  assert.equal(worker.pending().url, 'https://example.org/direct')
})
