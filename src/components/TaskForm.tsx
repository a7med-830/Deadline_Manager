import { useMemo, useState, type FormEvent } from 'react'
import { errorMessage } from '../lib/errors'
import {
  defaultDeadline,
  formatDue,
  parseEstimate,
  toDateTimeInput,
} from '../lib/dates'
import type { Task, TaskPriority, TaskStatus, TaskType } from '../lib/types'
import { useWorkspace } from '../context/WorkspaceContext'
import { useAuth } from '../context/AuthContext'
import { Avatar } from './Avatar'
import { Icon } from './Icon'

const TYPES: { value: TaskType; label: string }[] = [
  { value: 'assignment', label: 'Assignment' },
  { value: 'project', label: 'Project' },
  { value: 'exam', label: 'Exam' },
]

const STATUSES: { value: TaskStatus; label: string }[] = [
  { value: 'todo', label: 'To do' },
  { value: 'doing', label: 'Doing' },
  { value: 'done', label: 'Done' },
]

function normalizeLink(value: string): { link: string | null; valid: boolean } {
  const trimmed = value.trim()
  if (!trimmed) return { link: null, valid: true }
  const candidate = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  try {
    const url = new URL(candidate)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return { link: null, valid: false }
    if (!url.hostname.includes('.')) return { link: null, valid: false }
    return { link: candidate, valid: true }
  } catch {
    return { link: null, valid: false }
  }
}

export function TaskForm({
  task,
  parentTask,
  onDone,
  onDeleted,
}: {
  task?: Task
  parentTask?: Task | null
  onDone: () => void
  onDeleted?: () => void
}) {
  const { members, courses, saveTask, deleteTask, ensureCourse } = useWorkspace()
  const { user } = useAuth()
  const editing = Boolean(task)

  const [title, setTitle] = useState(task?.title ?? '')
  const [course, setCourse] = useState(task?.course ?? parentTask?.course ?? '')
  const [customCourse, setCustomCourse] = useState(false)
  const [deadline, setDeadline] = useState(
    toDateTimeInput(task?.deadline ?? parentTask?.deadline ?? defaultDeadline()),
  )
  const [type, setType] = useState<TaskType>(task?.type ?? 'assignment')
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? 'todo')
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? 'normal')
  const [estimate, setEstimate] = useState(
    task?.estimate_minutes ? String(task.estimate_minutes) : '',
  )
  const [assignee, setAssignee] = useState<string | null>(
    task?.assignee_id ?? user?.id ?? null,
  )
  const [link, setLink] = useState(task?.link ?? '')
  const [notes, setNotes] = useState(task?.notes ?? '')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const courseNames = useMemo(() => courses.map((item) => item.name), [courses])
  const deadlinePreview = useMemo(() => {
    const parsed = new Date(deadline)
    return Number.isNaN(parsed.getTime()) ? '' : formatDue(parsed.toISOString())
  }, [deadline])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const cleanTitle = title.trim()
    if (!cleanTitle) {
      setError('Give the task a title.')
      return
    }

    const due = new Date(deadline)
    if (!deadline || Number.isNaN(due.getTime())) {
      setError('Choose a deadline date and time.')
      return
    }

    let minutes: number | null = null
    if (estimate.trim()) {
      minutes = parseEstimate(estimate)
      if (minutes === null || minutes < 1) {
        setError('Estimate should look like 45 or 1h 30m.')
        return
      }
      if (minutes > 100000) {
        setError('That estimate is too large.')
        return
      }
    }

    const normalized = normalizeLink(link)
    if (!normalized.valid) {
      setError('Enter a valid link, for example a Drive or Notion URL.')
      return
    }

    setBusy(true)
    try {
      const courseRow = course.trim() ? await ensureCourse(course) : null
      await saveTask(
        {
          title: cleanTitle,
          course_id: courseRow?.id ?? null,
          deadline: due.toISOString(),
          type,
          status,
          priority,
          estimate_minutes: minutes,
          assignee_id: assignee,
          link: normalized.link,
          notes: notes.trim() ? notes.trim().slice(0, 5000) : null,
          parent_task_id: task?.parent_task_id ?? parentTask?.id ?? null,
        },
        task?.id,
      )
      onDone()
    } catch (cause) {
      setError(errorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!task) return
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }
    setBusy(true)
    try {
      await deleteTask(task.id)
      onDeleted?.()
      onDone()
    } catch (cause) {
      setError(errorMessage(cause))
      setBusy(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      onChange={() => {
        if (error) setError(null)
      }}
      className="px-6 pb-7 pt-3 sm:px-7"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-[22px] font-bold tracking-[-0.5px]">
            {editing ? 'Edit task' : parentTask ? 'New subtask' : 'New task'}
          </h2>
          {parentTask && (
            <p className="mt-1 truncate text-[13px] text-muted">in {parentTask.title}</p>
          )}
        </div>
        <button type="button" className="icon-button -mr-2" onClick={onDone} aria-label="Close">
          <Icon name="x" size={19} />
        </button>
      </div>

      <div className="mt-5 space-y-5">
        <div>
          <label className="section-label mb-2 block" htmlFor="task-title">
            Title
          </label>
          <input
            id="task-title"
            className="field"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Database report"
            maxLength={200}
            autoFocus
          />
        </div>

        <div>
          <span className="section-label mb-2 block">Course</span>
          <div className="flex flex-wrap items-center gap-2">
            {courseNames.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setCourse(course === item ? '' : item)
                  setCustomCourse(false)
                }}
                className={`chip px-3 py-1.5 text-[12px] ${
                  course === item ? 'bg-ink text-surface' : 'chip-default'
                }`}
              >
                {item}
              </button>
            ))}
            {course && !courseNames.includes(course) && (
              <span className="chip bg-ink px-3 py-1.5 text-[12px] text-surface">{course}</span>
            )}
            <button
              type="button"
              onClick={() => setCustomCourse((value) => !value)}
              className="chip chip-outline px-3 py-1.5 text-[12px]"
            >
              <Icon name="plus" size={12} strokeWidth={2.4} />
              Course
            </button>
            {course && (
              <button
                type="button"
                onClick={() => {
                  setCourse('')
                  setCustomCourse(false)
                }}
                className="text-[12px] font-semibold text-muted underline-offset-2 hover:underline"
              >
                Clear
              </button>
            )}
          </div>
          {customCourse && (
            <input
              className="field mt-2"
              value={course}
              onChange={(event) => setCourse(event.target.value.toUpperCase())}
              placeholder="Course code, e.g. CS201"
              maxLength={40}
            />
          )}
        </div>

        <div>
          <span className="section-label mb-2 block">Type</span>
          <div className="flex flex-wrap gap-2">
            {TYPES.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setType(item.value)}
                className={`chip px-3 py-1.5 text-[12px] ${
                  type === item.value ? 'bg-ink text-surface' : 'chip-default'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="section-label mb-2 block" htmlFor="task-deadline">
              Deadline
            </label>
            <input
              id="task-deadline"
              type="datetime-local"
              className="field"
              value={deadline}
              onChange={(event) => setDeadline(event.target.value)}
            />
            {deadlinePreview && <p className="mt-1.5 px-1 text-[12px] text-muted">{deadlinePreview}</p>}
          </div>
          <div>
            <span className="section-label mb-2 block">Priority</span>
            <div className="grid grid-cols-2 gap-1 rounded-[20px] bg-chip p-1">
              {(['urgent', 'normal'] as TaskPriority[]).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setPriority(value)}
                  className={`h-10 rounded-[16px] text-[13px] font-semibold capitalize transition-colors ${
                    priority === value ? 'bg-ink text-surface' : 'text-muted hover:text-ink'
                  }`}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>
        </div>

        {editing && (
          <div>
            <span className="section-label mb-2 block">Status</span>
            <div className="grid grid-cols-3 gap-2">
              {STATUSES.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setStatus(item.value)}
                  className={`h-10 rounded-[16px] text-[13px] font-semibold transition-colors ${
                    status === item.value
                      ? 'bg-ink text-surface'
                      : 'bg-chip text-muted hover:text-ink'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div>
            <label className="section-label mb-2 block" htmlFor="task-estimate">
              Estimate
            </label>
            <input
              id="task-estimate"
              className="field"
              value={estimate}
              onChange={(event) => setEstimate(event.target.value)}
              placeholder="45 min"
              inputMode="text"
              maxLength={16}
            />
          </div>
          <div>
            <span className="section-label mb-2 block">Assignee</span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAssignee(null)}
                className={`chip h-9 px-3 text-[12px] ${
                  assignee === null ? 'bg-ink text-surface' : 'chip-default'
                }`}
              >
                Anyone
              </button>
              {members.map((member) => (
                <button
                  key={member.user_id}
                  type="button"
                  onClick={() => setAssignee(member.user_id)}
                  aria-label={`Assign to ${member.display_name}`}
                  title={member.display_name}
                  className={`rounded-full transition-shadow ${
                    assignee === member.user_id
                      ? 'ring-2 ring-ink ring-offset-2 ring-offset-surface'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  <Avatar name={member.display_name} size={30} />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="section-label mb-2 block" htmlFor="task-link">
            Link
          </label>
          <input
            id="task-link"
            className="field"
            value={link}
            onChange={(event) => setLink(event.target.value)}
            placeholder="Paste a Drive or Notion link"
            inputMode="url"
            maxLength={2000}
          />
        </div>

        <div>
          <label className="section-label mb-2 block" htmlFor="task-notes">
            Notes
          </label>
          <textarea
            id="task-notes"
            className="field min-h-[84px] resize-none"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Anything worth remembering"
            maxLength={5000}
          />
        </div>

        {error && (
          <p className="flex items-start gap-2 rounded-[14px] bg-urgent/10 px-4 py-3 text-[13px] font-medium text-urgent">
            <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
            {error}
          </p>
        )}

        <div className="flex items-center gap-2 pt-1">
          <button type="submit" className="btn-primary flex-1" disabled={busy}>
            {busy ? 'Saving…' : editing ? 'Save changes' : 'Add task'}
          </button>
          {editing && (
            <button
              type="button"
              onClick={() => void handleDelete()}
              disabled={busy}
              className={`btn-secondary px-4 ${
                confirmDelete ? 'border-urgent text-urgent' : 'text-muted'
              }`}
            >
              <Icon name="trash" size={16} />
              {confirmDelete ? 'Confirm' : 'Delete'}
            </button>
          )}
        </div>
      </div>
    </form>
  )
}
