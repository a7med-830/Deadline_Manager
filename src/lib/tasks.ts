import { isComplete, isOverdue, sortByDeadline } from './dates'
import type { Member, MemberWithTasks, Task, TaskPriority, TaskStatus } from './types'

export type BoardFilters = {
  courses: string[]
  statuses: TaskStatus[]
  assignees: string[]
  priorities: TaskPriority[]
}

export const emptyFilters: BoardFilters = {
  courses: [],
  statuses: [],
  assignees: [],
  priorities: [],
}

export function hasActiveFilters(filters: BoardFilters): boolean {
  return (
    filters.courses.length > 0 ||
    filters.statuses.length > 0 ||
    filters.assignees.length > 0 ||
    filters.priorities.length > 0
  )
}

export function matchesFilters(task: Task, filters: BoardFilters): boolean {
  if (filters.courses.length > 0 && !filters.courses.includes(task.course)) return false
  if (filters.statuses.length > 0 && !filters.statuses.includes(task.status)) return false
  if (filters.priorities.length > 0 && !filters.priorities.includes(task.priority)) return false
  if (filters.assignees.length > 0) {
    if (!task.assignee_id || !filters.assignees.includes(task.assignee_id)) return false
  }
  return true
}

export function progressFor(tasks: Task[]): { done: number; total: number; percent: number } {
  const total = tasks.length
  const done = tasks.filter(isComplete).length
  const percent = total === 0 ? 0 : Math.round((done / total) * 100)
  return { done, total, percent }
}

export function topLevel(tasks: Task[]): Task[] {
  return tasks.filter((task) => task.parent_task_id === null)
}

export function subtasksOf(tasks: Task[], parentId: string): Task[] {
  return sortByDeadline(tasks.filter((task) => task.parent_task_id === parentId))
}

export function membersWithTasks(
  members: Member[],
  tasks: Task[],
  now: number = Date.now(),
): MemberWithTasks[] {
  const top = topLevel(tasks)

  return members
    .map((member) => {
      const mine = sortByDeadline(top.filter((task) => task.assignee_id === member.user_id))
      const progress = progressFor(mine)
      return {
        member,
        tasks: mine,
        done: progress.done,
        total: progress.total,
        late: mine.filter((task) => isOverdue(task, now)).length,
        percent: progress.percent,
      }
    })
    .sort((a, b) => b.percent - a.percent || a.member.display_name.localeCompare(b.member.display_name))
}

export function lateTasks(tasks: Task[], now: number = Date.now()): Task[] {
  return sortByDeadline(topLevel(tasks).filter((task) => isOverdue(task, now)))
}

export function uniqueCourses(tasks: Task[]): string[] {
  const courses = new Set<string>()
  for (const task of tasks) {
    const course = task.course.trim()
    if (course) courses.add(course)
  }
  return [...courses].sort((a, b) => a.localeCompare(b))
}

export function splitAcross(tasks: Task[]): number {
  const people = new Set<string>()
  for (const task of tasks) {
    if (task.assignee_id) people.add(task.assignee_id)
  }
  return people.size
}
