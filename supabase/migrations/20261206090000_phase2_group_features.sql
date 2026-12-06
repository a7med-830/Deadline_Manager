-- Deadlines — Phase 2: courses, comments, schedule, points and calendar feeds.

-- ---------------------------------------------------------------------------
-- Courses
-- ---------------------------------------------------------------------------

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  name text not null
    constraint courses_name_check check (char_length(btrim(name)) between 1 and 60),
  color text not null default 'ink'
    constraint courses_color_check check (color in ('ink', 'blue', 'orange', 'purple', 'green', 'yellow', 'grey')),
  created_at timestamptz not null default now(),
  constraint courses_group_id_id_key unique (group_id, id)
);

create unique index courses_group_name_key on public.courses (group_id, lower(btrim(name)));
create index courses_group_idx on public.courses (group_id);

-- Move tasks from free-text courses to real course rows without losing data.
with legacy as (
  select distinct on (group_id, lower(btrim(course)))
    group_id,
    btrim(course) as name,
    created_at
  from public.tasks
  where btrim(course) <> ''
  order by group_id, lower(btrim(course)), created_at
), numbered as (
  select group_id, name,
         row_number() over (partition by group_id order by lower(name)) as position
  from legacy
)
insert into public.courses (group_id, name, color)
select group_id, name,
       (array['ink', 'blue', 'orange', 'purple', 'green', 'yellow'])[1 + ((position - 1) % 6)]
from numbered;

alter table public.tasks add column course_id uuid;

update public.tasks t
set course_id = c.id
from public.courses c
where c.group_id = t.group_id
  and lower(c.name) = lower(btrim(t.course));

alter table public.tasks
  add constraint tasks_course_fkey
  foreign key (group_id, course_id)
  references public.courses (group_id, id)
  on delete set null (course_id);

alter table public.tasks drop column course;

create index tasks_group_course_idx on public.tasks (group_id, course_id);

-- ---------------------------------------------------------------------------
-- Course notes and links
-- ---------------------------------------------------------------------------

create table public.course_notes (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  course_id uuid not null,
  title text not null
    constraint course_notes_title_check check (char_length(btrim(title)) between 1 and 120),
  body text
    constraint course_notes_body_check check (body is null or char_length(body) <= 8000),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint course_notes_course_fkey
    foreign key (group_id, course_id)
    references public.courses (group_id, id)
    on delete cascade
);

create index course_notes_course_idx on public.course_notes (course_id, updated_at desc);

create table public.course_links (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  course_id uuid not null,
  label text not null
    constraint course_links_label_check check (char_length(btrim(label)) between 1 and 80),
  url text not null
    constraint course_links_url_check check (url ~ '^https?://' and char_length(url) <= 2000),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint course_links_course_fkey
    foreign key (group_id, course_id)
    references public.courses (group_id, id)
    on delete cascade
);

create index course_links_course_idx on public.course_links (course_id, created_at);

-- ---------------------------------------------------------------------------
-- Weekly class schedule (ISO weekday: 1 = Monday … 7 = Sunday)
-- ---------------------------------------------------------------------------

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  course_id uuid not null,
  day smallint not null
    constraint classes_day_check check (day between 1 and 7),
  start_time time not null,
  end_time time not null,
  location text
    constraint classes_location_check check (location is null or char_length(btrim(location)) <= 80),
  kind text not null default 'lecture'
    constraint classes_kind_check check (kind in ('lecture', 'section', 'lab')),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint classes_time_check check (end_time > start_time),
  constraint classes_course_fkey
    foreign key (group_id, course_id)
    references public.courses (group_id, id)
    on delete cascade
);

create index classes_group_day_idx on public.classes (group_id, day, start_time);

-- ---------------------------------------------------------------------------
-- Task comments
-- ---------------------------------------------------------------------------

create table public.task_comments (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  task_id uuid not null,
  author_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  body text not null
    constraint task_comments_body_check check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  constraint task_comments_task_fkey
    foreign key (group_id, task_id)
    references public.tasks (group_id, id)
    on delete cascade
);

create index task_comments_task_idx on public.task_comments (task_id, created_at);

-- ---------------------------------------------------------------------------
-- Points ledger. Written only by the trigger below; clients can read it but
-- never insert, update or delete, so points cannot be faked from the API.
-- ---------------------------------------------------------------------------

create table public.task_points (
  task_id uuid primary key references public.tasks (id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null,
  points integer not null
    constraint task_points_points_check check (points between 0 and 1000),
  awarded_at timestamptz not null default now(),
  constraint task_points_member_fkey
    foreign key (group_id, user_id)
    references public.members (group_id, user_id)
    on delete cascade
);

create index task_points_group_user_idx on public.task_points (group_id, user_id, awarded_at);

-- 20 points for finishing before the deadline, none when late.
create or replace function private.points_for(p_completed_at timestamptz, p_deadline timestamptz)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case
    when p_completed_at is null or p_deadline is null then 0
    when p_completed_at <= p_deadline then 20
    else 0
  end;
$$;

-- Clients may not backdate a completion. Direct SQL (no auth.uid()) can, so
-- migrations and fixtures can still seed history.
create or replace function private.tasks_before_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'done' then
    if new.completed_at is null or (select auth.uid()) is not null then
      new.completed_at := now();
    end if;
  else
    new.completed_at := null;
  end if;

  return new;
end;
$$;

create trigger tasks_before_insert
before insert on public.tasks
for each row execute function private.tasks_before_insert();

-- Never let a member rewrite completed_at on an already-done task. Phase 1's
-- rule stays: completing sets the timestamp, reopening clears it.
create or replace function private.tasks_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.group_id is distinct from old.group_id
     or new.created_by is distinct from old.created_by then
    raise exception 'group_id and created_by cannot change' using errcode = '42501';
  end if;

  if new.status = 'done' and old.status is distinct from 'done' then
    new.completed_at := now();
  elsif new.status <> 'done' then
    new.completed_at := null;
  else
    new.completed_at := old.completed_at;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

create or replace function private.tasks_track_points()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_points integer;
begin
  -- Only a transition into "done" can earn points. Editing the deadline or
  -- assignee of an already-done task leaves the ledger untouched.
  if tg_op = 'UPDATE' and new.status is not distinct from old.status then
    return new;
  end if;

  if new.status = 'done' then
    if new.assignee_id is null then
      return new;
    end if;

    v_points := private.points_for(new.completed_at, new.deadline);

    if v_points > 0 then
      insert into public.task_points (task_id, group_id, user_id, points, awarded_at)
      values (
        new.id,
        new.group_id,
        new.assignee_id,
        v_points,
        coalesce(new.completed_at, now())
      )
      on conflict (task_id) do nothing;
    end if;
  elsif tg_op = 'UPDATE' and old.status = 'done' then
    delete from public.task_points where task_id = new.id;
  end if;

  return new;
end;
$$;

create trigger tasks_track_points
after insert or update of status, completed_at, deadline, assignee_id on public.tasks
for each row execute function private.tasks_track_points();

-- Existing completions are backfilled with the same rule.
insert into public.task_points (task_id, group_id, user_id, points, awarded_at)
select t.id, t.group_id, t.assignee_id,
       private.points_for(t.completed_at, t.deadline),
       t.completed_at
from public.tasks t
join public.members m
  on m.group_id = t.group_id and m.user_id = t.assignee_id
where t.status = 'done'
  and t.completed_at is not null
  and t.assignee_id is not null
  and t.completed_at <= t.deadline
on conflict (task_id) do nothing;

-- ---------------------------------------------------------------------------
-- Calendar feed tokens (one secret token per user, never exposed via REST)
-- ---------------------------------------------------------------------------

create table public.calendar_feeds (
  user_id uuid primary key references auth.users (id) on delete cascade,
  token text not null unique
    default encode(extensions.gen_random_bytes(24), 'hex'),
  created_at timestamptz not null default now(),
  constraint calendar_feeds_token_check check (token ~ '^[a-f0-9]{48}$')
);

-- ---------------------------------------------------------------------------
-- updated_at helper for course notes
-- ---------------------------------------------------------------------------

create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger course_notes_touch
before update on public.course_notes
for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.courses enable row level security;
alter table public.course_notes enable row level security;
alter table public.course_links enable row level security;
alter table public.classes enable row level security;
alter table public.task_comments enable row level security;
alter table public.task_points enable row level security;
alter table public.calendar_feeds enable row level security;

create policy courses_select_group on public.courses
for select to authenticated
using ((select private.is_group_member(group_id)));

create policy courses_insert_group on public.courses
for insert to authenticated
with check ((select private.is_group_member(group_id)));

create policy courses_update_group on public.courses
for update to authenticated
using ((select private.is_group_member(group_id)))
with check ((select private.is_group_member(group_id)));

create policy courses_delete_group on public.courses
for delete to authenticated
using ((select private.is_group_member(group_id)));

create policy course_notes_select_group on public.course_notes
for select to authenticated
using ((select private.is_group_member(group_id)));

create policy course_notes_insert_group on public.course_notes
for insert to authenticated
with check (
  (select private.is_group_member(group_id))
  and created_by = (select auth.uid())
  and exists (
    select 1 from public.courses c
    where c.id = course_id and c.group_id = group_id
  )
);

create policy course_notes_update_group on public.course_notes
for update to authenticated
using ((select private.is_group_member(group_id)))
with check (
  (select private.is_group_member(group_id))
  and exists (
    select 1 from public.courses c
    where c.id = course_id and c.group_id = group_id
  )
);

create policy course_notes_delete_group on public.course_notes
for delete to authenticated
using ((select private.is_group_member(group_id)));

create policy course_links_select_group on public.course_links
for select to authenticated
using ((select private.is_group_member(group_id)));

create policy course_links_insert_group on public.course_links
for insert to authenticated
with check (
  (select private.is_group_member(group_id))
  and created_by = (select auth.uid())
  and exists (
    select 1 from public.courses c
    where c.id = course_id and c.group_id = group_id
  )
);

create policy course_links_update_group on public.course_links
for update to authenticated
using ((select private.is_group_member(group_id)))
with check (
  (select private.is_group_member(group_id))
  and exists (
    select 1 from public.courses c
    where c.id = course_id and c.group_id = group_id
  )
);

create policy course_links_delete_group on public.course_links
for delete to authenticated
using ((select private.is_group_member(group_id)));

create policy classes_select_group on public.classes
for select to authenticated
using ((select private.is_group_member(group_id)));

create policy classes_insert_group on public.classes
for insert to authenticated
with check (
  (select private.is_group_member(group_id))
  and created_by = (select auth.uid())
  and exists (
    select 1 from public.courses c
    where c.id = course_id and c.group_id = group_id
  )
);

create policy classes_update_group on public.classes
for update to authenticated
using ((select private.is_group_member(group_id)))
with check (
  (select private.is_group_member(group_id))
  and exists (
    select 1 from public.courses c
    where c.id = course_id and c.group_id = group_id
  )
);

create policy classes_delete_group on public.classes
for delete to authenticated
using ((select private.is_group_member(group_id)));

create policy task_comments_select_group on public.task_comments
for select to authenticated
using ((select private.is_group_member(group_id)));

create policy task_comments_insert_group on public.task_comments
for insert to authenticated
with check (
  (select private.is_group_member(group_id))
  and author_id = (select auth.uid())
  and exists (
    select 1 from public.tasks t
    where t.id = task_id and t.group_id = group_id
  )
);

create policy task_comments_delete_own on public.task_comments
for delete to authenticated
using (author_id = (select auth.uid()) and (select private.is_group_member(group_id)));

-- Points are read-only for members; only the trigger writes rows.
create policy task_points_select_group on public.task_points
for select to authenticated
using ((select private.is_group_member(group_id)));

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------

revoke all on table public.courses, public.course_notes, public.course_links,
  public.classes, public.task_comments, public.task_points, public.calendar_feeds
  from anon, authenticated;

grant select, insert, update, delete on table public.courses to authenticated;
grant select, insert, update, delete on table public.course_notes to authenticated;
grant select, insert, update, delete on table public.course_links to authenticated;
grant select, insert, update, delete on table public.classes to authenticated;
grant select, insert, delete on table public.task_comments to authenticated;
grant select on table public.task_points to authenticated;

revoke all on function private.points_for(timestamptz, timestamptz) from public, anon, authenticated;
revoke all on function private.tasks_before_insert() from public, anon, authenticated;
revoke all on function private.tasks_before_update() from public, anon, authenticated;
revoke all on function private.tasks_track_points() from public, anon, authenticated;
revoke all on function private.touch_updated_at() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- RPCs
-- ---------------------------------------------------------------------------

-- Returns the caller's calendar token, creating one on first use. The token
-- table itself has no grants, so tokens cannot be listed or changed directly.
create or replace function public.calendar_feed_token()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_token text;
begin
  if v_user_id is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  insert into public.calendar_feeds (user_id)
  values (v_user_id)
  on conflict (user_id) do update set user_id = excluded.user_id
  returning token into v_token;

  return v_token;
end;
$$;

revoke all on function public.calendar_feed_token() from public, anon;
grant execute on function public.calendar_feed_token() to authenticated;

-- Invalidate a leaked feed URL. The old token stops resolving immediately.
create or replace function public.rotate_calendar_feed_token()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_token text;
begin
  if v_user_id is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  insert into public.calendar_feeds (user_id, token)
  values (v_user_id, encode(extensions.gen_random_bytes(24), 'hex'))
  on conflict (user_id)
  do update set token = encode(extensions.gen_random_bytes(24), 'hex')
  returning token into v_token;

  return v_token;
end;
$$;

revoke all on function public.rotate_calendar_feed_token() from public, anon;
grant execute on function public.rotate_calendar_feed_token() to authenticated;

-- Monthly friendly leaderboard. SECURITY INVOKER, so the member-scoped RLS
-- policies decide who is visible: an outsider simply gets no rows.
-- Streaks use UTC days: consecutive days with at least one completed task,
-- ending today or yesterday. Points are only ever summed from the ledger.
create or replace function public.group_leaderboard(p_group_id uuid)
returns table (
  user_id uuid,
  display_name text,
  points bigint,
  tasks_done bigint,
  on_time bigint,
  late bigint,
  streak_days integer,
  recent_days date[]
)
language sql
stable
security invoker
set search_path = ''
as $$
  with month_start as (
    select date_trunc('month', (now() at time zone 'UTC')) at time zone 'UTC' as ts
  ),
  member_list as (
    select m.user_id, m.display_name
    from public.members m
    where m.group_id = p_group_id
  ),
  done as (
    select t.assignee_id as user_id, t.completed_at, t.deadline
    from public.tasks t
    where t.group_id = p_group_id
      and t.status = 'done'
      and t.completed_at is not null
      and t.assignee_id is not null
  ),
  month_done as (
    select d.*
    from done d, month_start ms
    where d.completed_at >= ms.ts
  ),
  day_rows as (
    select distinct d.user_id, (d.completed_at at time zone 'UTC')::date as day
    from done d
  ),
  islands as (
    select user_id, day,
           day - (row_number() over (partition by user_id order by day))::int as grp
    from day_rows
  ),
  streak as (
    select user_id, count(*)::int as length
    from islands
    group by user_id, grp
    having max(day) >= ((now() at time zone 'UTC')::date - 1)
  ),
  recent as (
    select d.user_id,
           array_agg(distinct (d.completed_at at time zone 'UTC')::date
             order by (d.completed_at at time zone 'UTC')::date) as days
    from done d
    where (d.completed_at at time zone 'UTC')::date >= (now() at time zone 'UTC')::date - 6
    group by d.user_id
  )
  select
    ml.user_id,
    ml.display_name,
    coalesce((
      select sum(tp.points)
      from public.task_points tp, month_start ms
      where tp.group_id = p_group_id
        and tp.user_id = ml.user_id
        and tp.awarded_at >= ms.ts
    ), 0)::bigint as points,
    (select count(*) from month_done md where md.user_id = ml.user_id)::bigint as tasks_done,
    (select count(*) from month_done md
      where md.user_id = ml.user_id and md.completed_at <= md.deadline)::bigint as on_time,
    (select count(*) from month_done md
      where md.user_id = ml.user_id and md.completed_at > md.deadline)::bigint as late,
    coalesce((select max(s.length) from streak s where s.user_id = ml.user_id), 0) as streak_days,
    coalesce((select r.days from recent r where r.user_id = ml.user_id), '{}'::date[]) as recent_days
  from member_list ml
  order by points desc, on_time desc, ml.display_name asc;
$$;

revoke all on function public.group_leaderboard(uuid) from public, anon;
grant execute on function public.group_leaderboard(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------

alter table public.task_comments replica identity full;

do $$
declare
  v_table text;
begin
  foreach v_table in array array['task_comments', 'courses', 'classes'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = v_table
    ) then
      execute format('alter publication supabase_realtime add table public.%I', v_table);
    end if;
  end loop;
end;
$$;
