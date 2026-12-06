import { cairoWeekKeys, dayKey, type CairoDateInput } from './timezone'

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

function weekdayLetter(key: string): string {
  // The key is already a Cairo date; UTC only reads its Gregorian weekday.
  return 'SMTWTFS'[new Date(`${key}T00:00:00.000Z`).getUTCDay()]
}

/** The current Saturday–Friday Cairo week shown on the leaderboard. */
export function streakWeek(recentDays: readonly string[], now: CairoDateInput): StreakWeekDay[] {
  const completed = new Set(recentDays)
  const today = dayKey(now)

  return cairoWeekKeys(now).map((key) => {
    const future = key > today
    return {
      key,
      letter: weekdayLetter(key),
      done: !future && completed.has(key),
      future,
      isToday: key === today,
    }
  })
}
