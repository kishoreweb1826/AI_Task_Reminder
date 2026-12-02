import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { reconcileReminders, setupNotifications } from '@/lib/notifications';
import { errorText, listTasks, saveTask, setTaskStatus, sortTasks, type Status, type Task, type TaskDraft } from '@/lib/tasks';

type TaskStore = ReturnType<typeof useTaskStore>;
const TaskContext = createContext<TaskStore | null>(null);

function useTaskStore(userId: string) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [undoTasks, setUndoTasks] = useState<Task[]>([]);
  const [notificationStatus, setNotificationStatus] = useState<'unknown' | 'enabled' | 'denied' | 'error'>('unknown');
  const revision = useRef(0);
  const mounted = useRef(false);
  const undoTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refresh = useCallback(async () => {
    const request = ++revision.current;
    setLoading(true);
    try {
      const rows = await listTasks(userId);
      if (!mounted.current || request !== revision.current) return;
      setTasks(sortTasks(rows));
      setLoaded(true);
      setError('');
    } catch (failure) {
      if (mounted.current && request === revision.current) setError(errorText(failure));
    } finally {
      if (mounted.current && request === revision.current) setLoading(false);
    }
  }, [userId]);

  const updateNotifications = useCallback(async (request: boolean) => {
    try {
      const granted = await setupNotifications(request);
      if (mounted.current) setNotificationStatus(granted ? 'enabled' : 'denied');
    } catch {
      if (mounted.current) setNotificationStatus('error');
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void refresh();
    void updateNotifications(true);
    const appState = AppState.addEventListener('change', state => {
      if (state === 'active') {
        void refresh();
        void updateNotifications(false);
      }
    });
    return () => {
      mounted.current = false;
      revision.current += 1;
      appState.remove();
      if (undoTimeout.current) clearTimeout(undoTimeout.current);
    };
  }, [refresh, updateNotifications, userId]);

  useEffect(() => {
    if (!loaded || notificationStatus !== 'enabled') return;
    let active = true;
    void reconcileReminders(userId, tasks).catch(() => {
      if (active) setNotificationStatus('error');
    });
    return () => { active = false; };
  }, [loaded, notificationStatus, tasks, userId]);

  const applyChanges = useCallback((changed: Task[]) => {
    if (!mounted.current || !changed.length) return;
    revision.current += 1;
    setLoading(false);
    setTasks(current => {
      const byId = new Map(current.map(task => [task.id, task]));
      for (const task of changed) {
        const previous = byId.get(task.id);
        if (previous && previous.updated_at > task.updated_at) continue;
        if (task.status === 'deleted') byId.delete(task.id);
        else byId.set(task.id, task);
      }
      return sortTasks([...byId.values()]);
    });
    const deleted = changed.filter(task => task.status === 'deleted');
    if (deleted.length) {
      setUndoTasks(current => [...current.filter(task => !deleted.some(row => row.id === task.id)), ...deleted]);
      if (undoTimeout.current) clearTimeout(undoTimeout.current);
      undoTimeout.current = setTimeout(() => setUndoTasks([]), 8000);
    }
    void refresh();
  }, [refresh]);

  async function save(draft: TaskDraft, task?: Task) {
    applyChanges([await saveTask(draft, task)]);
  }

  async function changeStatus(task: Task, status: Status) {
    applyChanges([await setTaskStatus(task, status)]);
  }

  async function undo() {
    const pending = [...undoTasks];
    const results = await Promise.allSettled(pending.map(task => setTaskStatus(task, 'pending')));
    const restored: Task[] = [];
    for (const result of results) if (result.status === 'fulfilled') restored.push(result.value);
    setUndoTasks(current => current.filter(task => !restored.some(row => row.id === task.id)));
    applyChanges(restored);
    if (restored.length < pending.length) throw new Error('Some tasks could not be restored. Try again.');
  }

  return { tasks, loaded, loading, error, refresh, save, changeStatus, applyChanges, undo, undoTasks,
    notificationStatus, enableNotifications: () => updateNotifications(true) };
}

export function TasksProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const store = useTaskStore(userId);
  return <TaskContext.Provider value={store}>{children}</TaskContext.Provider>;
}

export function useTasks() {
  const store = useContext(TaskContext);
  if (!store) throw new Error('Tasks need a signed-in session.');
  return store;
}
