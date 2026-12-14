import test from 'node:test'
import assert from 'node:assert/strict'
import { countCompletedThisWeek, getLocalWeekStart, selectFittingItems } from '../src/utils/picker.js'

const item = (id, minutes, createdAt, type = 'read', completedAt = null) => ({
  id,
  estimated_minutes: minutes,
  content_type: type,
  created_at: createdAt,
  completed_at: completedAt,
})

test('picker returns longest fitting active items first, newest first for ties', () => {
  const rows = [
    item('8', 8, '2026-12-14T10:00:00Z'),
    item('15-old', 15, '2026-12-13T10:00:00Z'),
    item('15-new', 15, '2026-12-14T11:00:00Z'),
    item('25', 25, '2026-12-14T12:00:00Z'),
    item('done', 18, '2026-12-14T13:00:00Z', 'read', '2026-12-14T14:00:00Z'),
  ]
  assert.deepEqual(selectFittingItems(rows, 20).map(row => row.id), ['15-new', '15-old', '8'])
})

test('picker applies type, invalid duration, and result limit', () => {
  const rows = [item('read', 10, '2026-12-14T10:00:00Z'), item('watch', 8, '2026-12-14T09:00:00Z', 'watch')]
  assert.deepEqual(selectFittingItems(rows, 12, 'watch').map(row => row.id), ['watch'])
  assert.deepEqual(selectFittingItems(rows, 0), [])
  assert.equal(selectFittingItems(rows, 12, 'all', 1).length, 1)
})

test('week starts at local Monday midnight and completion count excludes earlier items', () => {
  const now = new Date(2026, 11, 16, 12, 0, 0)
  const start = getLocalWeekStart(now)
  assert.equal(start.getDay(), 1)
  assert.equal(start.getHours(), 0)
  const rows = [
    { completed_at: new Date(2026, 11, 14, 9).toISOString() },
    { completed_at: new Date(2026, 11, 13, 23, 59).toISOString() },
    { completed_at: null },
  ]
  assert.equal(countCompletedThisWeek(rows, now), 1)
})
