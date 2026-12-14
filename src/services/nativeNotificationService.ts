import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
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

function parseReminderTime(time: string): { hour: number; minute: number } | null {
  if (!/^\d{2}:\d{2}$/.test(time)) return null;
  const [hour, minute] = time.split(':').map(Number);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return { hour, minute };
}

export async function synchronizeNativeScheduledReminders(
  preferences: NotificationPreferences,
  categoryLabels: Record<ScheduledNotificationCategory, string>,
  store: NuhoodStore
): Promise<void> {
  if (
    !Capacitor.isNativePlatform() ||
    !Capacitor.isPluginAvailable('LocalNotifications')
  ) {
    return;
  }

  const scheduledIds = new Set(Object.values(SCHEDULED_NOTIFICATION_IDS));
  const { notifications: pending } = await LocalNotifications.getPending();
  const scheduledToCancel = pending
    .filter((notification) => scheduledIds.has(notification.id))
    .map(({ id }) => ({ id }));
  if (scheduledToCancel.length > 0) {
    await LocalNotifications.cancel({ notifications: scheduledToCancel });
  }

  if (!preferences.enabled || !preferences.browserEnabled) return;
  const { display } = await LocalNotifications.checkPermissions();
  if (display !== 'granted') return;

  const notifications = [];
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
  }

  if (notifications.length > 0) {
    await LocalNotifications.schedule({ notifications });
  }
}
