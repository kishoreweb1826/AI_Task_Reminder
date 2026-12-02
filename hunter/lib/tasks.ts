import { requireSupabase } from './supabase';

export const priorities = ['low', 'medium', 'high'] as const;
export type Priority = typeof priorities[number];
export type Status = 'pending' | 'done' | 'deleted';

export type Task = {
  id: string;
  title: string;
  notes: string | null;
  due_at: string | null;
  priority: Priority;
  category: string | null;
  status: Status;
  notification_id: string | null;
  created_at: string;
  updated_at: string;
};

export type TaskDraft = Pick<Task, 'title'> & Partial<Pick<Task, 'notes' | 'due_at' | 'priority' | 'category'>>;
export type TaskEvent = { id: number; action: string; created_at: string; task: { title: string } | null };

const fields = 'id,title,notes,due_at,priority,category,status,notification_id,created_at,updated_at';
const endOfPage = 200;

export async function listTasks(userId: string) {
  const db = requireSupabase();
  const tasks: Task[] = [];
  for (let offset = 0; ; offset += endOfPage) {
    const { data, error } = await db.from('tasks').select(fields).eq('user_id', userId)
      .neq('status', 'deleted').order('id').range(offset, offset + endOfPage - 1);
    if (error) throw new Error(error.message);
    tasks.push(...data as Task[]);
    if (data.length < endOfPage) return tasks;
  }
}

export async function saveTask(draft: TaskDraft, task?: Task) {
  const table = requireSupabase().from('tasks');
  const request = task
    ? table.update(draft).eq('id', task.id).eq('updated_at', task.updated_at).neq('status', 'deleted')
    : table.insert(draft);
  const { data, error } = await request.select(fields).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error('This task changed. Refresh and reopen it to edit the latest version.');
  return data as Task;
}

export async function setTaskStatus(task: Task, status: Status) {
  const { data, error } = await requireSupabase().from('tasks').update({ status })
    .eq('id', task.id).eq('status', task.status).select(fields).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error('This task changed. Refresh and try again.');
  return data as Task;
}

export async function listTaskEvents() {
  const { data, error } = await requireSupabase().from('task_events')
    .select('id,action,created_at,task:tasks(title)').order('id', { ascending: false }).limit(50)
    .overrideTypes<TaskEvent[], { merge: false }>();
  if (error) throw new Error(error.message);
  return data;
}

export const errorText = (error: unknown) => error instanceof Error ? error.message : 'Something went wrong.';

export function dueLabel(value: string) {
  return new Date(value).toLocaleString(undefined, {
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  });
}

export function sortTasks(tasks: Task[]) {
  return [...tasks].sort((a, b) => {
    const first = a.due_at ? Date.parse(a.due_at) : Number.POSITIVE_INFINITY;
    const second = b.due_at ? Date.parse(b.due_at) : Number.POSITIVE_INFINITY;
    if (first !== second) return first - second;
    return a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id);
  });
}
