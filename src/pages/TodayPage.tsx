import { useMemo, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useUi } from '../context/UiContext'
import { useWorkspace } from '../context/WorkspaceContext'
import { Avatar, AvatarStack } from '../components/Avatar'
import { EmptyState } from '../components/EmptyState'
import { Icon } from '../components/Icon'
import { Progress } from '../components/Progress'
import { TaskRow } from '../components/TaskRow'
import {
  estimateTotal,
  formatDateHeader,
  formatDue,
  formatEstimate,
  greeting,
  isCompletedThisWeek,
  isDueThisWeek,
  isWorkForToday,
  sortByDeadline,
  timeLeftLabel,
  timeProgress,
} from '../lib/dates'
import { firstName } from '../lib/people'
import { courseFor, formatClassTime, nextClassOccurrence, relativeStart } from '../lib/schedule'
import { lateTasks, membersWithTasks, progressFor, topLevel } from '../lib/tasks'
import type { Task } from '../lib/types'

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="card min-w-0 px-3.5 py-3.5 sm:px-4">
      <p className="whitespace-nowrap text-[19px] font-bold leading-tight tracking-[-0.5px] tabular-nums sm:text-[24px]">
        {value}
      </p>
      <p className="mt-1 text-[10.5px] leading-[1.3] text-muted sm:text-[12px]">{label}</p>
    </div>
  )
}

function RailCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <p className="section-label mb-2 text-[11px] tracking-[1.4px]">{title}</p>
      <div className="card p-4">{children}</div>
    </section>
  )
}

function NextUpCard({ task }: { task: Task }) {
  const progress = timeProgress(task.created_at, task.deadline)
  return (
    <Link
      to={`/task/${task.id}`}
      className="block rounded-[20px] bg-inverse px-5 py-4 text-on-inverse transition-transform active:scale-[0.995] sm:px-6 sm:py-5"
    >
      <p className="text-[10.5px] font-semibold uppercase tracking-[1.6px] opacity-60">Next up</p>
      <p className="mt-1 truncate text-[24px] font-bold tracking-[-0.7px] sm:text-[27px]">
        {task.title}
      </p>
      <p className="mt-0.5 truncate text-[12.5px] opacity-70">
        {[task.course.trim(), formatDue(task.deadline), timeLeftLabel(task.deadline)]
          .filter(Boolean)
          .join(' · ')}
      </p>
      <Progress percent={progress} tone="light" height={5} className="mt-4" />
    </Link>
  )
}

export function TodayPage() {
  const { user } = useAuth()
  const { tasks, members, courses, classes, activeGroup, myDisplayName } = useWorkspace()
  const { openAddTask } = useUi()

  const mine = useMemo(
    () =>
      tasks.filter(
        (task) => task.assignee_id === (user?.id ?? '') && task.parent_task_id === null,
      ),
    [tasks, user?.id],
  )

  const upcoming = useMemo(
    () => sortByDeadline(mine.filter((task) => task.status !== 'done')),
    [mine],
  )
  const nextTask = upcoming[0] ?? null
  const doneThisWeek = useMemo(
    () =>
      mine
        .filter((task) => task.status === 'done' && isCompletedThisWeek(task))
        .sort(
          (a, b) =>
            new Date(b.completed_at ?? 0).getTime() - new Date(a.completed_at ?? 0).getTime(),
        ),
    [mine],
  )
  const dueToday = mine.filter((task) => isWorkForToday(task)).length
  const dueThisWeek = mine.filter(
    (task) => task.status !== 'done' && isDueThisWeek(task),
  ).length
  const estimateToday = estimateTotal(mine.filter((task) => isWorkForToday(task)))

  const groupStats = useMemo(() => {
    const top = topLevel(tasks)
    return {
      done: tasks.filter((task) => task.completed_at && isCompletedThisWeek(task)).length,
      late: lateTasks(tasks).length,
      remainingEstimate: estimateTotal(top.filter((task) => task.status !== 'done')),
      progress: progressFor(top).percent,
      members: membersWithTasks(members, tasks),
    }
  }, [tasks, members])

  const memberNames = members.map((member) => member.display_name)

  // eslint-disable-next-line react-hooks/purity -- one snapshot per render is fine for the next-class countdown
  const nextClass = nextClassOccurrence(classes, Date.now())
  const nextClassCourse = nextClass ? courseFor(nextClass.classRow, courses) : null

  if (!activeGroup) {
    return (
      <div className="px-6 pb-10 pt-8 sm:px-8 lg:px-10 lg:pt-10 xl:px-12">
        <p className="text-[13px] font-medium text-muted">{formatDateHeader()}</p>
        <h1 className="mt-3 text-[34px] font-bold tracking-[-1.2px] sm:text-[38px]">
          Welcome, {firstName(myDisplayName)}
        </h1>
        <div className="mt-8">
          <EmptyState
            icon="users"
            title="You are not in a group yet"
            description="Create a group for your course or join one with a 6-character invite code."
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
          <p className="text-[13px] font-medium text-muted">{formatDateHeader()}</p>
          <AvatarStack names={memberNames} size={26} max={3} />
        </div>

        <div className="mt-3 flex items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-[32px] font-bold leading-[1.05] tracking-[-1.2px] sm:text-[36px] lg:text-[40px]">
              {greeting()}, {firstName(myDisplayName)}
            </h1>
            <p className="mt-2 text-[14.5px] text-muted">
              {dueThisWeek === 0
                ? 'Nothing due this week'
                : `${dueThisWeek} ${dueThisWeek === 1 ? 'thing' : 'things'} due this week`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => openAddTask(null)}
            className="btn-secondary hidden h-11 shrink-0 px-4 text-[13px] lg:inline-flex"
          >
            <Icon name="plus" size={16} strokeWidth={2.2} />
            New task
          </button>
        </div>

        <div className="mt-6 grid gap-8 xl:grid-cols-[minmax(0,1fr)_300px] xl:gap-10">
          <div className="min-w-0">
            {nextTask && (
              <div className="mb-5">
                <NextUpCard task={nextTask} />
              </div>
            )}

            <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
              <Stat value={dueToday} label="Due today" />
              <Stat value={doneThisWeek.length} label="Done this week" />
              <Stat value={formatEstimate(estimateToday)} label="Estimate today" />
            </div>

            {nextClass && (
              <Link
                to="/schedule"
                className="card mt-4 flex items-center gap-3 px-4 py-3 transition-colors hover:bg-chip/40"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-chip text-ink">
                  <Icon name="calendar" size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[10.5px] font-semibold uppercase tracking-[1.4px] text-muted">
                    {nextClass.inProgress ? 'Happening now' : 'Next class'}
                  </span>
                  <span className="mt-0.5 block truncate text-[14px] font-semibold">
                    {nextClassCourse?.name ?? 'Class'} · {formatClassTime(nextClass.classRow.start_time)}
                  </span>
                  <span className="block truncate text-[12px] text-muted">
                    {[
                      nextClass.classRow.location,
                      relativeStart(nextClass.startsAt),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
                <Icon name="chevron-right" size={16} className="shrink-0 text-muted" />
              </Link>
            )}

            <div className="mt-7">
              <div className="mb-2 flex items-center justify-between">
                <p className="section-label">Upcoming</p>
                {upcoming.length > 0 && (
                  <Link
                    to="/board"
                    className="text-[12px] font-semibold text-muted hover:text-ink"
                  >
                    Group board
                  </Link>
                )}
              </div>
              {upcoming.length > 0 ? (
                <div className="card divide-y divide-line">
                  {upcoming.slice(0, 8).map((task) => (
                    <TaskRow key={task.id} task={task} />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="Nothing on your plate"
                  description="Everything assigned to you is done. Add something new or check the group board."
                  action={
                    <button type="button" className="btn-primary" onClick={() => openAddTask(null)}>
                      <Icon name="plus" size={16} />
                      Add a task
                    </button>
                  }
                />
              )}
            </div>

            {doneThisWeek.length > 0 && (
              <div className="mt-7">
                <p className="section-label mb-2">Recently done</p>
                <div className="card divide-y divide-line">
                  {doneThisWeek.slice(0, 3).map((task) => (
                    <TaskRow key={task.id} task={task} compact />
                  ))}
                </div>
              </div>
            )}
          </div>

          {groupStats.members.length > 0 && (
            <aside className="hidden space-y-6 xl:block">
              <RailCard title="This week">
                <dl className="space-y-2.5 text-[13px]">
                  <div className="flex items-center justify-between">
                    <dt className="text-muted">Done</dt>
                    <dd className="font-semibold">{groupStats.done}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-muted">Late</dt>
                    <dd className={`font-semibold ${groupStats.late > 0 ? 'text-urgent' : ''}`}>
                      {groupStats.late}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-muted">Estimate left</dt>
                    <dd className="font-semibold">{formatEstimate(groupStats.remainingEstimate)}</dd>
                  </div>
                </dl>
                <Progress percent={groupStats.progress} className="mt-4" />
                <p className="mt-2 text-[11.5px] text-muted">
                  {groupStats.progress}% of this group&apos;s tasks done
                </p>
              </RailCard>

              <RailCard title="Group">
                <ul className="space-y-3">
                  {groupStats.members.map((entry) => (
                    <li key={entry.member.user_id} className="flex items-center gap-2.5">
                      <Avatar name={entry.member.display_name} size={27} />
                      <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">
                        {entry.member.display_name}
                      </span>
                      <span className="text-[12px] tabular-nums text-muted">
                        {entry.done}/{entry.total}
                      </span>
                    </li>
                  ))}
                </ul>
              </RailCard>
            </aside>
          )}
        </div>
      </div>
    </div>
  )
}
