import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useWorkspace } from '../context/WorkspaceContext'
import { CLASS_KINDS, WEEKDAYS } from '../lib/schedule'
import { errorMessage } from '../lib/errors'
import type { ClassKind, ClassRow } from '../lib/types'
import { Icon } from './Icon'

export function ClassForm({
  classRow,
  defaultDay = 1,
  onDone,
}: {
  classRow?: ClassRow
  defaultDay?: number
  onDone: () => void
}) {
  const { courses, saveClass, deleteClass } = useWorkspace()
  const editing = Boolean(classRow)

  const [courseId, setCourseId] = useState(classRow?.course_id ?? courses[0]?.id ?? '')
  const [day, setDay] = useState(classRow?.day ?? defaultDay)
  const [kind, setKind] = useState<ClassKind>((classRow?.kind as ClassKind) ?? 'lecture')
  const [start, setStart] = useState(classRow?.start_time.slice(0, 5) ?? '09:00')
  const [end, setEnd] = useState(classRow?.end_time.slice(0, 5) ?? '10:00')
  const [location, setLocation] = useState(classRow?.location ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!courseId) {
      setError('Pick a course first.')
      return
    }
    if (end <= start) {
      setError('The end time should be after the start time.')
      return
    }

    setError(null)
    setBusy(true)
    try {
      await saveClass(
        {
          course_id: courseId,
          day,
          start_time: `${start}:00`,
          end_time: `${end}:00`,
          location: location.trim() ? location.trim().slice(0, 80) : null,
          kind,
        },
        classRow?.id,
      )
      onDone()
    } catch (cause) {
      setError(errorMessage(cause))
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!classRow) return
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }
    setBusy(true)
    try {
      await deleteClass(classRow.id)
      onDone()
    } catch (cause) {
      setError(errorMessage(cause))
      setBusy(false)
    }
  }

  if (courses.length === 0) {
    return (
      <div className="px-6 pb-8 pt-4 sm:px-7">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-[22px] font-bold tracking-[-0.5px]">Add a class</h2>
          <button type="button" className="icon-button -mr-2" onClick={onDone} aria-label="Close">
            <Icon name="x" size={19} />
          </button>
        </div>
        <p className="mt-4 text-[14px] leading-relaxed text-muted">
          Classes belong to a course. Add a course first, then come back to build your week.
        </p>
        <Link to="/courses" onClick={onDone} className="btn-primary mt-5 w-full">
          Go to courses
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="px-6 pb-7 pt-3 sm:px-7">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-[22px] font-bold tracking-[-0.5px]">
            {editing ? 'Edit class' : 'Add a class'}
          </h2>
          <p className="mt-1 text-[13px] text-muted">Repeats every week.</p>
        </div>
        <button type="button" className="icon-button -mr-2" onClick={onDone} aria-label="Close">
          <Icon name="x" size={19} />
        </button>
      </div>

      <div className="mt-5 space-y-5">
        <div>
          <label className="section-label mb-2 block" htmlFor="class-course">
            Course
          </label>
          <select
            id="class-course"
            className="field"
            value={courseId}
            onChange={(event) => setCourseId(event.target.value)}
          >
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <span className="section-label mb-2 block">Day</span>
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
            {WEEKDAYS.map((item) => (
              <button
                key={item.day}
                type="button"
                onClick={() => setDay(item.day)}
                className={`h-9 rounded-[13px] text-[12px] font-semibold transition-colors ${
                  day === item.day ? 'bg-ink text-surface' : 'bg-chip text-muted hover:text-ink'
                }`}
              >
                {item.short}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="section-label mb-2 block" htmlFor="class-start">
              Starts
            </label>
            <input
              id="class-start"
              type="time"
              className="field"
              value={start}
              onChange={(event) => setStart(event.target.value)}
            />
          </div>
          <div>
            <label className="section-label mb-2 block" htmlFor="class-end">
              Ends
            </label>
            <input
              id="class-end"
              type="time"
              className="field"
              value={end}
              onChange={(event) => setEnd(event.target.value)}
            />
          </div>
        </div>

        <div>
          <span className="section-label mb-2 block">Kind</span>
          <div className="flex flex-wrap gap-2">
            {CLASS_KINDS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setKind(item.value)}
                className={`chip px-3 py-1.5 text-[12px] ${
                  kind === item.value ? 'bg-ink text-surface' : 'chip-default'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="section-label mb-2 block" htmlFor="class-location">
            Location
          </label>
          <input
            id="class-location"
            className="field"
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            placeholder="Hall B, Room 204…"
            maxLength={80}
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
            {busy ? 'Saving…' : editing ? 'Save changes' : 'Add class'}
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
      </div>
    </form>
  )
}
