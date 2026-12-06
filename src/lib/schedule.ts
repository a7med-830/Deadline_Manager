import { addDays, startOfDay, startOfWeek } from 'date-fns'
import type { ClassRow, Course } from './types'

export const WEEKDAYS: { day: number; short: string; label: string }[] = [
  { day: 1, short: 'Mon', label: 'Monday' },
  { day: 2, short: 'Tue', label: 'Tuesday' },
  { day: 3, short: 'Wed', label: 'Wednesday' },
  { day: 4, short: 'Thu', label: 'Thursday' },
  { day: 5, short: 'Fri', label: 'Friday' },
  { day: 6, short: 'Sat', label: 'Saturday' },
  { day: 7, short: 'Sun', label: 'Sunday' },
]

export const CLASS_KINDS = [
  { value: 'lecture', label: 'Lecture' },
  { value: 'section', label: 'Section' },
  { value: 'lab', label: 'Lab' },
] as const

export type ClassKind = (typeof CLASS_KINDS)[number]['value']

export function timeToMinutes(time: string): number {
  const [hours = '0', minutes = '0'] = time.split(':')
  return Number(hours) * 60 + Number(minutes)
}

export function minutesToTime(minutes: number): string {
  const clamped = Math.min(Math.max(0, minutes), 24 * 60 - 1)
  const hours = Math.floor(clamped / 60)
  const mins = clamped % 60
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:00`
}

export function formatClassTime(time: string): string {
  const [hours = '0', minutes = '00'] = time.split(':')
  const hour = Number(hours) % 24
  const suffix = hour >= 12 ? 'PM' : 'AM'
  const display = hour % 12 === 0 ? 12 : hour % 12
  return `${display}:${minutes.padStart(2, '0')} ${suffix}`
}

export function classDuration(classRow: ClassRow): number {
  return timeToMinutes(classRow.end_time) - timeToMinutes(classRow.start_time)
}

export function courseFor(classRow: ClassRow, courses: Course[]): Course | null {
  return courses.find((course) => course.id === classRow.course_id) ?? null
}

/** Monday 00:00 of the class's teaching week. */
export function weekStart(now: number | Date = Date.now()): Date {
  return startOfWeek(new Date(now), { weekStartsOn: 1 })
}

export function weekDays(now: number | Date = Date.now()): Date[] {
  const start = weekStart(now)
  return Array.from({ length: 7 }, (_, index) => addDays(start, index))
}

export type ClassOccurrence = {
  classRow: ClassRow
  startsAt: Date
  endsAt: Date
  inProgress: boolean
}

/**
 * The next class in the rolling seven days. A class that is running right now
 * counts as next so the card stays useful while it is happening.
 */
export function nextClassOccurrence(
  classes: ClassRow[],
  now: number | Date = Date.now(),
): ClassOccurrence | null {
  const current = new Date(now)
  let best: ClassOccurrence | null = null

  for (const classRow of classes) {
    const dayIndex = classRow.day - 1
    const base = addDays(startOfDay(current), dayIndex - ((current.getDay() + 6) % 7))
    const startMinutes = timeToMinutes(classRow.start_time)
    const endMinutes = timeToMinutes(classRow.end_time)

    for (const weekOffset of [0, 1]) {
      const start = addDays(base, weekOffset * 7)
      start.setHours(Math.floor(startMinutes / 60), startMinutes % 60, 0, 0)
      const end = addDays(base, weekOffset * 7)
      end.setHours(Math.floor(endMinutes / 60), endMinutes % 60, 0, 0)

      if (end.getTime() <= current.getTime()) continue
      if (best && start.getTime() >= best.startsAt.getTime()) continue

      best = {
        classRow,
        startsAt: start,
        endsAt: end,
        inProgress: start.getTime() <= current.getTime() && end.getTime() > current.getTime(),
      }
      break
    }
  }

  return best
}

export function classesForDay(classes: ClassRow[], day: number): ClassRow[] {
  return classes
    .filter((classRow) => classRow.day === day)
    .sort((a, b) => a.start_time.localeCompare(b.start_time))
}

export function relativeStart(startsAt: Date, now: number | Date = Date.now()): string {
  const diff = startsAt.getTime() - new Date(now).getTime()
  if (diff <= 0) return 'now'
  const minutes = Math.round(diff / 60000)
  if (minutes < 60) return `in ${minutes} min`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `in ${hours} h`
  const days = Math.round(hours / 24)
  return `in ${days} d`
}
