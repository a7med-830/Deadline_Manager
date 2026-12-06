import { describe, expect, it } from 'vitest'
import { ON_TIME_POINTS, pointsForCompletion, streakWeek } from './gamification'

describe('pointsForCompletion', () => {
  const deadline = '2026-12-08T23:59:00.000Z'

  it('awards points for an early finish', () => {
    expect(pointsForCompletion('2026-12-07T12:00:00.000Z', deadline)).toBe(ON_TIME_POINTS)
  })

  it('awards points at the exact deadline', () => {
    expect(pointsForCompletion(deadline, deadline)).toBe(ON_TIME_POINTS)
  })

  it('awards no points for a late finish', () => {
    expect(pointsForCompletion('2026-12-08T23:59:00.001Z', deadline)).toBe(0)
  })

  it('awards no points without a completion or with invalid dates', () => {
    expect(pointsForCompletion(null, deadline)).toBe(0)
    expect(pointsForCompletion(undefined, deadline)).toBe(0)
    expect(pointsForCompletion('invalid', deadline)).toBe(0)
    expect(pointsForCompletion(deadline, 'invalid')).toBe(0)
  })
})

describe('streakWeek', () => {
  it('builds the Sunday–Saturday week and marks only completed days', () => {
    const now = new Date(2026, 11, 2, 12, 0) // Wednesday, 2 December
    const week = streakWeek(['2026-11-30', '2026-12-02'], now)

    expect(week.map((day) => day.key)).toEqual([
      '2026-11-29',
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
    ])
    expect(week.map((day) => day.letter).join('')).toBe('SMTWTFS')
    expect(week.map((day) => day.done)).toEqual([false, true, false, true, false, false, false])
    expect(week.map((day) => day.future)).toEqual([false, false, false, false, true, true, true])
    expect(week[3].isToday).toBe(true)
  })

  it('handles a week crossing a month boundary', () => {
    const week = streakWeek([], new Date(2026, 11, 6, 9, 0))
    expect(week[0].key).toBe('2026-12-06')
    expect(week[6].key).toBe('2026-12-12')
    expect(week[0].isToday).toBe(true)
    expect(week.slice(1).every((day) => day.future)).toBe(true)
  })

  it('does not mark a future day done even if bad data contains it', () => {
    const week = streakWeek(['2026-12-05'], new Date(2026, 11, 2, 12, 0))
    expect(week[6].done).toBe(false)
  })
})
