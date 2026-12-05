export function Progress({
  percent,
  tone = 'success',
  height = 4,
  className = '',
}: {
  percent: number
  tone?: 'success' | 'ink' | 'light'
  height?: number
  className?: string
}) {
  const value = Math.max(0, Math.min(100, Math.round(percent)))
  const fill = tone === 'success' ? 'var(--success)' : tone === 'light' ? '#ffffff' : 'var(--ink)'
  const track =
    tone === 'light' ? 'rgba(255, 255, 255, 0.28)' : 'var(--chip)'

  return (
    <div
      className={`w-full overflow-hidden rounded-full ${className}`}
      style={{ height, backgroundColor: track }}
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full transition-[width] duration-300"
        style={{ width: `${value}%`, backgroundColor: fill }}
      />
    </div>
  )
}
