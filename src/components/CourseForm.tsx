import { useState, type FormEvent } from 'react'
import { useWorkspace } from '../context/WorkspaceContext'
import { COURSE_COLORS, COURSE_COLOR_LABELS, courseColorValue } from '../lib/courses'
import { errorMessage } from '../lib/errors'
import type { Course } from '../lib/types'
import { Icon } from './Icon'

export function CourseForm({
  course,
  onDone,
}: {
  course?: Course
  onDone: () => void
}) {
  const { saveCourse, deleteCourse } = useWorkspace()
  const editing = Boolean(course)

  const [name, setName] = useState(course?.name ?? '')
  const [color, setColor] = useState(course?.color ?? 'ink')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const clean = name.trim()
    if (!clean) {
      setError('Give the course a name.')
      return
    }

    setError(null)
    setBusy(true)
    try {
      await saveCourse({ name: clean, color }, course?.id)
      onDone()
    } catch (cause) {
      setError(errorMessage(cause))
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!course) return
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }
    setBusy(true)
    try {
      await deleteCourse(course.id)
      onDone()
    } catch (cause) {
      setError(errorMessage(cause))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="px-6 pb-7 pt-3 sm:px-7">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-[22px] font-bold tracking-[-0.5px]">
            {editing ? 'Edit course' : 'New course'}
          </h2>
          <p className="mt-1 text-[13px] text-muted">
            Courses group tasks, notes, links and classes.
          </p>
        </div>
        <button type="button" className="icon-button -mr-2" onClick={onDone} aria-label="Close">
          <Icon name="x" size={19} />
        </button>
      </div>

      <div className="mt-5 space-y-5">
        <div>
          <label className="section-label mb-2 block" htmlFor="course-name">
            Name
          </label>
          <input
            id="course-name"
            className="field"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. CS201 Databases"
            maxLength={60}
            autoFocus
          />
        </div>

        <div>
          <span className="section-label mb-2 block">Colour</span>
          <div className="flex flex-wrap gap-2.5">
            {COURSE_COLORS.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setColor(value)}
                aria-label={COURSE_COLOR_LABELS[value]}
                aria-pressed={color === value}
                className={`grid h-9 w-9 place-items-center rounded-full transition-shadow ${
                  color === value ? 'ring-2 ring-ink ring-offset-2 ring-offset-surface' : ''
                }`}
                style={{ backgroundColor: courseColorValue(value) }}
              >
                {color === value && <Icon name="check" size={15} className="text-white" strokeWidth={3} />}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <p className="flex items-start gap-2 rounded-[14px] bg-urgent/10 px-4 py-3 text-[13px] font-medium text-urgent">
            <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
            {error}
          </p>
        )}

        <div className="flex items-center gap-2 pt-1">
          <button type="submit" className="btn-primary flex-1" disabled={busy}>
            {busy ? 'Saving…' : editing ? 'Save changes' : 'Add course'}
          </button>
          {editing && (
            <button
              type="button"
              onClick={() => void handleDelete()}
              disabled={busy}
              className={`btn-secondary px-4 ${confirmDelete ? 'border-urgent text-urgent' : 'text-muted'}`}
            >
              <Icon name="trash" size={16} />
              {confirmDelete ? 'Confirm' : 'Delete'}
            </button>
          )}
        </div>
        {editing && (
          <p className="text-[11.5px] leading-relaxed text-muted">
            Deleting a course keeps its tasks, but removes their course label, notes, links and
            classes.
          </p>
        )}
      </div>
    </form>
  )
}
