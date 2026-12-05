import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

export function EmptyState({
  icon = 'check',
  title,
  description,
  action,
}: {
  icon?: IconName
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-line px-6 py-12 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-chip text-muted">
        <Icon name={icon} size={22} />
      </span>
      <h2 className="mt-4 text-[17px] font-bold tracking-[-0.2px]">{title}</h2>
      {description && (
        <p className="mt-1.5 max-w-[34ch] text-[14px] leading-relaxed text-muted">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
