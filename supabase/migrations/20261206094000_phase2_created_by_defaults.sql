-- Match tasks and task_comments: the API should stamp the authenticated author
-- when a member creates a class, note or link. The RLS policies require this.

alter table public.classes
  alter column created_by set default auth.uid();

alter table public.course_notes
  alter column created_by set default auth.uid();

alter table public.course_links
  alter column created_by set default auth.uid();
