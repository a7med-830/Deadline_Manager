import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useWorkspace } from '../context/WorkspaceContext'
import { useUi } from '../context/UiContext'
import { Avatar, AvatarStack } from '../components/Avatar'
import { EmptyState } from '../components/EmptyState'
import { FiltersSheet } from '../components/FiltersSheet'
import { Icon } from '../components/Icon'
import { Progress } from '../components/Progress'
import { TaskRow } from '../components/TaskRow'
import { formatDateHeader, isOverdue } from '../lib/dates'
import {
  emptyFilters,
  hasActiveFilters,
  matchesFilters,
  membersWithTasks,
  progressFor,
  topLevel,
  type BoardFilters,
} from '../lib/tasks'
import type { Member, Task } from '../lib/types'

function MemberCard({
  member,
  tasks,
  now,
}: {
  member: Member
  tasks: Task[]
  now: number
}) {
  const progress = progressFor(tasks)
  const late = tasks.filter((task) => isOverdue(task, now)).length

  return (
    <section className="card overflow-hidden">
      <div className="px-5 pb-3 pt-4">
        <div className="flex items-center gap-3">
          <Avatar name={member.display_name} size={30} />
          <h2 className="min-w-0 flex-1 truncate text-[16px] font-bold tracking-[-0.3px]">
            {member.display_name}
          </h2>
          <span className="flex items-center gap-2">
            {late > 0 ? (
              <span className="chip chip-urgent">
                {late} late
              </span>
            ) : (
              <span className="chip chip-default">0 late</span>
            )}
            <span className="chip chip-default">
              {progress.done}/{progress.total}
            </span>
          </span>
        </div>
        <Progress percent={progress.percent} className="mt-3" />
      </div>

      <div className="divide-y divide-line border-t border-line">
        {tasks.length > 0 ? (
          tasks.map((task) => <TaskRow key={task.id} task={task} compact />)
        ) : (
          <p className="px-5 py-4 text-[12.5px] text-muted">No tasks assigned.</p>
        )}
      </div>
    </section>
  )
}

function UnassignedCard({ tasks, now }: { tasks: Task[]; now: number }) {
  const progress = progressFor(tasks)
  const late = tasks.filter((task) => isOverdue(task, now)).length

  return (
    <section className="card overflow-hidden border-dashed">
      <div className="px-5 pb-3 pt-4">
        <div className="flex items-center gap-3">
          <span className="grid h-[30px] w-[30px] place-items-center rounded-full bg-chip text-[13px] font-bold text-muted">
            ?
          </span>
          <h2 className="min-w-0 flex-1 truncate text-[16px] font-bold tracking-[-0.3px]">
            Unassigned
          </h2>
          <span className="flex items-center gap-2">
            {late > 0 && <span className="chip chip-urgent">{late} late</span>}
            <span className="chip chip-default">
              {progress.done}/{progress.total}
            </span>
          </span>
        </div>
        <Progress percent={progress.percent} className="mt-3" />
      </div>
      <div className="divide-y divide-line border-t border-line">
        {tasks.map((task) => (
          <TaskRow key={task.id} task={task} compact />
        ))}
      </div>
    </section>
  )
}

export function BoardPage() {
  const { tasks, members, activeGroup, loading } = useWorkspace()
  const { openAddTask } = useUi()
  const [filters, setFilters] = useState<BoardFilters>(emptyFilters)
  const [filtersOpen, setFiltersOpen] = useState(false)

  // eslint-disable-next-line react-hooks/purity -- one snapshot per render is fine for relative "late" labels
  const now = Date.now()
  const top = useMemo(() => topLevel(tasks), [tasks])
  const filtered = useMemo(
    () => top.filter((task) => matchesFilters(task, filters)),
    [top, filters],
  )
  const assigned = useMemo(() => filtered.filter((task) => task.assignee_id), [filtered])
  const unassigned = useMemo(() => filtered.filter((task) => !task.assignee_id), [filtered])

  const cards = useMemo(
    () => membersWithTasks(members, assigned, now),
    [members, assigned, now],
  )

  const lateCount = filtered.filter((task) => isOverdue(task, now)).length
  const selectedCount =
    filters.courses.length +
    filters.statuses.length +
    filters.assignees.length +
    filters.priorities.length

  if (!activeGroup) {
    return (
      <div className="px-6 pb-10 pt-8 sm:px-8 lg:px-10 lg:pt-10 xl:px-12">
        <p className="text-[13px] font-medium text-muted">{formatDateHeader()}</p>
        <h1 className="mt-3 text-[34px] font-bold tracking-[-1.2px] sm:text-[38px]">Group board</h1>
        <div className="mt-8">
          <EmptyState
            icon="board"
            title="No group yet"
            description="Join or create a group and the board will fill up with everyone's work."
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
      <div className="mx-auto w-full max-w-[1180px]">
        <div className="flex items-center justify-between gap-4">
          <p className="text-[13px] font-medium text-muted">{formatDateHeader()}</p>
          <AvatarStack names={members.map((member) => member.display_name)} size={26} max={3} />
        </div>

        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-[32px] font-bold leading-[1.05] tracking-[-1.2px] sm:text-[36px] lg:text-[40px]">
              Group board
            </h1>
            <p className="mt-2 text-[14.5px] text-muted">
              {members.length} {members.length === 1 ? 'member' : 'members'} · {lateCount}{' '}
              {lateCount === 1 ? 'task' : 'tasks'} late
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              className="btn-secondary relative h-11 px-4 text-[13px]"
            >
              <Icon name="filter" size={16} />
              Filters
              {selectedCount > 0 && (
                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[11px] font-bold text-surface">
                  {selectedCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => openAddTask(null)}
              className="btn-primary hidden h-11 px-4 text-[13px] lg:inline-flex"
            >
              <Icon name="plus" size={16} strokeWidth={2.2} />
              New task
            </button>
          </div>
        </div>

        {loading ? (
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="h-44 animate-pulse rounded-[20px] border border-line bg-chip/40" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-8">
            {hasActiveFilters(filters) ? (
              <EmptyState
                icon="filter"
                title="No tasks match these filters"
                description="Clear the filters to see the whole board again."
                action={
                  <button type="button" className="btn-secondary" onClick={() => setFilters(emptyFilters)}>
                    Reset filters
                  </button>
                }
              />
            ) : (
              <EmptyState
                icon="board"
                title="The board is empty"
                description="Add the first task for this group and it will show up here for everyone."
                action={
                  <button type="button" className="btn-primary" onClick={() => openAddTask(null)}>
                    <Icon name="plus" size={16} />
                    Add a task
                  </button>
                }
              />
            )}
          </div>
        ) : (
          <div className="mt-7 grid items-start gap-4 md:grid-cols-2">
            {cards
              .filter((entry) => entry.tasks.length > 0)
              .map((entry) => (
                <MemberCard
                  key={entry.member.user_id}
                  member={entry.member}
                  tasks={entry.tasks}
                  now={now}
                />
              ))}
            {unassigned.length > 0 && <UnassignedCard tasks={unassigned} now={now} />}
          </div>
        )}

        {cards.every((entry) => entry.tasks.length === 0) && unassigned.length > 0 && (
          <p className="mt-4 text-[12.5px] text-muted">
            Assign tasks to people to see their progress here.
          </p>
        )}
      </div>

      {filtersOpen && (
        <FiltersSheet
          open
          onClose={() => setFiltersOpen(false)}
          tasks={tasks}
          members={members}
          value={filters}
          onApply={setFilters}
        />
      )}
    </div>
  )
}
