import { describe, expect, it } from 'vitest'
import {
  emptyFilters,
  matchesFilters,
  membersWithTasks,
  progressFor,
  topLevel,
  type BoardFilters,
} from './tasks'
import type { Member, Task } from './types'

const now = new Date(2026, 11, 4, 12, 0, 0).getTime()

function task(overrides: Partial<Task> = {}): Task {
  return {
    id: Math.random().toString(36).slice(2),
    group_id: 'group-1',
    title: 'Task',
    type: 'assignment',
    course_id: 'course-1',
    course: 'CS201',
    course_color: 'ink',
    deadline: new Date(now + 24 * 60 * 60 * 1000).toISOString(),
    status: 'todo',
    priority: 'normal',
    estimate_minutes: null,
    assignee_id: 'user-1',
    link: null,
    notes: null,
    parent_task_id: null,
    completed_at: null,
    created_by: 'user-1',
    created_at: new Date(now - 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(now).toISOString(),
    ...overrides,
  }
}

function member(userId: string, name: string): Member {
  return {
    user_id: userId,
    group_id: 'group-1',
    display_name: name,
    joined_at: new Date(now).toISOString(),
  }
}

describe('progressFor', () => {
  it('counts done tasks and rounds the percentage', () => {
    const tasks = [
      task({ status: 'done' }),
      task({ status: 'done' }),
      task({ status: 'doing' }),
      task({ status: 'todo' }),
    ]
    expect(progressFor(tasks)).toEqual({ done: 2, total: 4, percent: 50 })
    expect(progressFor([])).toEqual({ done: 0, total: 0, percent: 0 })
  })

  it('rounds to the nearest whole percent', () => {
    expect(progressFor([task({ status: 'done' }), task(), task()]).percent).toBe(33)
  })
})

describe('membersWithTasks', () => {
  it('only counts top-level tasks and sorts by completion', () => {
    const people = [member('user-1', 'Ahmed'), member('user-2', 'Mariam')]
    const tasks = [
      task({ id: 'a1', assignee_id: 'user-1', status: 'done' }),
      task({ id: 'a2', assignee_id: 'user-1', status: 'todo' }),
      task({ id: 'm1', assignee_id: 'user-2', status: 'done' }),
      task({ id: 'm2', assignee_id: 'user-2', status: 'done' }),
      task({ id: 'child', assignee_id: 'user-1', parent_task_id: 'a1', status: 'todo' }),
      task({ id: 'anyone', assignee_id: null }),
    ]

    const rows = membersWithTasks(people, tasks, now)

    expect(rows.map((row) => row.member.display_name)).toEqual(['Mariam', 'Ahmed'])
    expect(rows[0]).toMatchObject({ done: 2, total: 2, percent: 100 })
    expect(rows[1]).toMatchObject({ done: 1, total: 2, percent: 50 })
  })

  it('counts late tasks per member', () => {
    const people = [member('user-1', 'Ahmed')]
    const tasks = [
      task({ assignee_id: 'user-1', deadline: new Date(now - 1000).toISOString() }),
      task({ assignee_id: 'user-1', deadline: new Date(now + 1000).toISOString() }),
    ]
    expect(membersWithTasks(people, tasks, now)[0].late).toBe(1)
  })
})

describe('board filters', () => {
  it('returns everything when empty', () => {
    const filters = emptyFilters
    expect(matchesFilters(task(), filters)).toBe(true)
  })

  it('combines course, status, priority and assignee filters', () => {
    const filters: BoardFilters = {
      courses: ['CS201'],
      statuses: ['doing'],
      priorities: ['urgent'],
      assignees: ['user-1'],
    }
    expect(
      matchesFilters(
        task({ course: 'CS201', status: 'doing', priority: 'urgent', assignee_id: 'user-1' }),
        filters,
      ),
    ).toBe(true)
    expect(matchesFilters(task({ course: 'MATH101' }), filters)).toBe(false)
    expect(matchesFilters(task({ status: 'todo' }), filters)).toBe(false)
    expect(matchesFilters(task({ priority: 'normal' }), filters)).toBe(false)
    expect(matchesFilters(task({ assignee_id: 'user-2' }), filters)).toBe(false)
    expect(matchesFilters(task({ assignee_id: null }), filters)).toBe(false)
  })
})

describe('topLevel', () => {
  it('drops subtasks', () => {
    const parent = task({ id: 'parent' })
    const child = task({ id: 'child', parent_task_id: 'parent' })
    expect(topLevel([parent, child]).map((item) => item.id)).toEqual(['parent'])
  })
})
