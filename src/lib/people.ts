const AVATAR_TONES = ['blue', 'orange', 'purple', 'green', 'yellow', 'grey'] as const
const COURSE_TONES = ['ink', 'orange', 'green', 'purple', 'blue', 'grey'] as const

function hash(value: string): number {
  let result = 0
  for (let index = 0; index < value.length; index += 1) {
    result = (result * 31 + value.charCodeAt(index)) >>> 0
  }
  return result
}

export type AvatarTone = (typeof AVATAR_TONES)[number]
export type CourseTone = (typeof COURSE_TONES)[number]

export function avatarTone(seed: string): AvatarTone {
  return AVATAR_TONES[hash(seed || 'member') % AVATAR_TONES.length]
}

export function courseTone(course: string): CourseTone {
  return COURSE_TONES[hash(course.toLowerCase() || 'course') % COURSE_TONES.length]
}

export function avatarStyle(seed: string): { backgroundColor: string } {
  return { backgroundColor: `var(--avatar-${avatarTone(seed)})` }
}

export function courseColor(course: string): string {
  const tone = courseTone(course)
  return tone === 'ink' ? 'var(--ink)' : `var(--avatar-${tone})`
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name
}
