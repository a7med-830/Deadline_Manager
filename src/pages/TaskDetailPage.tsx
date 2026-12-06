import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useWorkspace } from '../context/WorkspaceContext'
import { useUi } from '../context/UiContext'
import { Avatar } from '../components/Avatar'
import { CommentComposer } from '../components/CommentComposer'
import { CommentRow } from '../components/CommentRow'
import { CourseChip } from '../components/CourseChip'
import { EmptyState } from '../components/EmptyState'
import { Icon } from '../components/Icon'
import { Progress } from '../components/Progress'
import { Sheet } from '../components/Sheet'
import { TaskForm } from '../components/TaskForm'
import { TaskRow } from '../components/TaskRow'
import { useTaskComments } from '../hooks/useTaskComments'
import {
  completedLabel,
  formatDue,
  formatEstimate,
  isDueWithin48h,
  isOverdue,
  timeLeftLabel,
} from '../lib/dates'
import { ON_TIME_POINTS, pointsForCompletion } from '../lib/gamification'
import { progressFor, subtasksOf } from '../lib/tasks'
import type { TaskType } from '../lib/types'

const TYPE_LABEL: Record<TaskType, string> = {
  assignment: 'Assignment',
  project: 'Project',
  exam: 'Exam',
}

export function TaskDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { tasks, members, dataLoading, setTaskStatus } = useWorkspace()
  const { openAddTask } = useUi()
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)

  const task = tasks.find((item) => item.id === id)
  const parent = useMemo(
    () => (task?.parent_task_id ? tasks.find((item) => item.id === task.parent_task_id) : null),
    [task, tasks],
  )
  const subtasks = useMemo(() => (task ? subtasksOf(tasks, task.id) : []), [tasks, task])
  const progress = progressFor(subtasks)
  // Newest two comments as a preview; the thread page shows everything.
  const { comments, total: commentCount, refresh: refreshComments } = useTaskComments(
    task?.id ?? null,
    2,
  )

  function goBack() {
    if (location.key !== 'default') navigate(-1)
    else navigate('/board')
  }

  if (!task) {
    return (
      <div className="px-6 pb-10 pt-8 sm:px-8 lg:px-10 lg:pt-10 xl:px-12">
        <div className="mx-auto w-full max-w-[760px]">
          <button type="button" className="icon-button -ml-2" onClick={goBack} aria-label="Back">
            <Icon name="arrow-left" size={20} />
          </button>
          <div className="mt-6">
            {dataLoading ? (
              <div className="space-y-3">
                <div className="h-9 w-2/3 animate-pulse rounded-xl bg-chip" />
                <div className="h-5 w-1/3 animate-pulse rounded-lg bg-chip" />
                <div className="mt-6 h-40 animate-pulse rounded-[20px] border border-line bg-chip/40" />
              </div>
            ) : (
              <EmptyState
                icon="alert"
                title="Task not found"
                description="It may have been deleted, or it belongs to another group."
                action={
                  <Link to="/board" className="btn-primary">
                    Back to board
                  </Link>
                }
              />
            )}
          </div>
        </div>
      </div>
    )
  }

  const done = task.status === 'done'
  const urgent = !done && (isOverdue(task) || isDueWithin48h(task))
  const assignee = task.assignee_id
    ? members.find((member) => member.user_id === task.assignee_id)
    : null
  const canAddSubtask = task.parent_task_id === null && task.type === 'project'
  const earnedPoints = done ? pointsForCompletion(task.completed_at, task.deadline) : 0
  const showPointsHint = !done && Boolean(task.assignee_id) && !isOverdue(task)

  let linkHost = ''
  if (task.link) {
    try {
      linkHost = new URL(task.link).hostname.replace(/^www\./, '')
    } catch {
      linkHost = ''
    }
  }

  async function toggleDone() {
    if (!task) return
    setBusy(true)
    try {
      await setTaskStatus(task.id, done ? 'todo' : 'done')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="px-6 pb-10 pt-8 sm:px-8 lg:px-10 lg:pt-10 xl:px-12">
      <div className="mx-auto w-full max-w-[760px]">
        <div className="flex items-center justify-between">
          <button type="button" className="icon-button -ml-2" onClick={goBack} aria-label="Back">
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

        <div className="mt-5">
          {parent && (
            <Link
              to={`/task/${parent.id}`}
              className="mb-2 inline-flex max-w-full items-center gap-1.5 text-[12.5px] font-semibold text-muted hover:text-ink"
            >
              <Icon name="arrow-left" size={13} />
              <span className="truncate">Part of {parent.title}</span>
            </Link>
          )}
          <h1
            className={`text-[30px] font-bold leading-[1.08] tracking-[-1px] sm:text-[34px] ${
              done ? 'text-muted line-through' : ''
            }`}
          >
            {task.title}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {task.priority === 'urgent' && <span className="chip chip-urgent">Urgent</span>}
            <span className="chip chip-default">{TYPE_LABEL[task.type]}</span>
            {task.course.trim() && <CourseChip course={task.course} color={task.course_color} />}
            {done && <span className="chip chip-success">Done</span>}
            {earnedPoints > 0 && <span className="chip chip-success">+{earnedPoints} pts earned</span>}
            {showPointsHint && <span className="chip chip-default">+{ON_TIME_POINTS} pts on time</span>}
          </div>
        </div>

        <div className="card mt-5 divide-y divide-line">
          <div className="flex items-center gap-3 px-5 py-3.5">
            <Icon name="clock" size={18} className="shrink-0 text-muted" />
            <span className="min-w-0 flex-1 text-[14px] font-semibold">
              {done ? completedLabel(task.completed_at, task.deadline) : formatDue(task.deadline)}
            </span>
            {!done && (
              <span className={`chip shrink-0 ${urgent ? 'chip-urgent' : 'chip-default'}`}>
                {timeLeftLabel(task.deadline)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 px-5 py-3.5">
            {assignee ? (
              <Avatar name={assignee.display_name} size={26} />
            ) : (
              <span className="grid h-[26px] w-[26px] place-items-center rounded-full bg-chip text-[12px] font-bold text-muted">
                ?
              </span>
            )}
            <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">
              {assignee ? assignee.display_name : 'Anyone'}
            </span>
            <span className="text-[12px] text-muted">{assignee ? 'assignee' : 'unassigned'}</span>
          </div>

          <div className="flex items-center gap-3 px-5 py-3.5">
            <Icon name="clock" size={18} className="shrink-0 text-muted" />
            <span className="min-w-0 flex-1 text-[14px] font-semibold">
              {task.estimate_minutes
                ? `${formatEstimate(task.estimate_minutes)} estimate`
                : 'No estimate'}
            </span>
            <span className="text-[12px] text-muted">planned</span>
          </div>
        </div>

        {task.link && (
          <a
            href={task.link}
            target="_blank"
            rel="noreferrer noopener"
            className="mt-3 flex items-center gap-3 rounded-[18px] bg-chip px-4 py-3 transition-colors hover:bg-line/60"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface text-ink">
              <Icon name={linkHost ? 'link' : 'external'} size={16} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13.5px] font-semibold">{linkHost || 'Open link'}</span>
              <span className="block truncate text-[12px] text-muted">{task.link}</span>
            </span>
            <Icon name="external" size={16} className="shrink-0 text-muted" />
          </a>
        )}

        {task.notes?.trim() && (
          <div className="mt-6">
            <p className="section-label mb-2">Notes</p>
            <div className="card whitespace-pre-wrap px-4 py-3.5 text-[14px] leading-relaxed">
              {task.notes}
            </div>
          </div>
        )}

        <div className="mt-6 flex gap-2">
          <button
            type="button"
            onClick={() => void toggleDone()}
            disabled={busy}
            className="btn-primary flex-1"
          >
            {done ? (
              <>
                <Icon name="refresh" size={16} />
                Reopen task
              </>
            ) : (
              <>
                <Icon name="check" size={17} strokeWidth={2.6} />
                Mark done
              </>
            )}
          </button>
          {canAddSubtask && (
            <button
              type="button"
              onClick={() => openAddTask(task.id)}
              className="btn-secondary px-4"
            >
              <Icon name="plus" size={16} />
              Subtask
            </button>
          )}
        </div>

        {canAddSubtask && (
          <div className="mt-7">
            <div className="mb-2 flex items-center justify-between">
              <p className="section-label">
                Subtasks
                {subtasks.length > 0 && (
                  <span className="ml-2 normal-case tracking-normal text-muted">
                    {progress.done}/{progress.total}
                  </span>
                )}
              </p>
              <button
                type="button"
                onClick={() => openAddTask(task.id)}
                className="text-[12px] font-semibold text-muted hover:text-ink"
              >
                Add subtask
              </button>
            </div>
            {subtasks.length > 0 ? (
              <>
                <Progress percent={progress.percent} className="mb-2" />
                <div className="card divide-y divide-line">
                  {subtasks.map((subtask) => (
                    <TaskRow key={subtask.id} task={subtask} compact />
                  ))}
                </div>
              </>
            ) : (
              <p className="rounded-[16px] border border-dashed border-line px-4 py-5 text-center text-[13px] text-muted">
                Break this project into small steps.
              </p>
            )}
          </div>
        )}

        <div className="mt-7">
          <div className="mb-2 flex items-center justify-between">
            <p className="section-label">
              Comments
              {comments.length > 0 && (
                <span className="ml-2 normal-case tracking-normal text-muted">· {commentCount}</span>
              )}
            </p>
            {comments.length > 0 && (
              <Link
                to={`/task/${task.id}/comments`}
                className="text-[12px] font-semibold text-muted hover:text-ink"
              >
                See all
              </Link>
            )}
          </div>
          {comments.length > 0 && (
            <div className="card mb-2.5 divide-y divide-line">
              {[...comments].reverse().map((comment) => (
                <CommentRow
                  key={comment.id}
                  comment={comment}
                  author={
                    members.find((member) => member.user_id === comment.author_id)?.display_name ??
                    null
                  }
                  compact
                />
              ))}
            </div>
          )}
          <div className="rounded-[20px] bg-chip px-2 py-2">
            <CommentComposer
              taskId={task.id}
              groupId={task.group_id}
              onSent={() => void refreshComments()}
            />
          </div>
        </div>
      </div>

      <Sheet open={editing} onClose={() => setEditing(false)} label="Edit task">
        <TaskForm
          task={task}
          onDone={() => setEditing(false)}
          onDeleted={() => navigate('/board')}
        />
      </Sheet>
    </div>
  )
}
