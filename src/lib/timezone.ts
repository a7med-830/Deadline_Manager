export const APP_TIME_ZONE = 'Africa/Cairo'
export const CAIRO_WEEK_START = 6 // Saturday, using JavaScript's Sunday = 0 numbering.

export type CairoDateInput = Date | string | number

const DAY_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: APP_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** Cairo calendar day for an instant, independent of the runtime's zone/locale. */
export function dayKey(value: CairoDateInput): string {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) throw new RangeError(`Invalid date: ${String(value)}`)

  const parts = DAY_FORMATTER.formatToParts(date)
  const values = new Map(parts.map((part) => [part.type, part.value]))
  const year = values.get('year')
  const month = values.get('month')
  const day = values.get('day')
  if (!year || !month || !day) throw new RangeError('Could not determine the Cairo calendar day')
  return `${year}-${month}-${day}`
}

// Day keys are Gregorian dates, so UTC is used only for timezone-free calendar
// arithmetic here — never to decide which Cairo day an instant belongs to.
function utcDayNumber(key: string): number {
  const [year, month, day] = key.split('-').map(Number)
  return Date.UTC(year, month - 1, day)
}

function keyFromUtcDayNumber(value: number): string {
  return new Date(value).toISOString().slice(0, 10)
}

function addDaysToKey(key: string, days: number): string {
  return keyFromUtcDayNumber(utcDayNumber(key) + days * 86_400_000)
}

/** Day key of the Saturday that starts the instant's Cairo week. */
export function cairoWeekStart(now: CairoDateInput): string {
  const today = dayKey(now)
  const weekday = new Date(utcDayNumber(today)).getUTCDay()
  const daysSinceSaturday = (weekday - CAIRO_WEEK_START + 7) % 7
  return addDaysToKey(today, -daysSinceSaturday)
}

/** The seven day keys in the current Saturday-to-Friday Cairo week. */
export function cairoWeekKeys(now: CairoDateInput): string[] {
  const start = cairoWeekStart(now)
  return Array.from({ length: 7 }, (_, index) => addDaysToKey(start, index))
}
