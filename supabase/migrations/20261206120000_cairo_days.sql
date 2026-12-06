-- Deadlines — count calendar days and weeks in Africa/Cairo.
-- Earlier migrations are intentionally unchanged; this replaces the live RPC.

create or replace function private.cairo_day(p_value timestamptz)
returns date
language sql
stable
set search_path = ''
as $$
  select (p_value at time zone 'Africa/Cairo')::date;
$$;

create or replace function private.cairo_today()
returns date
language sql
stable
set search_path = ''
as $$
  select private.cairo_day(now());
$$;

revoke execute on function private.cairo_day(timestamptz) from public, anon;
revoke execute on function private.cairo_today() from public, anon;
grant execute on function private.cairo_day(timestamptz) to authenticated;
grant execute on function private.cairo_today() to authenticated;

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
    select date_trunc('month', private.cairo_today())::date as day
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
    where private.cairo_day(d.completed_at) >= ms.day
  ),
  day_rows as (
    select distinct d.user_id, private.cairo_day(d.completed_at) as day
    from done d
    where d.completed_at <= d.deadline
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
    having max(day) >= private.cairo_today() - 1
  ),
  recent as (
    select d.user_id,
           array_agg(distinct private.cairo_day(d.completed_at)
             order by private.cairo_day(d.completed_at)) as days
    from done d
    where d.completed_at <= d.deadline
      and private.cairo_day(d.completed_at) >= private.cairo_today() - 6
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
        and private.cairo_day(tp.awarded_at) >= ms.day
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
