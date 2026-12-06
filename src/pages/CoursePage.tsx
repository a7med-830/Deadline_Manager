/* eslint-disable react-hooks/set-state-in-effect -- notes and links are loaded from Supabase */
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useWorkspace } from '../context/WorkspaceContext'
import { supabase } from '../lib/supabase'
import { errorMessage } from '../lib/errors'
import { courseColorValue } from '../lib/courses'
import { format, formatDistanceToNowStrict } from 'date-fns'
import { isOverdue } from '../lib/dates'
import { classDuration, courseFor, formatClassTime, nextClassOccurrence } from '../lib/schedule'
import type { CourseLink, CourseNote } from '../lib/types'
import { CourseForm } from '../components/CourseForm'
import { EmptyState } from '../components/EmptyState'
import { Icon } from '../components/Icon'
import { Sheet } from '../components/Sheet'
import { TaskRow } from '../components/TaskRow'

function NoteForm({ courseId, onDone }: { courseId: string; onDone: () => void }) {
  const { activeGroupId } = useWorkspace()
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!activeGroupId) return
    if (!title.trim()) {
      setError('Give the note a title.')
      return
    }
    setBusy(true)
    try {
      const { error: insertError } = await supabase.from('course_notes').insert({
        group_id: activeGroupId,
        course_id: courseId,
        title: title.trim(),
        body: body.trim() ? body.trim() : null,
      })
      if (insertError) throw insertError
      onDone()
    } catch (cause) {
      setError(errorMessage(cause))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="px-6 pb-7 pt-3 sm:px-7">
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-[22px] font-bold tracking-[-0.5px]">New note</h2>
        <button type="button" className="icon-button -mr-2" onClick={onDone} aria-label="Close">
          <Icon name="x" size={19} />
        </button>
      </div>
      <div className="mt-5 space-y-4">
        <input
          className="field"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Note title"
          maxLength={120}
          autoFocus
        />
        <textarea
          className="field min-h-[120px] resize-none"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Anything the group should know"
          maxLength={8000}
        />
        {error && <p className="text-[13px] font-medium text-urgent">{error}</p>}
        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy ? 'Saving…' : 'Save note'}
        </button>
      </div>
    </form>
  )
}

function LinkForm({ courseId, onDone }: { courseId: string; onDone: () => void }) {
  const { activeGroupId } = useWorkspace()
  const [label, setLabel] = useState('')
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!activeGroupId) return
    if (!label.trim()) {
      setError('Give the link a label.')
      return
    }
    const candidate = /^[a-z][a-z0-9+.-]*:\/\//i.test(url.trim())
      ? url.trim()
      : `https://${url.trim()}`
    try {
      const parsed = new URL(candidate)
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('bad protocol')
    } catch {
      setError('Enter a valid web link.')
      return
    }

    setBusy(true)
    try {
      const { error: insertError } = await supabase.from('course_links').insert({
        group_id: activeGroupId,
        course_id: courseId,
        label: label.trim(),
        url: candidate.slice(0, 2000),
      })
      if (insertError) throw insertError
      onDone()
    } catch (cause) {
      setError(errorMessage(cause))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="px-6 pb-7 pt-3 sm:px-7">
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-[22px] font-bold tracking-[-0.5px]">New link</h2>
        <button type="button" className="icon-button -mr-2" onClick={onDone} aria-label="Close">
          <Icon name="x" size={19} />
        </button>
      </div>
      <div className="mt-5 space-y-4">
        <input
          className="field"
          value={label}
          onChange={(event) => setLabel(event.target.value)}
          placeholder="Label, e.g. Drive folder"
          maxLength={80}
          autoFocus
        />
        <input
          className="field"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="https://…"
          inputMode="url"
          maxLength={2000}
        />
        {error && <p className="text-[13px] font-medium text-urgent">{error}</p>}
        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy ? 'Saving…' : 'Save link'}
        </button>
      </div>
    </form>
  )
}

export function CoursePage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { tasks, courses, classes, activeGroupId, dataLoading } = useWorkspace()
  const course = courses.find((item) => item.id === id) ?? null

  const [notes, setNotes] = useState<CourseNote[]>([])
  const [links, setLinks] = useState<CourseLink[]>([])
  const [notesLoading, setNotesLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [addingNote, setAddingNote] = useState(false)
  const [addingLink, setAddingLink] = useState(false)
  const [openNote, setOpenNote] = useState<CourseNote | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!activeGroupId || !course) return
    let active = true
    setNotesLoading(true)

    void Promise.all([
      supabase
        .from('course_notes')
        .select('*')
        .eq('course_id', course.id)
        .order('updated_at', { ascending: false }),
      supabase
        .from('course_links')
        .select('*')
        .eq('course_id', course.id)
        .order('created_at', { ascending: true }),
    ])
      .then(([notesResult, linksResult]) => {
        if (!active) return
        if (notesResult.error) throw notesResult.error
        if (linksResult.error) throw linksResult.error
        setNotes(notesResult.data ?? [])
        setLinks(linksResult.data ?? [])
        setError(null)
      })
      .catch((cause) => {
        if (active) setError(errorMessage(cause))
      })
      .finally(() => {
        if (active) setNotesLoading(false)
      })

    return () => {
      active = false
    }
  }, [activeGroupId, course, reloadKey])

  const courseTasks = useMemo(
    () => (course ? tasks.filter((task) => task.course_id === course.id) : []),
    [course, tasks],
  )
  const late = courseTasks.filter((task) => isOverdue(task)).length
  const courseClasses = useMemo(
    () => (course ? classes.filter((classRow) => classRow.course_id === course.id) : []),
    [classes, course],
  )
  // eslint-disable-next-line react-hooks/purity -- one snapshot per render for the next-class card
  const next = nextClassOccurrence(courseClasses, Date.now())

  async function deleteNote(note: CourseNote) {
    const { error: deleteError } = await supabase.from('course_notes').delete().eq('id', note.id)
    if (deleteError) {
      setError(errorMessage(deleteError))
      return
    }
    setNotes((current) => current.filter((item) => item.id !== note.id))
    setOpenNote(null)
  }

  async function deleteLink(link: CourseLink) {
    const { error: deleteError } = await supabase.from('course_links').delete().eq('id', link.id)
    if (deleteError) {
      setError(errorMessage(deleteError))
      return
    }
    setLinks((current) => current.filter((item) => item.id !== link.id))
  }

  if (!course) {
    return (
      <div className="px-6 pb-10 pt-8 sm:px-8 lg:px-10 lg:pt-10 xl:px-12">
        <div className="mx-auto w-full max-w-[760px]">
          <button
            type="button"
            className="icon-button -ml-2"
            onClick={() => navigate('/courses')}
            aria-label="Back"
          >
            <Icon name="arrow-left" size={20} />
          </button>
          <div className="mt-6">
            {dataLoading ? (
              <div className="h-40 animate-pulse rounded-[20px] border border-line bg-chip/40" />
            ) : (
              <EmptyState
                icon="book"
                title="Course not found"
                description="It may have been deleted, or it belongs to another group."
                action={
                  <Link to="/courses" className="btn-primary">
                    Back to courses
                  </Link>
                }
              />
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="px-6 pb-10 pt-8 sm:px-8 lg:px-10 lg:pt-10 xl:px-12">
      <div className="mx-auto w-full max-w-[760px]">
        <div className="flex items-center justify-between">
          <button
            type="button"
            className="icon-button -ml-2"
            onClick={() => navigate('/courses')}
            aria-label="Back"
          >
            <Icon name="arrow-left" size={20} />
          </button>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="chip chip-outline h-9 px-3.5 text-[12.5px]"
          >
            Edit
          </button>
        </div>

        {error && (
          <p className="mt-4 flex items-start gap-2 rounded-[14px] bg-urgent/10 px-4 py-3 text-[13px] font-medium text-urgent">
            <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
            <span className="min-w-0 flex-1">{error}</span>
            <button
              type="button"
              className="shrink-0 font-semibold underline underline-offset-2"
              onClick={() => setReloadKey((value) => value + 1)}
            >
              Retry
            </button>
          </p>
        )}

        <div className="mt-4">
          <h1 className="flex items-center gap-2.5 text-[30px] font-bold leading-[1.08] tracking-[-1px] sm:text-[34px]">
            <span
              className="h-3 w-3 shrink-0 rounded-full"
              style={{ backgroundColor: courseColorValue(course.color) }}
            />
            <span className="min-w-0">{course.name}</span>
          </h1>
          <p className="mt-2 text-[13.5px] text-muted">
            {courseTasks.length} {courseTasks.length === 1 ? 'task' : 'tasks'} · {late} late ·{' '}
            {notes.length} {notes.length === 1 ? 'note' : 'notes'}
          </p>
        </div>

        <section className="mt-7">
          <p className="section-label mb-2 text-[11px] tracking-[1.4px]">Tasks</p>
          {courseTasks.length > 0 ? (
            <div className="card divide-y divide-line">
              {courseTasks.map((task) => (
                <TaskRow key={task.id} task={task} hideCourse />
              ))}
            </div>
          ) : (
            <p className="rounded-[16px] border border-dashed border-line px-4 py-5 text-center text-[13px] text-muted">
              No tasks tagged with this course yet.
            </p>
          )}
        </section>

        <section className="mt-7">
          <div className="mb-2 flex items-center justify-between">
            <p className="section-label text-[11px] tracking-[1.4px]">Notes</p>
            <button
              type="button"
              onClick={() => setAddingNote(true)}
              className="text-[12px] font-semibold text-muted hover:text-ink"
            >
              + Add note
            </button>
          </div>
          {notes.length > 0 ? (
            <div className="card divide-y divide-line">
              {notes.map((note) => (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => setOpenNote(note)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-chip/40"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold">{note.title}</span>
                    <span className="mt-0.5 block truncate text-[12px] text-muted">
                      Updated {formatDistanceToNowStrict(new Date(note.updated_at), { addSuffix: true })}
                    </span>
                  </span>
                  <Icon name="chevron-right" size={16} className="shrink-0 text-muted" />
                </button>
              ))}
            </div>
          ) : notesLoading ? (
            <div className="h-16 animate-pulse rounded-[20px] border border-line bg-chip/40" />
          ) : (
            <p className="rounded-[16px] border border-dashed border-line px-4 py-5 text-center text-[13px] text-muted">
              Keep the syllabus, exam scope or a cheat sheet here.
            </p>
          )}
        </section>

        <section className="mt-7">
          <div className="mb-2 flex items-center justify-between">
            <p className="section-label text-[11px] tracking-[1.4px]">Links</p>
            <button
              type="button"
              onClick={() => setAddingLink(true)}
              className="text-[12px] font-semibold text-muted hover:text-ink"
            >
              + Add link
            </button>
          </div>
          {links.length > 0 ? (
            <div className="space-y-2">
              {links.map((link) => (
                <div key={link.id} className="flex items-center gap-2">
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-[16px] bg-chip px-3.5 py-3 transition-colors hover:bg-line/60"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-surface text-ink">
                      <Icon name="link" size={15} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-semibold">{link.label}</span>
                      <span className="block truncate text-[11.5px] text-muted">{link.url}</span>
                    </span>
                    <Icon name="external" size={15} className="shrink-0 text-muted" />
                  </a>
                  <button
                    type="button"
                    onClick={() => void deleteLink(link)}
                    className="icon-button text-muted hover:text-urgent"
                    aria-label={`Remove ${link.label}`}
                  >
                    <Icon name="trash" size={16} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-[16px] border border-dashed border-line px-4 py-5 text-center text-[13px] text-muted">
              Add a Drive folder, Notion page or past exams.
            </p>
          )}
        </section>

        {next && (
          <section className="mt-7">
            <p className="section-label mb-2 text-[11px] tracking-[1.4px]">Next class</p>
            <Link
              to="/schedule"
              className="card flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-chip/40"
            >
              <span className="w-[72px] shrink-0 text-[13px] font-bold tabular-nums">
                {format(next.startsAt, 'EEE')}
                <br />
                {formatClassTime(next.classRow.start_time)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold">
                  {courseFor(next.classRow, courses)?.name ?? 'Class'}{' '}
                  {next.classRow.kind === 'lecture'
                    ? 'lecture'
                    : next.classRow.kind === 'section'
                      ? 'section'
                      : 'lab'}
                </span>
                <span className="mt-0.5 block truncate text-[12.5px] text-muted">
                  {[next.classRow.location, `${classDuration(next.classRow)} min`]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </span>
              <Icon name="chevron-right" size={17} className="shrink-0 text-muted" />
            </Link>
          </section>
        )}

        {courseTasks.length === 0 && notes.length === 0 && links.length === 0 && (
          <div className="mt-8 flex flex-wrap gap-2">
            <Link to="/board" className="btn-secondary">
              Open group board
            </Link>
            <Link to="/schedule" className="btn-secondary">
              Add a class
            </Link>
          </div>
        )}
      </div>

      <Sheet open={editing} onClose={() => setEditing(false)} label="Edit course">
        <CourseForm course={course} onDone={() => setEditing(false)} />
      </Sheet>

      <Sheet open={addingNote} onClose={() => setAddingNote(false)} label="New note">
        <NoteForm
          courseId={course.id}
          onDone={() => {
            setAddingNote(false)
            setReloadKey((value) => value + 1)
          }}
        />
      </Sheet>

      <Sheet open={addingLink} onClose={() => setAddingLink(false)} label="New link">
        <LinkForm
          courseId={course.id}
          onDone={() => {
            setAddingLink(false)
            setReloadKey((value) => value + 1)
          }}
        />
      </Sheet>

      <Sheet open={openNote !== null} onClose={() => setOpenNote(null)} label="Course note">
        {openNote && (
          <div className="px-6 pb-7 pt-4 sm:px-7">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 className="text-[22px] font-bold tracking-[-0.5px]">{openNote.title}</h2>
                <p className="mt-1 text-[12px] text-muted">
                  Updated {formatDistanceToNowStrict(new Date(openNote.updated_at), { addSuffix: true })}
                </p>
              </div>
              <button
                type="button"
                className="icon-button -mr-2"
                onClick={() => setOpenNote(null)}
                aria-label="Close"
              >
                <Icon name="x" size={19} />
              </button>
            </div>
            <p className="mt-5 whitespace-pre-wrap text-[14px] leading-relaxed">
              {openNote.body?.trim() || 'No details yet.'}
            </p>
            <button
              type="button"
              onClick={() => void deleteNote(openNote)}
              className="btn-secondary mt-6 w-full text-urgent"
            >
              <Icon name="trash" size={16} />
              Delete note
            </button>
          </div>
        )}
      </Sheet>
    </div>
  )
}
