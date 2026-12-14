export type PickableItem = {
  estimated_minutes: number
  content_type: 'read' | 'watch' | 'listen'
  created_at: string
  completed_at: string | null
}

export function selectFittingItems<T extends PickableItem>(items: T[], availableMinutes: number | string, contentType?: 'all' | PickableItem['content_type'], limit?: number): T[]
export function getLocalWeekStart(now?: Date): Date
export function countCompletedThisWeek(items: Array<{ completed_at: string | null }>, now?: Date): number
