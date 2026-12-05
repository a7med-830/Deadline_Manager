import type { TaskStatus } from '../lib/types'
import { Icon } from './Icon'

export function StatusToggle({
  status,
  onToggle,
  label,
  size = 22,
}: {
  status: TaskStatus
  onToggle: () => void
  label: string
  size?: number
}) {
  const done = status === 'done'
  return (
    <button
      type="button"
      onClick={(event) => {
        event.preventDefault()
        event.stopPropagation()
        onToggle()
      }}
      aria-label={label}
      aria-pressed={done}
      className={`grid shrink-0 place-items-center rounded-full border-2 transition-colors ${
        done ? 'border-ink bg-ink text-surface' : 'border-line text-transparent hover:border-muted'
      }`}
      style={{ width: size, height: size }}
    >
      {done ? (
        <Icon name="check" size={Math.round(size * 0.6)} strokeWidth={3} />
      ) : status === 'doing' ? (
        <span className="h-1.5 w-1.5 rounded-full bg-urgent" />
      ) : null}
    </button>
  )
}
