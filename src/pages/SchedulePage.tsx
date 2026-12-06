import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { format, getISOWeek } from 'date-fns'
import { useWorkspace } from '../context/WorkspaceContext'
import { ClassForm } from '../components/ClassForm'
import { EmptyState } from '../components/EmptyState'
import { Icon } from '../components/Icon'
import { Sheet } from '../components/Sheet'
import { formatDateHeader } from '../lib/dates'
import {
  WEEKDAYS,
  classDuration,
  classesForDay,
  courseFor,
  formatClassTime,
  nextClassOccurrence,
  relativeStart,
  weekDays,
} from '../lib/schedule'
import type { ClassRow } from '../lib/types'

const KIND_LABEL: Record<string, string> = {
  lecture: 'Lecture',
  section: 'Section',
  lab: 'Lab',
}

function ClassBlock({
  classRow,
  onOpen,
  compact = false,
}: {
  classRow: ClassRow
  onOpen: () => void
  compact?: boolean
}) {
  const { courses } = useWorkspace()
  const course = courseFor(classRow, courses)

  return (
    <button
      type="button"
      onClick={onOpen}
      className={`card flex w-full items-start gap-3 px-3.5 py-3 text-left transition-colors hover:bg-chip/40 ${
        compact ? '' : 'sm:px-4'
      }`}
    >
      <span className="w-[62px] shrink-0 pt-0.5 text-[12.5px] font-bold tabular-nums">
        {formatClassTime(classRow.start_time)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13.5px] font-semibold">
          {course?.name ?? 'Class'}
        </span>
        <span className="mt-0.5 block truncate text-[11.5px] text-muted">
          {[classRow.location, `${classDuration(classRow)} min`].filter(Boolean).join(' · ')}
        </span>
      </span>
      <span className="chip chip-default shrink-0 text-[10.5px]">{KIND_LABEL[classRow.kind]}</span>
    </button>
  )
}

export function SchedulePage() {
  const { classes, courses, activeGroup } = useWorkspace()
  const [editing, setEditing] = useState<{ classRow?: ClassRow; day: number } | null>(null)

  // eslint-disable-next-line react-hooks/purity -- one snapshot per render for the countdown
  const now = Date.now()
  const days = useMemo(() => weekDays(now), [now])
  const next = nextClassOccurrence(classes, now)
  const nextCourse = next ? courseFor(next.classRow, courses) : null

  if (!activeGroup) {
    return (
      <div className="px-6 pb-10 pt-8 sm:px-8 lg:px-10 lg:pt-10 xl:px-12">
        <p className="text-[13px] font-medium text-muted">{formatDateHeader()}</p>
        <h1 className="mt-3 text-[34px] font-bold tracking-[-1.2px] sm:text-[38px]">Schedule</h1>
        <div className="mt-8">
          <EmptyState
            icon="calendar"
            title="No group yet"
            description="Join or create a group to share the weekly timetable."
            action={
              <Link to="/group" className="btn-primary">
                Start or join a group
              </Link>
            }
          />
        </div>
      </div>
    )
  }

  return (
    <div className="px-6 pb-10 pt-8 sm:px-8 lg:px-10 lg:pt-10 xl:px-12">
      <div className="mx-auto w-full max-w-[1120px]">
        <div className="flex items-center justify-between gap-4">
          <p className="text-[13px] font-medium text-muted">{formatDateHeader(now)}</p>
          <p className="text-[12.5px] font-medium text-muted">Week {getISOWeek(new Date(now))}</p>
        </div>

        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[32px] font-bold leading-[1.05] tracking-[-1.2px] sm:text-[36px] lg:text-[40px]">
              Schedule
            </h1>
            <p className="mt-2 text-[14.5px] text-muted">
              {classes.length} {classes.length === 1 ? 'class' : 'classes'} this week
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEditing({ day: 1 })}
            className="btn-primary h-10 px-4 text-[12.5px]"
          >
            <Icon name="plus" size={16} strokeWidth={2.2} />
            New class
          </button>
        </div>

        {next ? (
          <div className="mt-5 rounded-[20px] bg-inverse px-5 py-4 text-on-inverse sm:px-6">
            <p className="text-[10.5px] font-semibold uppercase tracking-[1.6px] opacity-60">
              {next.inProgress ? 'Happening now' : 'Next class'}
            </p>
            <p className="mt-1 text-[22px] font-bold tracking-[-0.6px] sm:text-[24px]">
              {nextCourse?.name ?? 'Class'}{' '}
              {KIND_LABEL[next.classRow.kind].toLowerCase()}
            </p>
            <p className="mt-0.5 text-[12.5px] opacity-75">
              {[
                format(next.startsAt, 'EEE') + ' ' + formatClassTime(next.classRow.start_time) + '–' + formatClassTime(next.classRow.end_time),
                next.classRow.location,
                relativeStart(next.startsAt, now),
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
        ) : (
          <div className="mt-5 rounded-[20px] border border-dashed border-line px-5 py-5 text-[13px] text-muted">
            No classes yet. Add lectures, sections and labs to build your week.
          </div>
        )}

        <div className="mt-7">
          <div className="mb-3 flex items-center justify-between">
            <p className="section-label text-[11px] tracking-[1.4px]">This week</p>
            {courses.length === 0 && (
              <Link to="/courses" className="text-[12px] font-semibold text-muted hover:text-ink">
                Add a course first
              </Link>
            )}
          </div>

          {/* Mobile: one section per day. Desktop: seven columns. */}
          <div className="space-y-5 lg:grid lg:grid-cols-7 lg:gap-3 lg:space-y-0">
            {WEEKDAYS.map((weekday, index) => {
              const dayClasses = classesForDay(classes, weekday.day)
              return (
                <section key={weekday.day} className="lg:min-w-0">
                  <div className="mb-2 flex items-baseline gap-2">
                    <p className="text-[11px] font-bold uppercase tracking-[1.3px] text-muted">
                      {weekday.short}
                    </p>
                    <p className="text-[11px] text-muted">{format(days[index], 'd MMM')}</p>
                    <button
                      type="button"
                      onClick={() => setEditing({ day: weekday.day })}
                      className="ml-auto text-[11px] font-semibold text-muted hover:text-ink lg:hidden"
                      aria-label={`Add a class on ${weekday.label}`}
                    >
                      + Add
                    </button>
                  </div>

                  {dayClasses.length > 0 ? (
                    <div className="space-y-2">
                      {dayClasses.map((classRow) => (
                        <ClassBlock
                          key={classRow.id}
                          classRow={classRow}
                          compact
                          onOpen={() => setEditing({ classRow, day: weekday.day })}
                        />
                      ))}
                    </div>
                  ) : (
                    <p className="text-[12px] text-muted/70 lg:rounded-[14px] lg:border lg:border-dashed lg:border-line lg:px-3 lg:py-4">
                      No classes
                    </p>
                  )}

                  {dayClasses.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setEditing({ day: weekday.day })}
                      className="mt-2 hidden w-full rounded-[12px] border border-dashed border-line px-2 py-1.5 text-[11px] font-semibold text-muted hover:text-ink lg:block"
                    >
                      + Add
                    </button>
                  )}
                </section>
              )
            })}
          </div>
        </div>

        {classes.length === 0 && (
          <div className="mt-7">
            <EmptyState
              icon="calendar"
              title="Your week is empty"
              description="Add a class with its course, day and time. It will show up here every week."
              action={
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setEditing({ day: 1 })}
                >
                  <Icon name="plus" size={16} />
                  Add a class
                </button>
              }
            />
          </div>
        )}
      </div>

      <Sheet
        open={editing !== null}
        onClose={() => setEditing(null)}
        label={editing?.classRow ? 'Edit class' : 'Add a class'}
      >
        {editing && (
          <ClassForm
            classRow={editing.classRow}
            defaultDay={editing.day}
            onDone={() => setEditing(null)}
          />
        )}
      </Sheet>
    </div>
  )
}
