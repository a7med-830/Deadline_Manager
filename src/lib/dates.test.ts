import { describe, expect, it } from 'vitest'
import {
  completedLabel,
  formatEstimate,
  isDueWithin48h,
  isOverdue,
  isWorkForToday,
  parseEstimate,
  sortByDeadline,
  timeProgress,
} from './dates'
import type { Task } from './types'

const now = new Date(2026, 11, 4, 12, 0, 0).getTime()
const hours = (count: number) => count * 60 * 60 * 1000

function task(overrides: Partial<Task> = {}): Task {
  return {
    id: Math.random().toString(36).slice(2),
    group_id: 'group-1',
    title: 'Task',
    type: 'assignment',
    course_id: 'course-1',
    course: 'CS201',
    course_color: 'ink',
    deadline: new Date(now + hours(24)).toISOString(),
    status: 'todo',
    priority: 'normal',
    estimate_minutes: null,
    assignee_id: 'user-1',
    link: null,
    notes: null,
    parent_task_id: null,
    completed_at: null,
    created_by: 'user-1',
    created_at: new Date(now - hours(24)).toISOString(),
    updated_at: new Date(now).toISOString(),
    ...overrides,
  }
}

describe('sortByDeadline', () => {
  it('orders tasks earliest first without mutating the input', () => {
    const later = task({ id: 'later', deadline: new Date(now + hours(48)).toISOString() })
    const sooner = task({ id: 'sooner', deadline: new Date(now + hours(2)).toISOString() })
    const middle = task({ id: 'middle', deadline: new Date(now + hours(24)).toISOString() })
    const input = [later, sooner, middle]

    const sorted = sortByDeadline(input)

    expect(sorted.map((item) => item.id)).toEqual(['sooner', 'middle', 'later'])
    expect(input.map((item) => item.id)).toEqual(['later', 'sooner', 'middle'])
  })
})

describe('overdue rules', () => {
  it('marks only incomplete tasks with a deadline in the past', () => {
    expect(isOverdue(task({ deadline: new Date(now - 1).toISOString() }), now)).toBe(true)
    expect(isOverdue(task({ deadline: new Date(now).toISOString() }), now)).toBe(false)
    expect(isOverdue(task({ deadline: new Date(now + hours(1)).toISOString() }), now)).toBe(false)
    expect(
      isOverdue(
        task({ deadline: new Date(now - hours(1)).toISOString(), status: 'done' }),
        now,
      ),
    ).toBe(false)
  })
})

describe('48 hour warning', () => {
  it('covers exactly the next 48 hours for incomplete tasks', () => {
    expect(isDueWithin48h(task({ deadline: new Date(now + hours(48)).toISOString() }), now)).toBe(
      true,
    )
    expect(
      isDueWithin48h(task({ deadline: new Date(now + hours(48) + 1000).toISOString() }), now),
    ).toBe(false)
    expect(isDueWithin48h(task({ deadline: new Date(now).toISOString() }), now)).toBe(true)
    expect(isDueWithin48h(task({ deadline: new Date(now - 1).toISOString() }), now)).toBe(false)
    expect(
      isDueWithin48h(
        task({ deadline: new Date(now + hours(2)).toISOString(), status: 'done' }),
        now,
      ),
    ).toBe(false)
  })
})

describe('today work', () => {
  it('includes overdue work but excludes tomorrow and finished work', () => {
    expect(isWorkForToday(task({ deadline: new Date(now - hours(3)).toISOString() }), now)).toBe(
      true,
    )
    expect(isWorkForToday(task({ deadline: new Date(now + hours(3)).toISOString() }), now)).toBe(
      true,
    )
    expect(isWorkForToday(task({ deadline: new Date(now + hours(30)).toISOString() }), now)).toBe(
      false,
    )
    expect(
      isWorkForToday(
        task({ deadline: new Date(now - hours(3)).toISOString(), status: 'done' }),
        now,
      ),
    ).toBe(false)
  })
})

describe('completion and time labels', () => {
  it('describes early, on-time and late completions', () => {
    const deadline = new Date(2026, 11, 10, 23, 59).toISOString()
    expect(completedLabel(new Date(2026, 11, 8, 12, 0).toISOString(), deadline)).toBe(
      'Done · 2 days early',
    )
    expect(completedLabel(new Date(2026, 11, 10, 12, 0).toISOString(), deadline)).toBe(
      'Done · on time',
    )
    expect(completedLabel(new Date(2026, 11, 12, 12, 0).toISOString(), deadline)).toBe(
      'Done · 2 days late',
    )
    expect(completedLabel(null, deadline)).toBe('Done')
  })

  it('clamps elapsed progress between 0 and 100', () => {
    const created = new Date(now - hours(10)).toISOString()
    const deadline = new Date(now + hours(10)).toISOString()
    expect(timeProgress(created, deadline, now)).toBe(50)
    expect(timeProgress(created, deadline, now - hours(20))).toBe(0)
    expect(timeProgress(created, deadline, now + hours(20))).toBe(100)
  })
})

describe('estimates', () => {
  it('parses common estimate formats', () => {
    expect(parseEstimate('45')).toBe(45)
    expect(parseEstimate('45 min')).toBe(45)
    expect(parseEstimate('1h 30m')).toBe(90)
    expect(parseEstimate('1.5h')).toBe(90)
    expect(parseEstimate('')).toBeNull()
    expect(parseEstimate('soon')).toBeNull()
  })

  it('formats minutes into a short label', () => {
    expect(formatEstimate(90)).toBe('1h 30m')
    expect(formatEstimate(120)).toBe('2h')
    expect(formatEstimate(15)).toBe('15 min')
    expect(formatEstimate(null)).toBe('0 min')
  })
})
