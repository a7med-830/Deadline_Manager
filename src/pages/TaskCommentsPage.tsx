import { useMemo } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { useWorkspace } from '../context/WorkspaceContext'
import { CourseChip } from '../components/CourseChip'
import { CommentComposer } from '../components/CommentComposer'
import { CommentRow } from '../components/CommentRow'
import { EmptyState } from '../components/EmptyState'
import { Icon } from '../components/Icon'
import { useTaskComments } from '../hooks/useTaskComments'
import { groupCommentsByDay } from '../lib/comments'
import type { TaskComment } from '../lib/types'

export function TaskCommentsPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { tasks, members, dataLoading, realtime } = useWorkspace()
  const task = tasks.find((item) => item.id === id)
  const { comments, loading, error } = useTaskComments(task?.id ?? null)

  const groups = useMemo(() => groupCommentsByDay(comments), [comments])
  const authorOf = (comment: TaskComment) =>
    members.find((member) => member.user_id === comment.author_id)?.display_name ?? null

  function goBack() {
    if (location.key !== 'default') navigate(-1)
    else navigate(`/task/${id}`)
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
              <div className="h-40 animate-pulse rounded-[20px] border border-line bg-chip/40" />
            ) : (
              <EmptyState
                icon="alert"
                title="Task not found"
                description="It may have been deleted, or it belongs to another group."
                action={
                  <button type="button" className="btn-primary" onClick={goBack}>
                    Go back
                  </button>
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
      <div className="mx-auto flex min-h-[calc(100dvh-140px)] w-full max-w-[760px] flex-col">
        <div className="flex items-center justify-between">
          <button type="button" className="icon-button -ml-2" onClick={goBack} aria-label="Back">
            <Icon name="arrow-left" size={20} />
          </button>
          <span className="chip chip-success">
            <span className={`h-1.5 w-1.5 rounded-full ${realtime === 'connected' ? 'bg-success' : 'bg-muted'}`} />
            {realtime === 'connected' ? 'Live' : 'Connecting'}
          </span>
        </div>

        <div className="mt-4">
          <h1 className="text-[30px] font-bold leading-[1.08] tracking-[-1px] sm:text-[34px]">
            Comments
          </h1>
          <p className="mt-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5 text-[14.5px] text-muted">
            <span className="min-w-0 truncate">{task.title}</span>
            {task.course.trim() && <CourseChip course={task.course} color={task.course_color} />}
          </p>
        </div>

        {error && (
          <p className="mt-4 flex items-start gap-2 rounded-[14px] bg-urgent/10 px-4 py-3 text-[13px] font-medium text-urgent">
            <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
            <span className="min-w-0 flex-1">{error}</span>
          </p>
        )}

        <div className="mt-5 flex-1">
          {loading ? (
            <div className="space-y-2.5">
              {[0, 1].map((item) => (
                <div
                  key={item}
                  className="h-20 animate-pulse rounded-[20px] border border-line bg-chip/40"
                />
              ))}
            </div>
          ) : comments.length === 0 ? (
            <EmptyState
              icon="users"
              title="No comments yet"
              description="Ask a question or post an update. Everyone in the group sees it live."
            />
          ) : (
            <ol className="space-y-4">
              {groups.map((group) => (
                <li key={group.label} className="space-y-2.5">
                  <div className="flex items-center gap-3" aria-hidden="true">
                    <span className="h-px flex-1 bg-line" />
                    <span className="text-[11.5px] font-medium text-muted">{group.label}</span>
                    <span className="h-px flex-1 bg-line" />
                  </div>
                  <ul className="space-y-2.5">
                    {group.comments.map((comment) => (
                      <li key={comment.id}>
                        <CommentRow comment={comment} author={authorOf(comment)} />
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="sticky bottom-0 z-10 -mx-6 mt-4 bg-bg px-6 pb-[max(16px,calc(76px+env(safe-area-inset-bottom)))] pt-3 sm:mx-0 sm:pb-2">
          <CommentComposer taskId={task.id} groupId={task.group_id} autoFocus />
        </div>
      </div>
    </div>
  )
}
