import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useWorkspace } from '../context/WorkspaceContext'
import { CourseForm } from '../components/CourseForm'
import { EmptyState } from '../components/EmptyState'
import { Icon } from '../components/Icon'
import { Sheet } from '../components/Sheet'
import { courseColorValue } from '../lib/courses'
import { formatDateHeader, isDueThisWeek, isOverdue } from '../lib/dates'
import type { Course, Task } from '../lib/types'

function CourseRow({ course, tasks }: { course: Course; tasks: Task[] }) {
  const courseTasks = tasks.filter((task) => task.course_id === course.id)
  const late = courseTasks.filter((task) => isOverdue(task)).length

  return (
    <Link
      to={`/courses/${course.id}`}
      className="card flex items-center gap-3.5 px-4 py-3.5 transition-colors hover:bg-chip/40"
    >
      <span
        className="h-2.5 w-2.5 shrink-0 rounded-full"
        style={{ backgroundColor: courseColorValue(course.color) }}
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold">{course.name}</span>
        <span className="mt-0.5 block text-[12.5px] text-muted">
          {courseTasks.length} {courseTasks.length === 1 ? 'task' : 'tasks'}
          {late > 0 ? ` · ${late} late` : ''}
        </span>
      </span>
      <Icon name="chevron-right" size={17} className="shrink-0 text-muted" />
    </Link>
  )
}

export function CoursesPage() {
  const { tasks, courses, activeGroup, loading } = useWorkspace()
  const [adding, setAdding] = useState(false)

  const stats = useMemo(() => {
    const due = tasks.filter((task) => task.status !== 'done' && isDueThisWeek(task)).length
    const late = tasks.filter((task) => isOverdue(task)).length
    return { due, late }
  }, [tasks])

  if (!activeGroup) {
    return (
      <div className="px-6 pb-10 pt-8 sm:px-8 lg:px-10 lg:pt-10 xl:px-12">
        <p className="text-[13px] font-medium text-muted">{formatDateHeader()}</p>
        <h1 className="mt-3 text-[34px] font-bold tracking-[-1.2px] sm:text-[38px]">Courses</h1>
        <div className="mt-8">
          <EmptyState
            icon="book"
            title="No group yet"
            description="Join or create a group to keep courses, notes and classes together."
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
      <div className="mx-auto w-full max-w-[820px]">
        <div className="flex items-center justify-between gap-4">
          <p className="text-[13px] font-medium text-muted">{formatDateHeader()}</p>
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="text-[12.5px] font-semibold text-muted hover:text-ink"
          >
            + New
          </button>
        </div>

        <div className="mt-3">
          <h1 className="text-[32px] font-bold leading-[1.05] tracking-[-1.2px] sm:text-[36px] lg:text-[40px]">
            Courses
          </h1>
          <p className="mt-2 text-[14.5px] text-muted">
            {courses.length} {courses.length === 1 ? 'course' : 'courses'} · {tasks.length}{' '}
            {tasks.length === 1 ? 'task' : 'tasks'}
          </p>
        </div>

        {tasks.length > 0 && (
          <div className="card mt-5 flex items-center gap-3 px-4 py-3.5">
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-semibold">
                {stats.due} {stats.due === 1 ? 'task' : 'tasks'} due this week
              </span>
              <span className="mt-0.5 block text-[12.5px] text-muted">
                {stats.late > 0
                  ? `${stats.late} of them ${stats.late === 1 ? 'is' : 'are'} already late`
                  : 'Nothing late — keep it up'}
              </span>
            </span>
            <span className="chip chip-default shrink-0">This week</span>
          </div>
        )}

        {loading ? (
          <div className="mt-5 space-y-3">
            {[0, 1, 2].map((item) => (
              <div key={item} className="h-[68px] animate-pulse rounded-[20px] border border-line bg-chip/40" />
            ))}
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {courses.map((course) => (
              <CourseRow key={course.id} course={course} tasks={tasks} />
            ))}

            <button
              type="button"
              onClick={() => setAdding(true)}
              className="flex w-full items-center gap-2.5 rounded-[16px] px-2 py-2 text-[13.5px] font-semibold text-muted transition-colors hover:text-ink"
            >
              <span className="grid h-8 w-8 place-items-center rounded-full border border-dashed border-muted/60">
                <Icon name="plus" size={15} />
              </span>
              Add course
            </button>
          </div>
        )}

        {!loading && courses.length === 0 && (
          <div className="mt-6">
            <EmptyState
              icon="book"
              title="No courses yet"
              description="Add your first course, then tag tasks and classes with it."
              action={
                <button type="button" className="btn-primary" onClick={() => setAdding(true)}>
                  <Icon name="plus" size={16} />
                  Add a course
                </button>
              }
            />
          </div>
        )}
      </div>

      <Sheet open={adding} onClose={() => setAdding(false)} label="New course">
        <CourseForm onDone={() => setAdding(false)} />
      </Sheet>
    </div>
  )
}
