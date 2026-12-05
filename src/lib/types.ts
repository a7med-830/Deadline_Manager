import type { Database } from './database.types'

export type Group = Database['public']['Tables']['groups']['Row']
export type Member = Database['public']['Tables']['members']['Row']
export type TaskRow = Database['public']['Tables']['tasks']['Row']

export type TaskStatus = 'todo' | 'doing' | 'done'
export type TaskPriority = 'urgent' | 'normal'
export type TaskType = 'assignment' | 'project' | 'exam'

export type Task = Omit<TaskRow, 'status' | 'priority' | 'type'> & {
  status: TaskStatus
  priority: TaskPriority
  type: TaskType
}

export type TaskInput = {
  title: string
  course: string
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

export type MemberWithTasks = {
  member: Member
  tasks: Task[]
  done: number
  total: number
  late: number
  percent: number
}

export function toTask(row: TaskRow): Task {
  return {
    ...row,
    status: row.status as TaskStatus,
    priority: row.priority as TaskPriority,
    type: row.type as TaskType,
  }
}
