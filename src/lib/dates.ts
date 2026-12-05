import {
  differenceInCalendarDays,
  endOfDay,
  format,
  isSameDay,
  isToday,
  isTomorrow,
  startOfDay,
  startOfWeek,
} from 'date-fns'
import type { Task } from './types'

export const HOUR_MS = 60 * 60 * 1000
export const DAY_MS = 24 * HOUR_MS

export type DeadlineFields = Pick<Task, 'deadline' | 'status'>

export function isComplete(task: Pick<Task, 'status'>): boolean {
  return task.status === 'done'
}

export function isOverdue(task: DeadlineFields, now: number = Date.now()): boolean {
  if (isComplete(task)) return false
  return new Date(task.deadline).getTime() < now
}

export function isDueWithin48h(task: DeadlineFields, now: number = Date.now()): boolean {
  if (isComplete(task)) return false
  const diff = new Date(task.deadline).getTime() - now
  return diff >= 0 && diff <= 48 * HOUR_MS
}

export function isDueToday(task: DeadlineFields, now: number = Date.now()): boolean {
  if (isComplete(task)) return false
  return isSameDay(new Date(task.deadline), new Date(now))
}

/** Incomplete and due before the end of today (includes overdue). */
export function isWorkForToday(task: DeadlineFields, now: number = Date.now()): boolean {
  if (isComplete(task)) return false
  return new Date(task.deadline).getTime() <= endOfDay(new Date(now)).getTime()
}

export function isDueThisWeek(task: DeadlineFields, now: number = Date.now()): boolean {
  if (isComplete(task)) return false
  const start = startOfWeek(new Date(now), { weekStartsOn: 1 }).getTime()
  const end = start + 7 * DAY_MS
  const due = new Date(task.deadline).getTime()
  return due >= start && due < end
}

export function isCompletedThisWeek(
  task: Pick<Task, 'completed_at'>,
  now: number = Date.now(),
): boolean {
  if (!task.completed_at) return false
  const start = startOfWeek(new Date(now), { weekStartsOn: 1 }).getTime()
  const end = start + 7 * DAY_MS
  const done = new Date(task.completed_at).getTime()
  return done >= start && done < end
}

export function sortByDeadline<T extends Pick<Task, 'deadline'>>(tasks: T[]): T[] {
  return [...tasks].sort(
    (a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime(),
  )
}

export function nextUp<T extends Pick<Task, 'deadline' | 'status'>>(tasks: T[]): T | null {
  return sortByDeadline(tasks.filter((task) => !isComplete(task)))[0] ?? null
}

export function completedLabel(completedAt: string | null, deadline: string): string {
  if (!completedAt) return 'Done'
  const days = differenceInCalendarDays(new Date(deadline), new Date(completedAt))
  if (days > 0) return days === 1 ? 'Done · 1 day early' : `Done · ${days} days early`
  if (days === 0) return 'Done · on time'
  const late = Math.abs(days)
  return late === 1 ? 'Done · 1 day late' : `Done · ${late} days late`
}

/** Value for an <input type="datetime-local"> in the browser's timezone. */
export function toDateTimeInput(value: string | number | Date): string {
  return format(new Date(value), "yyyy-MM-dd'T'HH:mm")
}

export function defaultDeadline(now: number = Date.now()): string {
  const date = new Date(now)
  date.setHours(23, 59, 0, 0)
  return date.toISOString()
}

/** Accepts "45", "45 min", "1h 30m", "1.5h". Returns null when unparseable. */
export function parseEstimate(value: string): number | null {
  const text = value.trim().toLowerCase()
  if (!text) return null
  if (/^\d+$/.test(text)) return Number(text)

  const hours = text.match(/(\d+(?:\.\d+)?)\s*h/)
  const minutes = text.match(/(\d+)\s*m/)
  if (!hours && !minutes) return null

  const total = (hours ? Number(hours[1]) * 60 : 0) + (minutes ? Number(minutes[1]) : 0)
  return Math.round(total)
}

export function formatDue(deadline: string, now: number = Date.now()): string {
  const date = new Date(deadline)
  const current = new Date(now)
  const time = format(date, 'h:mm a')

  if (isToday(date)) return `Due today, ${time}`
  if (isTomorrow(date)) return `Tomorrow, ${time}`

  const days = differenceInCalendarDays(date, current)
  if (days > 0 && days < 7) return `${format(date, 'EEE')}, ${time}`
  return format(date, 'EEE, d MMM')
}

export function formatDateHeader(now: number = Date.now()): string {
  return format(new Date(now), 'EEE, d MMM')
}

export function formatClock(deadline: string): string {
  return format(new Date(deadline), 'h:mm a')
}

export function formatEstimate(minutes: number | null | undefined): string {
  if (!minutes || minutes <= 0) return '0 min'
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours && rest) return `${hours}h ${rest}m`
  if (hours) return `${hours}h`
  return `${rest} min`
}

export function estimateTotal(tasks: Array<Pick<Task, 'estimate_minutes'>>): number {
  return tasks.reduce((total, task) => total + (task.estimate_minutes ?? 0), 0)
}

export function timeLeftLabel(deadline: string, now: number = Date.now()): string {
  const diff = new Date(deadline).getTime() - now
  const abs = Math.abs(diff)

  if (diff < 0) {
    if (abs < HOUR_MS) return 'just late'
    if (abs < DAY_MS) return `${Math.ceil(abs / HOUR_MS)}h late`
    return `${Math.ceil(abs / DAY_MS)}d late`
  }

  if (abs < HOUR_MS) return 'under 1h left'
  if (abs < DAY_MS) return `${Math.floor(abs / HOUR_MS)}h left`
  return `${Math.floor(abs / DAY_MS)}d left`
}

/** Elapsed share of the created → deadline window, clamped to 0–100. */
export function timeProgress(
  createdAt: string,
  deadline: string,
  now: number = Date.now(),
): number {
  const start = new Date(createdAt).getTime()
  const end = new Date(deadline).getTime()
  if (end <= start) return 100
  const percent = ((now - start) / (end - start)) * 100
  return Math.min(100, Math.max(0, Math.round(percent)))
}

export function greeting(now: number = Date.now()): string {
  const hour = new Date(now).getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export function localDayRange(now: number = Date.now()): { start: number; end: number } {
  const date = new Date(now)
  return { start: startOfDay(date).getTime(), end: endOfDay(date).getTime() }
}
