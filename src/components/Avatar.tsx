import { avatarStyle, initials } from '../lib/people'

export function Avatar({
  name,
  size = 32,
  className = '',
}: {
  name: string
  size?: number
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white ${className}`}
      style={{
        ...avatarStyle(name),
        width: size,
        height: size,
        fontSize: Math.max(10, Math.round(size * 0.38)),
      }}
    >
      {initials(name)}
    </span>
  )
}

export function AvatarStack({
  names,
  size = 26,
  max = 3,
  className = '',
}: {
  names: string[]
  size?: number
  max?: number
  className?: string
}) {
  const shown = names.slice(0, max)
  const rest = names.length - shown.length

  return (
    <div className={`flex items-center ${className}`}>
      {shown.map((name, index) => (
        <span
          key={`${name}-${index}`}
          className="rounded-full ring-2 ring-surface"
          style={{ marginLeft: index === 0 ? 0 : -8, zIndex: max - index }}
        >
          <Avatar name={name} size={size} />
        </span>
      ))}
      {rest > 0 && (
        <span
          className="flex items-center justify-center rounded-full bg-avatar-grey font-semibold text-white ring-2 ring-surface"
          style={{
            marginLeft: -8,
            width: size,
            height: size,
            fontSize: Math.max(9, Math.round(size * 0.34)),
          }}
        >
          +{rest}
        </span>
      )}
    </div>
  )
}
