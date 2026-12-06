import { useAuth } from '../context/AuthContext'
import { errorMessage } from '../lib/errors'
import { supabase } from '../lib/supabase'
import { useState, type FormEvent } from 'react'
import { Icon } from './Icon'

/** Comment composer: a field plus a round send button. */
export function CommentComposer({
  taskId,
  groupId,
  onSent,
  autoFocus = false,
}: {
  taskId: string
  groupId: string
  onSent?: () => void
  autoFocus?: boolean
}) {
  const { user } = useAuth()
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = body.trim()
    if (!text || !user) return

    setSending(true)
    setError(null)
    try {
      const { error: insertError } = await supabase.from('task_comments').insert({
        group_id: groupId,
        task_id: taskId,
        body: text.slice(0, 2000),
      })
      if (insertError) throw insertError
      setBody('')
      onSent?.()
    } catch (cause) {
      setError(errorMessage(cause))
    } finally {
      setSending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex items-center gap-2.5">
        <input
          className="field h-[52px] flex-1"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Write a comment"
          maxLength={2000}
          disabled={sending}
          autoFocus={autoFocus}
          aria-label="Write a comment"
          enterKeyHint="send"
        />
        <button
          type="submit"
          aria-label="Send comment"
          disabled={sending || !body.trim()}
          className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full bg-inverse text-on-inverse transition-transform active:scale-95 disabled:opacity-40"
        >
          <Icon name="send" size={19} strokeWidth={2.2} />
        </button>
      </div>
      {error && <p className="mt-2 text-[12.5px] font-medium text-urgent">{error}</p>}
    </form>
  )
}
