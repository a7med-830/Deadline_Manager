export const COURSE_COLORS = [
  'ink',
  'blue',
  'orange',
  'purple',
  'green',
  'yellow',
  'grey',
] as const

export type CourseColor = (typeof COURSE_COLORS)[number]

export const COURSE_COLOR_LABELS: Record<string, string> = {
  ink: 'Ink',
  blue: 'Blue',
  orange: 'Orange',
  purple: 'Purple',
  green: 'Green',
  yellow: 'Yellow',
  grey: 'Grey',
}

export function nextCourseColor(index: number): CourseColor {
  return COURSE_COLORS[Math.max(0, index) % COURSE_COLORS.length]
}

export function courseColorValue(color: string): string {
  if (color === 'ink') return 'var(--ink)'
  if (COURSE_COLORS.includes(color as CourseColor) && color !== 'ink') {
    return `var(--avatar-${color})`
  }
  return 'var(--ink)'
}
