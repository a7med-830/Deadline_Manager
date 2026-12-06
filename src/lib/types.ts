import type { Database } from './database.types'

export type Group = Database['public']['Tables']['groups']['Row']
export type Member = Database['public']['Tables']['members']['Row']
export type TaskRow = Database['public']['Tables']['tasks']['Row']
export type Course = Database['public']['Tables']['courses']['Row']
export type CourseNote = Database['public']['Tables']['course_notes']['Row']
export type CourseLink = Database['public']['Tables']['course_links']['Row']
export type ClassRow = Database['public']['Tables']['classes']['Row']
export type TaskComment = Database['public']['Tables']['task_comments']['Row']
export type LeaderboardEntry = Database['public']['Functions']['group_leaderboard']['Returns'][number]

export type TaskStatus = 'todo' | 'doing' | 'done'
export type TaskPriority = 'urgent' | 'normal'
export type TaskType = 'assignment' | 'project' | 'exam'
export type ClassKind = 'lecture' | 'section' | 'lab'

export type Task = Omit<TaskRow, 'status' | 'priority' | 'type'> & {
  status: TaskStatus
  priority: TaskPriority
  type: TaskType
  /** Derived from courses.name so existing course labels keep working. */
  course: string
  /** Derived from courses.color. */
  course_color: string
}

export type TaskInput = {
  title: string
  course_id: string | null
  deadline: string
  priority: TaskPriority
  estimate_minutes: number | null
  assignee_id: string | null
  link: string | null
  notes?: string | null
  type?: TaskType
  status?: TaskStatus
  parent_task_id?: string | null
}

export type CourseInput = {
  name: string
  color: string
}

export type ClassInput = {
  course_id: string
  day: number
  start_time: string
  end_time: string
  location: string | null
  kind: ClassKind
}

export type MemberWithTasks = {
  member: Member
  tasks: Task[]
  done: number
  total: number
  late: number
  percent: number
}

type TaskJoin = Pick<TaskRow, 'status' | 'priority' | 'type'> & TaskRow & {
  courses?: { name: string; color: string } | null
}

export function toTask(row: TaskJoin): Task {
  const { courses, ...rest } = row
  return {
    ...rest,
    status: row.status as TaskStatus,
    priority: row.priority as TaskPriority,
    type: row.type as TaskType,
    course: courses?.name ?? '',
    course_color: courses?.color ?? 'ink',
  }
}
