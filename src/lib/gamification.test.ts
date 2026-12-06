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
  it('builds the Saturday–Friday week and marks only completed Cairo days', () => {
    const week = streakWeek(
      ['2026-11-30', '2026-12-02'],
      '2026-12-02T12:00:00.000Z', // Wednesday, 2 December
    )

    expect(week.map((day) => day.key)).toEqual([
      '2026-11-28',
      '2026-11-29',
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
    ])
    expect(week.map((day) => day.letter).join('')).toBe('SSMTWTF')
    expect(week.map((day) => day.done)).toEqual([false, false, true, false, true, false, false])
    expect(week.map((day) => day.future)).toEqual([false, false, false, false, false, true, true])
    expect(week[4].isToday).toBe(true)
  })

  it('handles a week crossing a month boundary', () => {
    const week = streakWeek([], '2026-12-06T09:00:00.000Z')
    expect(week[0].key).toBe('2026-12-05')
    expect(week[6].key).toBe('2026-12-11')
    expect(week[1].isToday).toBe(true)
    expect(week.slice(2).every((day) => day.future)).toBe(true)
  })

  it('does not mark a future day done even if bad data contains it', () => {
    const week = streakWeek(['2026-12-04'], '2026-12-02T12:00:00.000Z')
    expect(week[6].done).toBe(false)
  })

  it('uses the Cairo day and week around Cairo midnight', () => {
    // 00:30 on Monday 7 December in Cairo, but still 6 December in UTC.
    const week = streakWeek(['2026-12-07'], '2026-12-06T22:30:00.000Z')

    expect(week.map((day) => day.key)).toEqual([
      '2026-12-05',
      '2026-12-06',
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
    ])
    expect(week[1]).toMatchObject({ key: '2026-12-06', done: false, isToday: false })
    expect(week[2]).toMatchObject({ key: '2026-12-07', done: true, isToday: true, future: false })
    expect(week[2].letter).toBe('M')
  })
})
