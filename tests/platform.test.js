import test from 'node:test'
import assert from 'node:assert/strict'
import { getPlatform } from '../src/utils/platform.js'

test('recognizes platform domains and short links', () => {
  for (const [url, id] of [
    ['https://www.linkedin.com/posts/example', 'linkedin'],
    ['https://lnkd.in/example', 'linkedin'],
    ['https://youtu.be/example', 'youtube'],
    ['https://news.medium.com/story', 'medium'],
    ['https://open.spotify.com/episode/example', 'spotify'],
    ['https://writer.substack.com/p/story', 'substack'],
  ]) assert.equal(getPlatform(url).id, id)
})

test('uses the website fallback for unknown or malformed URLs', () => {
  assert.equal(getPlatform('https://youtube.com.example.org').id, 'web')
  assert.equal(getPlatform('https://example.org').name, 'example.org')
  assert.equal(getPlatform('invalid').name, 'Website')
})
