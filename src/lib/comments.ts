import { format, isToday, isYesterday } from 'date-fns'

/** Calendar-day label for a comment group: "Today", "Yesterday" or "Tue, 2 Dec". */
export function commentDayLabel(iso: string): string {
  const date = new Date(iso)
  if (isToday(date)) return 'Today'
  if (isYesterday(date)) return 'Yesterday'
  return format(date, 'EEE, d MMM')
}

export function groupCommentsByDay<T extends { created_at: string }>(comments: T[]) {
  const groups: { label: string; comments: T[] }[] = []
  for (const comment of comments) {
    const label = commentDayLabel(comment.created_at)
    const last = groups[groups.length - 1]
    if (last && last.label === label) last.comments.push(comment)
    else groups.push({ label, comments: [comment] })
  }
  return groups
}
