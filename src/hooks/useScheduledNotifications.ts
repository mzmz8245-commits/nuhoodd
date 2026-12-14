import { useEffect, useRef, useState } from 'react';
import type {
  FeedbackNotification,
  NotificationPreferences,
  NuhoodStore,
  ScheduledNotificationCategory,
} from '../types/nuhood';
import { getScheduledNotificationText } from '../services/notificationService';
import {
  synchronizeNativeScheduledReminders,
  type NativeScheduledReminder,
} from '../services/nativeNotificationService';
import { isNativeCapacitorApp } from '../services/pushNotificationService';

const CATEGORY_ORDER: ScheduledNotificationCategory[] = [
  'worship',
  'academics',
  'fitness',
  'routine',
  'projects',
  'motivation',
];
const SENT_STORAGE_KEY = 'nuhood_scheduled_notifications_sent_v1';
const LATE_GRACE_MINUTES = 10;

function getLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function readSentKeys(): Set<string> {
  try {
    const raw = localStorage.getItem(SENT_STORAGE_KEY);
    const values: unknown = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(values) ? values.filter((value) => typeof value === 'string') : []);
  } catch {
    return new Set();
  }
}

export function useScheduledNotifications(
  store: NuhoodStore,
  preferences: NotificationPreferences,
  categoryLabels: Record<ScheduledNotificationCategory, string>,
  onNotification: (notification: FeedbackNotification) => void,
  scheduleConfirmationError: (confirmed: number, requested: number, actual: number) => string,
  scheduleUnsupportedMessage: string
) {
  const [error, setError] = useState<string | null>(null);
  const [nativeScheduleError, setNativeScheduleError] = useState<string | null>(null);
  const [nativePendingReminders, setNativePendingReminders] = useState<NativeScheduledReminder[]>([]);
  const [syncingNativeReminders, setSyncingNativeReminders] = useState(false);
  const storeRef = useRef(store);
  const preferencesRef = useRef(preferences);
  const labelsRef = useRef(categoryLabels);
  const onNotificationRef = useRef(onNotification);
  storeRef.current = store;
  preferencesRef.current = preferences;
  labelsRef.current = categoryLabels;
  onNotificationRef.current = onNotification;
  const nativeScheduleSignature = JSON.stringify({
    enabled: preferences.enabled,
    browserEnabled: preferences.browserEnabled,
    soundEnabled: preferences.soundEnabled,
    categories: preferences.categories,
    times: preferences.times,
    language: store.preferences.language,
    muted: store.preferences.muted,
  });

  useEffect(() => {
    let active = true;
    setSyncingNativeReminders(true);
    void synchronizeNativeScheduledReminders(
      preferencesRef.current,
      labelsRef.current,
      storeRef.current
    ).then(
      (result) => {
        if (!active) return;
        setNativePendingReminders(result.reminders);
        setSyncingNativeReminders(false);
        if (isNativeCapacitorApp() && !result.supported) {
          setNativeScheduleError(scheduleUnsupportedMessage);
        } else if (result.supported && !result.complete) {
          setNativeScheduleError(
            scheduleConfirmationError(
              result.confirmedCount,
              result.requestedCount,
              result.reminders.length
            )
          );
        } else {
          setNativeScheduleError(null);
        }
      },
      (scheduleError: unknown) => {
        if (active) {
          setSyncingNativeReminders(false);
          setNativeScheduleError(
            scheduleError instanceof Error
              ? scheduleError.message
              : 'Unable to schedule native notifications.'
          );
        }
      }
    );
    return () => {
      active = false;
    };
  }, [nativeScheduleSignature, scheduleConfirmationError, scheduleUnsupportedMessage]);

  useEffect(() => {
    let active = true;
    let isChecking = false;
    const sentKeys = readSentKeys();
    const processingKeys = new Set<string>();

    const checkSchedule = async () => {
      if (isChecking) return;
      isChecking = true;
      try {
        const now = new Date();
        const dayKey = getLocalDateKey(now);
        const nowMinutes = now.getHours() * 60 + now.getMinutes();
        const currentPreferences = preferencesRef.current;
        if (!currentPreferences.enabled) return;

        for (const category of CATEGORY_ORDER) {
          if (!currentPreferences.categories[category]) continue;
          const time = currentPreferences.times[category];
          if (typeof time !== 'string' || !/^\d{2}:\d{2}$/.test(time)) continue;
          const [hourPart, minutePart] = time.split(':');
          const hour = Number(hourPart);
          const minute = Number(minutePart);
          if (
            !Number.isInteger(hour) ||
            !Number.isInteger(minute) ||
            hour < 0 ||
            hour > 23 ||
            minute < 0 ||
            minute > 59
          ) {
            continue;
          }

          const dueMinutes = hour * 60 + minute;
          const key = `${category}:${dayKey}`;
          if (
            nowMinutes < dueMinutes ||
            nowMinutes - dueMinutes > LATE_GRACE_MINUTES ||
            sentKeys.has(key) ||
            processingKeys.has(key)
          ) {
            continue;
          }

          sentKeys.add(key);
          processingKeys.add(key);
          try {
            localStorage.setItem(SENT_STORAGE_KEY, JSON.stringify([...sentKeys].slice(-1500)));
          } catch {
            // The in-memory key prevents duplicate delivery during this session.
          }

          try {
            const currentStore = storeRef.current;
            const result = await getScheduledNotificationText(category, currentStore);
            const latestPreferences = preferencesRef.current;
            if (
              active &&
              latestPreferences.enabled &&
              latestPreferences.categories[category]
            ) {
              const notification: FeedbackNotification = {
                id: key,
                category,
                title: labelsRef.current[category],
                body: result.text,
                createdAt: new Date().toISOString(),
              };
              onNotificationRef.current(notification);
            }
            setError(null);
          } catch (scheduleError) {
            sentKeys.delete(key);
            if (active) {
              setError(
                scheduleError instanceof Error
                  ? scheduleError.message
                  : 'Unable to create the scheduled notification.'
              );
            }
            try {
              localStorage.setItem(SENT_STORAGE_KEY, JSON.stringify([...sentKeys].slice(-1500)));
            } catch {
              // The failed schedule remains retryable for this app session.
            }
          } finally {
            processingKeys.delete(key);
          }
        }
      } catch (scheduleError) {
        if (active) {
          setError(
            scheduleError instanceof Error
              ? scheduleError.message
              : 'Unable to check scheduled notifications.'
          );
        }
      } finally {
        isChecking = false;
      }
    };

    const checkWhenVisible = () => {
      if (document.visibilityState === 'visible') void checkSchedule();
    };

    void checkSchedule();
    const intervalId = window.setInterval(() => void checkSchedule(), 15_000);
    document.addEventListener('visibilitychange', checkWhenVisible);
    return () => {
      active = false;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', checkWhenVisible);
    };
  }, []);

  return {
    error: error ?? nativeScheduleError,
    nativePendingReminders,
    syncingNativeReminders,
  };
}
