import { describe, expect, it } from 'vitest'
import {
  classesForDay,
  formatClassTime,
  nextClassOccurrence,
  relativeStart,
  weekDays,
} from './schedule'
import type { ClassRow } from './types'

function classRow(overrides: Partial<ClassRow> = {}): ClassRow {
  return {
    id: Math.random().toString(36).slice(2),
    group_id: 'group-1',
    course_id: 'course-1',
    day: 1,
    start_time: '09:00:00',
    end_time: '10:00:00',
    location: 'Hall B',
    kind: 'lecture',
    created_by: null,
    created_at: '2026-12-01T08:00:00.000Z',
    ...overrides,
  }
}

describe('schedule formatting and grouping', () => {
  it('formats times in 12-hour clock', () => {
    expect(formatClassTime('09:05:00')).toBe('9:05 AM')
    expect(formatClassTime('12:00:00')).toBe('12:00 PM')
    expect(formatClassTime('00:30:00')).toBe('12:30 AM')
    expect(formatClassTime('14:15:00')).toBe('2:15 PM')
  })

  it('returns a Monday-first week', () => {
    const days = weekDays(new Date(2026, 11, 6, 12, 0))
    expect(days[0].getDay()).toBe(1)
    expect(days[6].getDay()).toBe(0)
  })

  it('sorts classes within a day without changing other days', () => {
    const rows = [
      classRow({ id: 'late', start_time: '14:00:00' }),
      classRow({ id: 'early', start_time: '09:00:00' }),
      classRow({ id: 'tuesday', day: 2 }),
    ]
    expect(classesForDay(rows, 1).map((row) => row.id)).toEqual(['early', 'late'])
  })
})

describe('nextClassOccurrence', () => {
  const now = new Date(2026, 11, 4, 12, 0) // Friday

  it('chooses the next upcoming class', () => {
    const next = nextClassOccurrence(
      [
        classRow({ id: 'monday', day: 1 }),
        classRow({ id: 'saturday', day: 6, start_time: '10:00:00', end_time: '11:30:00' }),
      ],
      now,
    )
    expect(next?.classRow.id).toBe('saturday')
    expect(next?.startsAt.getDay()).toBe(6)
    expect(next?.inProgress).toBe(false)
  })

  it('keeps a class that is happening now', () => {
    const next = nextClassOccurrence(
      [classRow({ id: 'current', day: 5, start_time: '11:00:00', end_time: '13:00:00' })],
      now,
    )
    expect(next?.classRow.id).toBe('current')
    expect(next?.inProgress).toBe(true)
  })

  it('rolls an ended class into next week', () => {
    const next = nextClassOccurrence(
      [classRow({ id: 'monday', day: 1, start_time: '09:00:00', end_time: '10:00:00' })],
      now,
    )
    expect(next?.startsAt.getDate()).toBe(7)
    expect(next?.startsAt.getDay()).toBe(1)
  })

  it('ignores a class that ended minutes ago', () => {
    const next = nextClassOccurrence(
      [classRow({ id: 'ended', day: 5, start_time: '10:00:00', end_time: '11:00:00' })],
      now,
    )
    expect(next?.startsAt.getDate()).toBe(11)
  })

  it('returns null for an empty schedule', () => {
    expect(nextClassOccurrence([], now)).toBeNull()
  })
})

describe('relativeStart', () => {
  const now = new Date(2026, 11, 4, 12, 0).getTime()
  it('describes near and distant starts', () => {
    expect(relativeStart(new Date(now + 20 * 60 * 1000), now)).toBe('in 20 min')
    expect(relativeStart(new Date(now + 3 * 60 * 60 * 1000), now)).toBe('in 3 h')
    expect(relativeStart(new Date(now + 2 * 24 * 60 * 60 * 1000), now)).toBe('in 2 d')
    expect(relativeStart(new Date(now - 1000), now)).toBe('now')
  })
})
