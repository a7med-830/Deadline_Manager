-- Deadlines — Phase 1 schema
-- Groups of university friends tracking assignments and projects together.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- 6 characters, A-Z without I/O and digits 2-9 (no look-alikes).
create or replace function private.generate_invite_code()
returns text
language sql
volatile
set search_path = ''
as $$
  select string_agg(
    substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1),
    ''
  )
  from generate_series(1, 6);
$$;

-- Google gives us full_name/name; fall back to the email local part.
create or replace function private.display_name_for(p_user_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select left(
    coalesce(
      nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''),
      nullif(btrim(u.raw_user_meta_data ->> 'name'), ''),
      split_part(u.email, '@', 1),
      'Member'
    ),
    80
  )
  from auth.users u
  where u.id = p_user_id;
$$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null
    constraint groups_name_check check (char_length(btrim(name)) between 1 and 60),
  invite_code text not null
    constraint groups_invite_code_key unique
    constraint groups_invite_code_format check (invite_code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  created_at timestamptz not null default now()
);

create table public.members (
  user_id uuid not null references auth.users (id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade,
  display_name text not null
    constraint members_display_name_check check (char_length(btrim(display_name)) between 1 and 80),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create index members_user_id_idx on public.members (user_id);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  title text not null
    constraint tasks_title_check check (char_length(btrim(title)) between 1 and 200),
  type text not null default 'assignment'
    constraint tasks_type_check check (type in ('assignment', 'project', 'exam')),
  course text not null default ''
    constraint tasks_course_check check (char_length(course) <= 40),
  deadline timestamptz not null,
  status text not null default 'todo'
    constraint tasks_status_check check (status in ('todo', 'doing', 'done')),
  priority text not null default 'normal'
    constraint tasks_priority_check check (priority in ('urgent', 'normal')),
  estimate_minutes integer
    constraint tasks_estimate_check check (estimate_minutes is null or estimate_minutes between 0 and 100000),
  assignee_id uuid,
  link text
    constraint tasks_link_check check (link is null or char_length(link) <= 2000),
  notes text
    constraint tasks_notes_check check (notes is null or char_length(notes) <= 5000),
  parent_task_id uuid,
  completed_at timestamptz,
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tasks_group_id_id_key unique (group_id, id),
  constraint tasks_assignee_member_fkey
    foreign key (group_id, assignee_id)
    references public.members (group_id, user_id)
    on delete set null (assignee_id),
  constraint tasks_parent_fkey
    foreign key (group_id, parent_task_id)
    references public.tasks (group_id, id)
    on delete cascade,
  constraint tasks_parent_not_self check (parent_task_id is null or parent_task_id <> id)
);

create index tasks_group_deadline_idx on public.tasks (group_id, deadline);
create index tasks_group_assignee_idx on public.tasks (group_id, assignee_id);
create index tasks_group_parent_idx on public.tasks (group_id, parent_task_id);

-- The caller is a member of this group. SECURITY DEFINER so RLS policies on
-- members can call it without recursing into the members policy.
create or replace function private.is_group_member(p_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.members m
    where m.group_id = p_group_id
      and m.user_id = (select auth.uid())
  );
$$;

-- Keep completed_at honest and protect immutable columns.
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
  end if;

  new.updated_at := now();
  return new;
end;
$$;

create trigger tasks_before_update
before update on public.tasks
for each row execute function private.tasks_before_update();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.groups enable row level security;
alter table public.members enable row level security;
alter table public.tasks enable row level security;

-- groups: only members can see their groups. Creation goes through the RPC.
create policy groups_select_member on public.groups
for select to authenticated
using ((select private.is_group_member(id)));

-- members: only members of the same group.
create policy members_select_group on public.members
for select to authenticated
using ((select private.is_group_member(group_id)));

create policy members_update_self on public.members
for update to authenticated
using (user_id = (select auth.uid()) and (select private.is_group_member(group_id)))
with check (user_id = (select auth.uid()) and (select private.is_group_member(group_id)));

-- tasks: full CRUD for group members only.
create policy tasks_select_group on public.tasks
for select to authenticated
using ((select private.is_group_member(group_id)));

create policy tasks_insert_group on public.tasks
for insert to authenticated
with check (
  (select private.is_group_member(group_id))
  and created_by = (select auth.uid())
);

create policy tasks_update_group on public.tasks
for update to authenticated
using ((select private.is_group_member(group_id)))
with check ((select private.is_group_member(group_id)));

create policy tasks_delete_group on public.tasks
for delete to authenticated
using ((select private.is_group_member(group_id)));

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------

revoke all on table public.groups, public.members, public.tasks from anon;
revoke all on table public.groups, public.members, public.tasks from authenticated;

grant select on table public.groups to authenticated;
grant select on table public.members to authenticated;
grant update (display_name) on table public.members to authenticated;
grant select, insert, update, delete on table public.tasks to authenticated;

-- Internal helpers are not callable through the API.
revoke all on function private.generate_invite_code() from public, anon, authenticated;
revoke all on function private.display_name_for(uuid) from public, anon, authenticated;
revoke all on function private.tasks_before_update() from public, anon, authenticated;
revoke all on function private.is_group_member(uuid) from public, anon;
grant execute on function private.is_group_member(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- RPCs
-- ---------------------------------------------------------------------------

create or replace function public.create_group(p_name text)
returns table (id uuid, name text, invite_code text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_name text := btrim(coalesce(p_name, ''));
  v_code text;
  v_group_id uuid;
  v_attempt integer;
begin
  if v_user_id is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;
  if char_length(v_name) not between 1 and 60 then
    raise exception 'Group name must be 1-60 characters' using errcode = '22023';
  end if;

  for v_attempt in 1..10 loop
    v_code := private.generate_invite_code();
    begin
      insert into public.groups (name, invite_code)
      values (v_name, v_code)
      returning groups.id into v_group_id;
      exit;
    exception when unique_violation then
      v_group_id := null;
    end;
  end loop;

  if v_group_id is null then
    raise exception 'Could not allocate an invite code' using errcode = 'P0001';
  end if;

  insert into public.members (user_id, group_id, display_name)
  values (v_user_id, v_group_id, private.display_name_for(v_user_id));

  return query
    select g.id, g.name, g.invite_code
    from public.groups g
    where g.id = v_group_id;
end;
$$;

-- Joins by exact code. Deliberately returns only the matched group, so a
-- caller cannot enumerate other groups.
create or replace function public.join_group(p_code text)
returns table (id uuid, name text, invite_code text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_group public.groups;
begin
  if v_user_id is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  select * into v_group
  from public.groups g
  where g.invite_code = v_code;

  if not found then
    raise exception 'Invalid invite code' using errcode = 'P0001';
  end if;

  insert into public.members (user_id, group_id, display_name)
  values (v_user_id, v_group.id, private.display_name_for(v_user_id))
  on conflict (group_id, user_id) do nothing;

  return query
    select v_group.id, v_group.name, v_group.invite_code;
end;
$$;

create or replace function public.rotate_invite_code(p_group_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text;
  v_attempt integer;
begin
  if (select auth.uid()) is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;
  if not private.is_group_member(p_group_id) then
    raise exception 'Not a member of this group' using errcode = '42501';
  end if;

  for v_attempt in 1..10 loop
    v_code := private.generate_invite_code();
    begin
      update public.groups set invite_code = v_code where id = p_group_id;
      return v_code;
    exception when unique_violation then
      v_code := null;
    end;
  end loop;

  raise exception 'Could not allocate an invite code' using errcode = 'P0001';
end;
$$;

revoke all on function public.create_group(text) from public, anon;
revoke all on function public.join_group(text) from public, anon;
revoke all on function public.rotate_invite_code(uuid) from public, anon;

grant execute on function public.create_group(text) to authenticated;
grant execute on function public.join_group(text) to authenticated;
grant execute on function public.rotate_invite_code(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------

alter table public.tasks replica identity full;
alter table public.members replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'tasks'
  ) then
    alter publication supabase_realtime add table public.tasks;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'members'
  ) then
    alter publication supabase_realtime add table public.members;
  end if;
end;
$$;
