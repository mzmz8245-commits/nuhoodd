import { Capacitor } from '@capacitor/core';
import {
  LocalNotifications,
  type PendingLocalNotificationSchema,
} from '@capacitor/local-notifications';
import type {
  NotificationPreferences,
  NuhoodStore,
  ScheduledNotificationCategory,
} from '../types/nuhood';
import { getScheduledNotificationText } from './notificationService';

const CATEGORY_ORDER: ScheduledNotificationCategory[] = [
  'worship',
  'academics',
  'fitness',
  'routine',
  'projects',
  'motivation',
];

const SCHEDULED_NOTIFICATION_IDS: Record<ScheduledNotificationCategory, number> = {
  worship: 81_001,
  academics: 81_002,
  fitness: 81_003,
  routine: 81_004,
  projects: 81_005,
  motivation: 81_006,
};

export interface NativeScheduledReminder {
  id: number;
  title: string;
  time: string | null;
  repeatsDaily: boolean;
}

export interface NativeScheduleSyncResult {
  supported: boolean;
  requestedCount: number;
  confirmedCount: number;
  complete: boolean;
  reminders: NativeScheduledReminder[];
}

let synchronizationQueue: Promise<void> = Promise.resolve();

function parseReminderTime(time: string): { hour: number; minute: number } | null {
  if (!/^\d{2}:\d{2}$/.test(time)) return null;
  const [hour, minute] = time.split(':').map(Number);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return { hour, minute };
}

function formatPendingTime(
  notification: PendingLocalNotificationSchema
): string | null {
  const { hour, minute } = notification.schedule?.on ?? {};
  if (
    typeof hour === 'number' &&
    typeof minute === 'number' &&
    hour >= 0 &&
    hour <= 23 &&
    minute >= 0 &&
    minute <= 59
  ) {
    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  }
  return null;
}

async function readPendingReminders(): Promise<NativeScheduledReminder[]> {
  const scheduledIds = new Set(Object.values(SCHEDULED_NOTIFICATION_IDS));
  const { notifications } = await LocalNotifications.getPending();
  return notifications
    .filter((notification) => scheduledIds.has(notification.id))
    .map((notification) => ({
      id: notification.id,
      title: notification.title,
      time: formatPendingTime(notification),
      repeatsDaily: notification.schedule?.repeats === true,
    }));
}

async function waitForPendingReminders(
  expectedReminders: Array<{ id: number; time: string }>
): Promise<NativeScheduledReminder[]> {
  let reminders: NativeScheduledReminder[] = [];
  for (let attempt = 0; attempt < 6; attempt += 1) {
    reminders = await readPendingReminders();
    const matchesExpected =
      reminders.length === expectedReminders.length &&
      expectedReminders.every((expected) =>
        reminders.some((reminder) =>
          reminder.id === expected.id &&
          reminder.time === expected.time &&
          reminder.repeatsDaily
        )
      );
    if (matchesExpected || attempt === 5) return reminders;
    await new Promise((resolve) => window.setTimeout(resolve, 200));
  }
  return reminders;
}

async function synchronizeNativeScheduledRemindersNow(
  preferences: NotificationPreferences,
  categoryLabels: Record<ScheduledNotificationCategory, string>,
  store: NuhoodStore
): Promise<NativeScheduleSyncResult> {
  if (
    !Capacitor.isNativePlatform() ||
    !Capacitor.isPluginAvailable('LocalNotifications')
  ) {
    return {
      supported: false,
      requestedCount: 0,
      confirmedCount: 0,
      complete: false,
      reminders: [],
    };
  }

  const scheduledIds = new Set(Object.values(SCHEDULED_NOTIFICATION_IDS));
  const { notifications: pending } = await LocalNotifications.getPending();
  const scheduledToCancel = pending
    .filter((notification) => scheduledIds.has(notification.id))
    .map(({ id }) => ({ id }));
  if (scheduledToCancel.length > 0) {
    await LocalNotifications.cancel({ notifications: scheduledToCancel });
  }

  await waitForPendingReminders([]);
  if (!preferences.enabled || !preferences.browserEnabled) {
    const reminders = await readPendingReminders();
    return {
      supported: true,
      requestedCount: 0,
      confirmedCount: 0,
      complete: reminders.length === 0,
      reminders,
    };
  }
  const { display } = await LocalNotifications.checkPermissions();
  if (display !== 'granted') {
    const reminders = await readPendingReminders();
    return {
      supported: true,
      requestedCount: 0,
      confirmedCount: 0,
      complete: reminders.length === 0,
      reminders,
    };
  }

  const notifications = [];
  const expectedReminders: Array<{ id: number; time: string }> = [];
  for (const category of CATEGORY_ORDER) {
    if (!preferences.categories[category]) continue;
    const time = parseReminderTime(preferences.times[category]);
    if (!time) continue;

    const result = await getScheduledNotificationText(category, store);
    notifications.push({
      id: SCHEDULED_NOTIFICATION_IDS[category],
      title: categoryLabels[category],
      body: result.text,
      schedule: { on: time, repeats: true },
      sound: preferences.soundEnabled && !store.preferences.muted ? 'default' : undefined,
      foreground: false,
    });
    expectedReminders.push({
      id: SCHEDULED_NOTIFICATION_IDS[category],
      time: preferences.times[category],
    });
  }

  if (notifications.length > 0) {
    await LocalNotifications.schedule({ notifications });
  }

  const reminders = await waitForPendingReminders(expectedReminders);
  const confirmedCount = expectedReminders.filter((expected) =>
    reminders.some((reminder) =>
      reminder.id === expected.id &&
      reminder.time === expected.time &&
      reminder.repeatsDaily
    )
  ).length;
  return {
    supported: true,
    requestedCount: expectedReminders.length,
    confirmedCount,
    complete:
      confirmedCount === expectedReminders.length &&
      reminders.length === expectedReminders.length,
    reminders,
  };
}

export function synchronizeNativeScheduledReminders(
  preferences: NotificationPreferences,
  categoryLabels: Record<ScheduledNotificationCategory, string>,
  store: NuhoodStore
): Promise<NativeScheduleSyncResult> {
  const synchronization = synchronizationQueue.then(() =>
    synchronizeNativeScheduledRemindersNow(preferences, categoryLabels, store)
  );
  synchronizationQueue = synchronization.then(
    () => undefined,
    () => undefined
  );
  return synchronization;
}
