import { Link } from 'react-router-dom'
import { completedLabel, formatDue, isDueWithin48h, isOverdue } from '../lib/dates'
import type { Task } from '../lib/types'
import { useWorkspace } from '../context/WorkspaceContext'
import { CourseChip } from './CourseChip'
import { StatusToggle } from './StatusToggle'

export function TaskRow({
  task,
  compact = false,
  hideCourse = false,
}: {
  task: Task
  compact?: boolean
  hideCourse?: boolean
}) {
  const { setTaskStatus } = useWorkspace()
  const done = task.status === 'done'
  const urgent = !done && (isOverdue(task) || isDueWithin48h(task))

  return (
    <div className={`flex items-center gap-3 ${compact ? 'px-4' : 'px-5'}`}>
      <StatusToggle
        status={task.status}
        size={compact ? 20 : 22}
        label={done ? `Reopen ${task.title}` : `Mark ${task.title} done`}
        onToggle={() => {
          void setTaskStatus(task.id, done ? 'todo' : 'done').catch(() => undefined)
        }}
      />
      <Link
        to={`/task/${task.id}`}
        className={`flex min-w-0 flex-1 items-center gap-3 ${compact ? 'py-2.5' : 'py-3.5'}`}
      >
        <span className="min-w-0 flex-1">
          <span
            className={`block truncate font-semibold ${compact ? 'text-[14px]' : 'text-[15px]'} ${
              done ? 'text-muted line-through' : ''
            }`}
          >
            {task.title}
          </span>
          <span
            className={`mt-0.5 block truncate text-[12.5px] ${
              done ? 'text-muted' : urgent ? 'text-urgent' : 'text-muted'
            }`}
          >
            {done ? completedLabel(task.completed_at, task.deadline) : formatDue(task.deadline)}
          </span>
        </span>
        {!hideCourse && task.course.trim() && (
          <CourseChip course={task.course} color={task.course_color} className="shrink-0" />
        )}
      </Link>
    </div>
  )
}
