import { addDays, format, getDay, isSameDay, startOfDay, startOfWeek } from 'date-fns'

/** Mirrors private.points_for in Postgres; the ledger remains authoritative. */
export const ON_TIME_POINTS = 20

export function pointsForCompletion(
  completedAt: string | null | undefined,
  deadline: string,
): number {
  if (!completedAt) return 0
  const completed = new Date(completedAt).getTime()
  const due = new Date(deadline).getTime()
  if (Number.isNaN(completed) || Number.isNaN(due)) return 0
  return completed <= due ? ON_TIME_POINTS : 0
}

export type StreakWeekDay = {
  key: string
  letter: string
  done: boolean
  future: boolean
  isToday: boolean
}

/** The current Sunday–Saturday week shown on the leaderboard. */
export function streakWeek(recentDays: readonly string[], now: Date): StreakWeekDay[] {
  const completed = new Set(recentDays)
  const start = startOfWeek(now, { weekStartsOn: 0 })
  const today = startOfDay(now)

  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(start, index)
    const future = startOfDay(date).getTime() > today.getTime()
    const key = format(date, 'yyyy-MM-dd')
    return {
      key,
      letter: 'SMTWTFS'[getDay(date)],
      done: !future && completed.has(key),
      future,
      isToday: isSameDay(date, now),
    }
  })
}
