import { courseColorValue } from '../lib/courses'

export function CourseChip({
  course,
  color,
  className = '',
}: {
  course: string
  color?: string
  className?: string
}) {
  return (
    <span className={`chip chip-default gap-1.5 ${className}`}>
      <span
        className="h-1.5 w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: courseColorValue(color ?? 'ink') }}
      />
      {course}
    </span>
  )
}
