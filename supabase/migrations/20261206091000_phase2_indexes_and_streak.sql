-- Deadlines — Phase 2 follow-up: covering FK indexes and on-time streak days.

create index if not exists classes_course_idx on public.classes (group_id, course_id);
create index if not exists classes_created_by_idx on public.classes (created_by);

create index if not exists course_links_group_course_idx on public.course_links (group_id, course_id);
create index if not exists course_links_created_by_idx on public.course_links (created_by);

create index if not exists course_notes_group_course_idx on public.course_notes (group_id, course_id);
create index if not exists course_notes_created_by_idx on public.course_notes (created_by);

create index if not exists task_comments_group_task_idx on public.task_comments (group_id, task_id);
create index if not exists task_comments_author_idx on public.task_comments (author_id);

-- Only days with at least one on-time completion count toward the streak.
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
    having max(day) >= ((now() at time zone 'UTC')::date - 1)
  ),
  recent as (
    select d.user_id,
           array_agg(distinct (d.completed_at at time zone 'UTC')::date
             order by (d.completed_at at time zone 'UTC')::date) as days
    from done d
    where d.completed_at <= d.deadline
      and (d.completed_at at time zone 'UTC')::date >= (now() at time zone 'UTC')::date - 6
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
