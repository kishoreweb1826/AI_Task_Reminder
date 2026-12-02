import * as Notifications from 'expo-notifications';

import type { Task } from './tasks';

const channelId = 'tasks';
const reminderPrefix = 'hunter-task:';
let queue = Promise.resolve();

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
  }),
});

export async function setupNotifications(request: boolean) {
  await Notifications.setNotificationChannelAsync(channelId, {
    name: 'Task reminders', importance: Notifications.AndroidImportance.HIGH,
  });
  const current = await Notifications.getPermissionsAsync();
  if (current.granted || !request || !current.canAskAgain) return current.granted;
  return (await Notifications.requestPermissionsAsync()).granted;
}

function enqueue(work: () => Promise<void>) {
  const result = queue.then(work);
  queue = result.catch(() => undefined);
  return result;
}

export function clearReminders() {
  return enqueue(async () => {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(scheduled.filter(item => item.identifier.startsWith(reminderPrefix))
      .map(item => Notifications.cancelScheduledNotificationAsync(item.identifier)));
  });
}

export function reconcileReminders(userId: string, tasks: Task[]) {
  return enqueue(async () => {
    const desired = new Map<string, { task: Task; due: number }>();
    for (const task of tasks) {
      const due = task.due_at ? Date.parse(task.due_at) : 0;
      if (task.status === 'pending' && due > Date.now()) {
        desired.set(task.notification_id ?? `${reminderPrefix}${userId}:${task.id}`, { task, due });
      }
    }
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const item of scheduled) {
      if (!item.identifier.startsWith(reminderPrefix)) continue;
      const match = desired.get(item.identifier);
      if (match && item.content.data?.due === match.due && item.content.body === match.task.title) {
        desired.delete(item.identifier);
      } else {
        await Notifications.cancelScheduledNotificationAsync(item.identifier);
      }
    }
    for (const [identifier, { task, due }] of desired) {
      if (due <= Date.now()) continue;
      await Notifications.scheduleNotificationAsync({
        identifier,
        content: { title: 'HUNTER reminder', body: task.title, sound: 'default', data: { taskId: task.id, due } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: due, channelId },
      });
    }
  });
}
