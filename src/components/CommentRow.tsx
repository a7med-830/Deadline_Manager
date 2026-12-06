import { Avatar } from './Avatar'
import { Icon } from './Icon'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from '../lib/errors'
import { supabase } from '../lib/supabase'
import { formatDistanceToNowStrict } from 'date-fns'
import type { TaskComment } from '../lib/types'

/** One comment. `compact` is the single-line preview used on the task page. */
export function CommentRow({
  comment,
  author,
  compact = false,
}: {
  comment: TaskComment
  author: string | null
  compact?: boolean
}) {
  const { user } = useAuth()
  const mine = comment.author_id === user?.id

  async function handleDelete() {
    const { error } = await supabase.from('task_comments').delete().eq('id', comment.id)
    if (error) alert(errorMessage(error))
  }

  if (compact) {
    return (
      <div className="flex items-start gap-3 px-4 py-3">
        <Avatar name={author ?? 'Member'} size={26} />
        <p className="min-w-0 text-[13.5px] leading-snug">
          <span className="font-bold">{author ?? 'Former member'}</span>
          <span className="text-muted"> · {formatDistanceToNowStrict(new Date(comment.created_at))}</span>
          <br />
          <span className="line-clamp-2">{comment.body}</span>
        </p>
      </div>
    )
  }

  return (
    <div className="card flex items-start gap-3 px-4 py-3.5">
      <Avatar name={author ?? 'Member'} size={30} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <span className="truncate text-[14px] font-bold">{author ?? 'Former member'}</span>
          <span className="shrink-0 text-[11.5px] text-muted">
            {formatDistanceToNowStrict(new Date(comment.created_at), { addSuffix: true })}
          </span>
        </div>
        <p className="mt-0.5 whitespace-pre-wrap break-words text-[14px] leading-relaxed">
          {comment.body}
        </p>
      </div>
      {mine && (
        <button
          type="button"
          onClick={() => void handleDelete()}
          className="icon-button -mr-2 shrink-0"
          aria-label="Delete comment"
        >
          <Icon name="trash" size={15} />
        </button>
      )}
    </div>
  )
}
