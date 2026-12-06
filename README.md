# Deadlines

Mobile-first assignment and group-project tracking for a small group of friends.
Built with Vite, React, TypeScript, Tailwind CSS and Supabase.

## Features

- Today and group board views, projects with subtasks, filters and realtime tasks.
- Groups with invite codes and member-scoped row-level security.
- Realtime task comments with authors and timestamps.
- Courses with tasks, shared notes and links.
- Weekly lecture/section/lab schedule and a next-class card.
- Downloadable and subscribable per-user iCalendar feeds.
- Server-awarded on-time points, streaks and a friendly group leaderboard.
- Light/dark themes; English UI with RTL-ready styling.

## Local setup

Requires Node.js and a Supabase project.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Fill `.env.local` from Supabase **Project Settings → API**:

```dotenv
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-publishable-or-anon-key
```

The publishable key is safe in the browser. Never put a service-role key or any
other secret in `.env.local`, source code, chat or Git. `.env.local` is ignored.

## Database

Migrations are in `supabase/migrations/`. Apply them with the Supabase CLI:

```sh
supabase link --project-ref your-project-ref
supabase db push
```

Every user-facing table has RLS. Group content uses the same membership rule;
only members of a group can read or change it. Direct writes to `members` and
`task_points` are not available to clients.

Points are written by a database trigger: 20 for completion at or before the
deadline, 0 for late completion. `group_leaderboard` calculates monthly points
and Cairo-day streaks. Weekly counters use Saturday–Friday in Africa/Cairo.
Reopening a task removes its ledger entry. Deadline edits
on an already-completed task cannot create points, and API users cannot backdate
`completed_at`.

## Calendar feed

`supabase/functions/calendar/` contains the public token-authenticated feed.
Deploy it without JWT verification because calendar applications cannot send a
user's Supabase session:

```sh
supabase functions deploy calendar --no-verify-jwt
```

The function uses its server-side service role only to resolve the secret token,
read that user's memberships and query those groups' tasks. The token table has
no anonymous/authenticated grants. A bad or rotated token returns an empty 404.
The service-role read grants required by the function are included in the
migrations; do not copy that role key into frontend environment variables.

In the app, open **Group → Settings → Calendar** on mobile, or **Settings** in
the desktop sidebar. Copy the feed URL into Google Calendar under **Other
calendars → From URL**, or use **Download .ics** for a one-time import. Resetting
the URL immediately invalidates the old feed.

## Checks

```sh
npm run typecheck
npm run lint
npm run test
npm run build
```

Unit tests cover dates, task grouping/filtering, next-class selection, points,
streak-week rendering and RFC 5545 output (escaping, UTF-8 folding, CRLF endings,
UTC timestamps and calendar structure).

## Project layout

- `src/context/` — authentication and active-group workspace data/realtime.
- `src/components/` — shared Paper-style UI and forms.
- `src/pages/` — Today, Board, task/comments, Courses, Schedule, Group,
  Leaderboard and Settings.
- `src/lib/` — types, date/schedule/gamification logic and the shared ICS writer.
- `supabase/migrations/` — schema, RLS, triggers and RPCs.
- `supabase/functions/calendar/` — token-scoped ICS edge function.
- `docs/desgin/` — supplied Paper design references (folder name as provided).
