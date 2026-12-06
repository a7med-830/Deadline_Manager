import { describe, expect, it } from 'vitest'
import { buildCalendar, escapeIcsText, foldIcsLine, toIcsUtc, type CalendarEvent } from './ics'

const stamp = '2026-12-06T09:00:00.000Z'

function event(overrides: Partial<CalendarEvent> = {}): CalendarEvent {
  return {
    uid: 'task-1',
    title: 'Database report',
    deadline: '2026-12-08T23:59:00.000Z',
    createdAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  }
}

describe('toIcsUtc', () => {
  it('formats a date as a UTC basic-format timestamp', () => {
    expect(toIcsUtc('2026-12-08T23:59:00.000Z')).toBe('20261208T235900Z')
    expect(toIcsUtc('2026-01-02T03:04:05.000Z')).toBe('20260102T030405Z')
  })

  it('accepts offsets and normalises to UTC', () => {
    expect(toIcsUtc('2026-12-08T14:30:00-05:00')).toBe('20261208T193000Z')
  })

  it('rejects invalid dates', () => {
    expect(() => toIcsUtc('not a date')).toThrow('Invalid date')
  })
})

describe('escapeIcsText', () => {
  it('escapes commas, semicolons and backslashes', () => {
    expect(escapeIcsText('a,b;c\\d')).toBe('a\\,b\\;c\\\\d')
  })

  it('turns newlines into literal \\n', () => {
    expect(escapeIcsText('one\ntwo\r\nthree')).toBe('one\\ntwo\\nthree')
  })

  it('folds long lines at 75 octets with a leading space', () => {
    const folded = foldIcsLine('x'.repeat(200))
    const parts = folded.split('\r\n')
    expect(parts.length).toBeGreaterThan(1)
    expect(parts[0]).toHaveLength(75)
    expect(parts.slice(1).every((part) => part.startsWith(' ') && part.length <= 75)).toBe(true)
  })

  it('never splits a multi-byte character', () => {
    const folded = foldIcsLine('م'.repeat(100))
    expect(folded).not.toContain('\uFFFD')
    expect(folded.replace(/\r\n /g, '')).toBe('م'.repeat(100))
  })
})

describe('buildCalendar', () => {
  it('wraps events in a valid VCALENDAR', () => {
    const ics = buildCalendar([event()], { stamp })
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true)
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
    expect(ics).toContain('VERSION:2.0')
    expect(ics).toContain('PRODID:-//Deadlines//Deadlines//EN')
    expect(ics).toContain('METHOD:PUBLISH')
    expect(ics).toContain('DTSTAMP:20261206T090000Z')
  })

  it('writes one VEVENT per task with UTC times and a stable UID', () => {
    const ics = buildCalendar([event(), event({ uid: 'task-2' })], { stamp })
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2)
    expect(ics).toContain('UID:task-1@deadlines')
    expect(ics).toContain('DTSTART:20261208T235900Z')
    // 30 minutes after the deadline
    expect(ics).toContain('DTEND:20261209T002900Z')
  })

  it('escapes the title and escapes or folds the description', () => {
    const ics = buildCalendar(
      [
        event({
          title: 'ERD, joins; keys',
          description: 'Chapters 4, 5\nHand in one PDF',
          url: 'https://drive.google.com/db-report',
        }),
      ],
      { stamp },
    )
    expect(ics).toContain('SUMMARY:ERD\\, joins\\; keys')
    expect(ics).toContain('DESCRIPTION:Chapters 4\\, 5\\nHand in one PDF')
    expect(ics).toContain('URL:https://drive.google.com/db-report')
  })

  it('omits optional lines when empty', () => {
    const ics = buildCalendar([event({ description: '  ', url: null })], { stamp })
    expect(ics).not.toContain('DESCRIPTION:')
    expect(ics).not.toContain('URL:')
  })

  it('keeps every complete generated line within 75 octets', () => {
    const ics = buildCalendar(
      [
        event({
          title: `SUMMARY prefix: ${'long title '.repeat(20)}`,
          description: `DESCRIPTION prefix: ${'notes '.repeat(40)}`,
          url: `https://example.com/${'path/'.repeat(30)}`,
        }),
      ],
      { stamp },
    )
    const encoder = new TextEncoder()
    for (const line of ics.split('\r\n')) {
      expect(encoder.encode(line).length).toBeLessThanOrEqual(75)
    }
  })

  it('uses CRLF line endings everywhere', () => {
    const ics = buildCalendar([event()], { stamp })
    expect(ics.replace(/\r\n/g, '')).not.toMatch(/\r|\n/)
  })

  it('produces an empty calendar when there are no tasks', () => {
    const ics = buildCalendar([], { stamp })
    expect(ics.match(/BEGIN:VEVENT/g)).toBeNull()
    expect(ics).toContain('END:VCALENDAR')
  })
})
