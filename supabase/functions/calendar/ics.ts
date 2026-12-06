/**
 * Minimal iCalendar (RFC 5545) writer for task deadlines.
 *
 * Pure and dependency-free on purpose: the browser download and the
 * `calendar` edge function both use this exact file.
 */

export type CalendarEvent = {
  /** Stable id; prefixed with `@deadlines` to make a valid UID. */
  uid: string
  title: string
  /** ISO timestamp. */
  deadline: string
  /** ISO timestamp. */
  createdAt?: string | null
  description?: string | null
  url?: string | null
}

/** `YYYYMMDDTHHMMSSZ` — UTC, the one form every calendar accepts. */
export function toIcsUtc(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) throw new Error(`Invalid date: ${iso}`)
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

/** RFC 5545 §3.3.11 text escaping. */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n')
}

/** §3.1 folding is applied to the complete content line, including its name. */
export function foldIcsLine(text: string): string {
  const encoder = new TextEncoder()
  const lines: string[] = []
  let rest = text
  // First line may hold 75 octets; continuation lines lose one to the space.
  let budget = 75
  while (encoder.encode(rest).length > budget) {
    let size = 0
    let cut = 0
    for (const char of rest) {
      const width = encoder.encode(char).length
      if (size + width > budget) break
      size += width
      cut += char.length
    }
    lines.push(rest.slice(0, cut))
    rest = rest.slice(cut)
    budget = 74
  }
  lines.push(rest)
  return lines.join('\r\n ')
}

function textLine(name: string, value: string): string {
  return foldIcsLine(`${name}:${escapeIcsText(value)}`)
}

export type BuildCalendarOptions = {
  /** ISO timestamp of generation, for DTSTAMP. */
  stamp?: string
}

/**
 * One VEVENT per task. The deadline becomes DTSTART and the event lasts 30
 * minutes, so Google Calendar and Apple Calendar show it as a due-time block
 * with a reminder instead of an all-day bar.
 */
export function buildCalendar(
  events: CalendarEvent[],
  { stamp = new Date().toISOString() }: BuildCalendarOptions = {},
): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Deadlines//Deadlines//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `DTSTAMP:${toIcsUtc(stamp)}`,
  ]

  for (const event of events) {
    const end = new Date(new Date(event.deadline).getTime() + 30 * 60 * 1000)
    lines.push('BEGIN:VEVENT')
    lines.push(textLine('UID', `${event.uid}@deadlines`))
    lines.push(`DTSTAMP:${toIcsUtc(event.createdAt ?? stamp)}`)
    lines.push(`LAST-MODIFIED:${toIcsUtc(event.createdAt ?? stamp)}`)
    lines.push(`DTSTART:${toIcsUtc(event.deadline)}`)
    lines.push(`DTEND:${toIcsUtc(end.toISOString())}`)
    lines.push(textLine('SUMMARY', event.title))
    if (event.description?.trim()) {
      lines.push(textLine('DESCRIPTION', event.description.trim()))
    }
    if (event.url?.trim()) lines.push(textLine('URL', event.url.trim()))
    lines.push('END:VEVENT')
  }

  lines.push('END:VCALENDAR')
  return lines.join('\r\n') + '\r\n'
}
