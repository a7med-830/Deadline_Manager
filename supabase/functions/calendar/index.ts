// Deadlines calendar feed: serves an .ics file for one user's secret token.
//
//   GET /functions/v1/calendar?token=<48 hex chars>              inline feed
//   GET /functions/v1/calendar?token=<48 hex chars>&download=1   attachment
//
// Public by design (calendar apps fetch it without a session), so the token is
// the only credential. A wrong or rotated token gets an empty 404 that does not
// reveal whether anything exists behind it.

import { createClient } from 'jsr:@supabase/supabase-js@2'
import { buildCalendar } from './ics.ts'

const TOKEN_PATTERN = /^[a-f0-9]{48}$/
const CALENDAR_HEADERS = {
  'Content-Type': 'text/calendar; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Expose-Headers': 'Content-Disposition',
}

function emptyResponse(status: number): Response {
  return new Response(null, { status, headers: { 'Access-Control-Allow-Origin': '*' } })
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, HEAD' },
    })
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return emptyResponse(405)
  }

  const url = new URL(request.url)
  const token = url.searchParams.get('token') ?? ''
  if (!TOKEN_PATTERN.test(token)) return emptyResponse(404)

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    { auth: { persistSession: false } },
  )

  // calendar_feeds has no API grants. Only this service-role lookup can turn a
  // token into a user, and no token is ever returned by the function.
  const { data: feed, error: feedError } = await supabase
    .from('calendar_feeds')
    .select('user_id')
    .eq('token', token)
    .maybeSingle()

  if (feedError) {
    console.error('calendar feed lookup failed', feedError.message)
    return emptyResponse(500)
  }
  if (!feed) return emptyResponse(404)

  // Resolve memberships first. The following task query is restricted to this
  // exact list, so a token can never read groups the user does not belong to.
  const { data: memberships, error: memberError } = await supabase
    .from('members')
    .select('group_id')
    .eq('user_id', feed.user_id)

  if (memberError) {
    console.error('calendar membership query failed', memberError.message)
    return emptyResponse(500)
  }

  const groupIds = (memberships ?? []).map((membership) => membership.group_id)
  let tasks: Array<{
    id: string
    title: string
    deadline: string
    created_at: string
    notes: string | null
    link: string | null
    status: string
    courses: { name: string } | null
    groups: { name: string } | null
  }> = []

  if (groupIds.length > 0) {
    const { data, error: tasksError } = await supabase
      .from('tasks')
      .select('id, title, deadline, created_at, notes, link, status, courses(name), groups(name)')
      .in('group_id', groupIds)
      .order('deadline', { ascending: true })

    if (tasksError) {
      console.error('calendar tasks query failed', tasksError.message)
      return emptyResponse(500)
    }
    tasks = data ?? []
  }

  const events = tasks
    .filter((task) => task.status !== 'done')
    .map((task) => ({
      uid: task.id,
      title: task.courses?.name ? `${task.courses.name} · ${task.title}` : task.title,
      deadline: task.deadline,
      createdAt: task.created_at,
      description: [task.groups?.name ? `Group: ${task.groups.name}` : null, task.notes]
        .filter(Boolean)
        .join('\n'),
      url: task.link,
    }))

  const ics = buildCalendar(events)
  const download = url.searchParams.get('download') === '1'
  const headers = {
    ...CALENDAR_HEADERS,
    'Content-Disposition': download
      ? 'attachment; filename="deadlines.ics"'
      : 'inline; filename="deadlines.ics"',
  }

  return new Response(request.method === 'HEAD' ? null : ics, { headers })
})
