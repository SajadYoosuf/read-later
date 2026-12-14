export function selectFittingItems(items, availableMinutes, contentType = 'all', limit = 3) {
  const minutes = Number(availableMinutes)
  if (!Number.isInteger(minutes) || minutes < 1) return []
  return items
    .filter(item => !item.completed_at)
    .filter(item => item.estimated_minutes <= minutes)
    .filter(item => contentType === 'all' || item.content_type === contentType)
    .sort((a, b) => b.estimated_minutes - a.estimated_minutes || new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, limit)
}

export function getLocalWeekStart(now = new Date()) {
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  const daysSinceMonday = (start.getDay() + 6) % 7
  start.setDate(start.getDate() - daysSinceMonday)
  return start
}

export function countCompletedThisWeek(items, now = new Date()) {
  const start = getLocalWeekStart(now)
  return items.filter(item => item.completed_at && new Date(item.completed_at) >= start && new Date(item.completed_at) <= now).length
}
