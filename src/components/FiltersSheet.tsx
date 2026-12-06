import { useMemo, useState } from 'react'
import { courseColorValue } from '../lib/courses'
import {
  emptyFilters,
  matchesFilters,
  topLevel,
  uniqueCourses,
  type BoardFilters,
} from '../lib/tasks'
import type { Member, Task, TaskPriority, TaskStatus } from '../lib/types'
import { Avatar } from './Avatar'
import { Icon } from './Icon'
import { Sheet } from './Sheet'

const STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
  { value: 'todo', label: 'To do' },
  { value: 'doing', label: 'Doing' },
  { value: 'done', label: 'Done' },
]

const PRIORITY_OPTIONS: { value: TaskPriority; label: string }[] = [
  { value: 'urgent', label: 'Urgent' },
  { value: 'normal', label: 'Normal' },
]

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value]
}

export function FiltersSheet({
  open,
  onClose,
  tasks,
  members,
  value,
  onApply,
}: {
  open: boolean
  onClose: () => void
  tasks: Task[]
  members: Member[]
  value: BoardFilters
  onApply: (filters: BoardFilters) => void
}) {
  const [draft, setDraft] = useState<BoardFilters>(value)

  const courses = useMemo(() => uniqueCourses(tasks), [tasks])
  const count = useMemo(
    () => topLevel(tasks).filter((task) => matchesFilters(task, draft)).length,
    [tasks, draft],
  )

  return (
    <Sheet open={open} onClose={onClose} label="Filter tasks">
      <div className="px-6 pb-7 pt-3 sm:px-7">
        <div className="flex items-center justify-between">
          <h2 className="text-[22px] font-bold tracking-[-0.5px]">Filters</h2>
          <button
            type="button"
            onClick={() => setDraft(emptyFilters)}
            className="text-[13px] font-semibold text-muted hover:text-ink"
          >
            Reset
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {courses.length > 0 && (
            <div>
              <span className="section-label mb-2 block">Course</span>
              <div className="flex flex-wrap gap-2">
                {courses.map((course) => (
                  <button
                    key={course}
                    type="button"
                    onClick={() => setDraft((current) => ({ ...current, courses: toggle(current.courses, course) }))}
                    className={`chip gap-1.5 px-3 py-1.5 text-[12px] ${
                      draft.courses.includes(course) ? 'bg-ink text-surface' : 'chip-default'
                    }`}
                  >
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor: courseColorValue(
                          tasks.find((task) => task.course === course)?.course_color ?? 'ink',
                        ),
                      }}
                    />
                    {course}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <span className="section-label mb-2 block">Status</span>
            <div className="flex flex-wrap gap-2">
              {STATUS_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() =>
                    setDraft((current) => ({
                      ...current,
                      statuses: toggle(current.statuses, option.value),
                    }))
                  }
                  className={`chip px-3 py-1.5 text-[12px] ${
                    draft.statuses.includes(option.value)
                      ? 'bg-ink text-surface'
                      : 'chip-default'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {members.length > 1 && (
            <div>
              <span className="section-label mb-2 block">Assignee</span>
              <div className="flex flex-wrap items-center gap-2">
                {members.map((member) => {
                  const selected = draft.assignees.includes(member.user_id)
                  return (
                    <button
                      key={member.user_id}
                      type="button"
                      title={member.display_name}
                      aria-label={member.display_name}
                      onClick={() =>
                        setDraft((current) => ({
                          ...current,
                          assignees: toggle(current.assignees, member.user_id),
                        }))
                      }
                      className={`rounded-full transition-shadow ${
                        selected
                          ? 'ring-2 ring-ink ring-offset-2 ring-offset-surface'
                          : 'opacity-75 hover:opacity-100'
                      }`}
                    >
                      <Avatar name={member.display_name} size={32} />
                    </button>
                  )
                })}
                <button
                  type="button"
                  onClick={() => setDraft((current) => ({ ...current, assignees: [] }))}
                  className={`ml-1 text-[12px] font-semibold ${
                    draft.assignees.length === 0 ? 'text-ink' : 'text-muted hover:text-ink'
                  }`}
                >
                  Anyone
                </button>
              </div>
            </div>
          )}

          <div>
            <span className="section-label mb-2 block">Priority</span>
            <div className="flex flex-wrap gap-2">
              {PRIORITY_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() =>
                    setDraft((current) => ({
                      ...current,
                      priorities: toggle(current.priorities, option.value),
                    }))
                  }
                  className={`chip px-3 py-1.5 text-[12px] capitalize ${
                    draft.priorities.includes(option.value)
                      ? option.value === 'urgent'
                        ? 'bg-urgent text-on-urgent'
                        : 'bg-ink text-surface'
                      : option.value === 'urgent'
                        ? 'chip-urgent'
                        : 'chip-default'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          className="btn-primary mt-7 w-full"
          onClick={() => {
            onApply(draft)
            onClose()
          }}
        >
          Show {count} {count === 1 ? 'task' : 'tasks'}
          <Icon name="filter" size={16} />
        </button>
      </div>
    </Sheet>
  )
}
