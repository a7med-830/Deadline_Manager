import { courseColor } from '../lib/people'

export function CourseChip({
  course,
  className = '',
}: {
  course: string
  className?: string
}) {
  return (
    <span className={`chip chip-default gap-1.5 ${className}`}>
      <span
        className="h-1.5 w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: courseColor(course) }}
      />
      {course}
    </span>
  )
}
