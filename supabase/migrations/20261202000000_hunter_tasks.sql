begin;

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 180),
  notes text check (char_length(notes) <= 2000),
  due_at timestamptz,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  category text check (char_length(category) <= 80),
  status text not null default 'pending' check (status in ('pending', 'done', 'deleted')),
  deleted_from text check (deleted_from in ('pending', 'done')),
  notification_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.task_events (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  action text not null,
  detail jsonb,
  created_at timestamptz not null default now()
);

create index tasks_user_due_idx on public.tasks (user_id, due_at, id);
create index task_events_user_created_idx on public.task_events (user_id, created_at desc);

alter table public.tasks enable row level security;
alter table public.task_events enable row level security;

revoke all on public.tasks, public.task_events from anon, authenticated;
grant select on public.tasks, public.task_events to authenticated;
grant insert (title, notes, due_at, priority, category) on public.tasks to authenticated;
grant update (title, notes, due_at, priority, category, status) on public.tasks to authenticated;

create policy tasks_select on public.tasks for select to authenticated using ((select auth.uid()) = user_id);
create policy tasks_insert on public.tasks for insert to authenticated with check ((select auth.uid()) = user_id);
create policy tasks_update on public.tasks for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy events_select on public.task_events for select to authenticated using ((select auth.uid()) = user_id);

create function public.prepare_hunter_task() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    new.updated_at := clock_timestamp();
    if new.status = 'deleted' and old.status <> 'deleted' then
      new.deleted_from := old.status;
    elsif old.status = 'deleted' and new.status <> 'deleted' then
      new.status := coalesce(old.deleted_from, 'pending');
      new.deleted_from := null;
    end if;
  end if;
  new.notification_id := case when new.status = 'pending' and new.due_at is not null
    then 'hunter-task:' || new.user_id::text || ':' || new.id::text end;
  return new;
end;
$$;

create function public.audit_hunter_task() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  event_action text;
  event_detail jsonb;
begin
  if tg_op = 'INSERT' then
    event_action := 'created';
  else
    event_action := case
      when old.status = 'deleted' and new.status <> 'deleted' then 'restored'
      when new.status = 'deleted' and old.status <> 'deleted' then 'deleted'
      when new.status = 'done' and old.status <> 'done' then 'completed'
      when old.status = 'done' and new.status = 'pending' then 'reopened'
      when new.due_at is distinct from old.due_at then 'rescheduled'
      else 'updated'
    end;
    event_detail := jsonb_build_object('previous_status', old.status, 'previous_due_at', old.due_at);
  end if;
  insert into public.task_events (user_id, task_id, action, detail)
    values (new.user_id, new.id, event_action, event_detail);
  return new;
end;
$$;

create trigger prepare_hunter_task before insert or update on public.tasks
  for each row execute function public.prepare_hunter_task();
create trigger audit_hunter_task after insert or update on public.tasks
  for each row execute function public.audit_hunter_task();

revoke all on function public.prepare_hunter_task() from public;
revoke all on function public.audit_hunter_task() from public;

commit;
