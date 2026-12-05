-- Covering index for the created_by foreign key (advisor 0001).
create index if not exists tasks_created_by_idx on public.tasks (created_by);
