import { useEffect, useState } from 'react';
import type { FeedbackItem, FeedbackMessage, FeedbackNotification } from '../types/nuhood';
import type { TranslationBundle } from '../i18n/translations';
import { feedbackMessageService } from '../services/feedbackMessageService';
import { feedbackService } from '../services/feedbackService';
import { showFeedbackNotification } from '../services/pushNotificationService';
import { supabase } from '../services/supabaseClient';

const SEEN_KEYS_STORAGE = 'nuhood_feedback_seen_notifications_v1';
const PENDING_STORAGE = 'nuhood_feedback_pending_notifications_v1';
const RECENT_WINDOW_MS = 24 * 60 * 60 * 1000;

function readStringSet(key: string): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const stored = localStorage.getItem(key);
    const values: unknown = stored ? JSON.parse(stored) : [];
    return new Set(Array.isArray(values) ? values.filter((value) => typeof value === 'string') : []);
  } catch {
    return new Set();
  }
}

function readPendingNotifications(): FeedbackNotification[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(PENDING_STORAGE);
    const values: unknown = stored ? JSON.parse(stored) : [];
    return Array.isArray(values) ? (values as FeedbackNotification[]) : [];
  } catch {
    return [];
  }
}

function persistPendingNotifications(notifications: FeedbackNotification[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PENDING_STORAGE, JSON.stringify(notifications));
  } catch {
    // Notifications remain available for the current app session.
  }
}

function createNotification(
  kind: 'ai' | 'completed',
  report: FeedbackItem,
  eventId: string,
  timestamp: string,
  translations: TranslationBundle['feedback']
): FeedbackNotification {
  return {
    id: `${kind}:${report.id}:${eventId}`,
    feedbackId: report.id,
    title: report.title,
    body:
      kind === 'ai'
        ? translations.notificationAiReply
        : translations.notificationCompleted,
    createdAt: timestamp,
  };
}

export function useFeedbackNotifications(translations: TranslationBundle['feedback']) {
  const [notifications, setNotifications] = useState<FeedbackNotification[]>(
    readPendingNotifications
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let hasInitialSnapshot = false;
    let isRefreshing = false;
    let previousMessageIds = new Set<string>();
    let previousStatuses = new Map<string, FeedbackItem['status']>();

    const refresh = async () => {
      if (isRefreshing) return;
      isRefreshing = true;
      try {
        const reports = await feedbackService.list();
        const messages = await feedbackMessageService.listForFeedbacks(
          reports.map((report) => report.id)
        );
        if (!active) return;

        const reportsById = new Map(reports.map((report) => [report.id, report]));
        const now = Date.now();
        const candidates: FeedbackNotification[] = [];

        for (const message of messages) {
          if (message.sender !== 'ai') continue;
          const isNew = hasInitialSnapshot
            ? !previousMessageIds.has(message.id)
            : now - Date.parse(message.created_at) <= RECENT_WINDOW_MS;
          const report = reportsById.get(message.feedback_id);
          if (isNew && report) {
            candidates.push(
              createNotification('ai', report, message.id, message.created_at, translations)
            );
          }
        }

        for (const report of reports) {
          if (report.status !== 'Deployed') continue;
          const wasCompleted = previousStatuses.get(report.id) === 'Deployed';
          const updatedAt = report.updatedAt || report.createdAt;
          const isRecent = now - Date.parse(updatedAt) <= RECENT_WINDOW_MS;
          if ((hasInitialSnapshot && !wasCompleted) || (!hasInitialSnapshot && isRecent)) {
            candidates.push(
              createNotification('completed', report, updatedAt, updatedAt, translations)
            );
          }
        }

        const seenKeys = readStringSet(SEEN_KEYS_STORAGE);
        const unseen = candidates.filter((notification) => !seenKeys.has(notification.id));
        if (unseen.length > 0) {
          unseen.forEach((notification) => seenKeys.add(notification.id));
          try {
            localStorage.setItem(SEEN_KEYS_STORAGE, JSON.stringify([...seenKeys].slice(-1000)));
          } catch {
            // In-session de-duplication still applies through the previous snapshot.
          }

          setNotifications((current) => {
            const existingIds = new Set(current.map((notification) => notification.id));
            const next = [...current, ...unseen.filter((notification) => !existingIds.has(notification.id))]
              .slice(-20);
            persistPendingNotifications(next);
            return next;
          });

          for (const notification of unseen) {
            try {
              await showFeedbackNotification(
                translations.notificationTitle,
                notification.body,
                notification.id
              );
            } catch (notificationError) {
              if (active) {
                setError(
                  notificationError instanceof Error
                    ? notificationError.message
                    : 'Unable to display a browser notification.'
                );
              }
            }
          }
        }

        previousMessageIds = new Set(messages.map((message: FeedbackMessage) => message.id));
        previousStatuses = new Map(reports.map((report) => [report.id, report.status]));
        hasInitialSnapshot = true;
        setError(null);
      } catch (refreshError) {
        if (active) {
          setError(
            refreshError instanceof Error
              ? refreshError.message
              : 'Unable to refresh feedback notifications.'
          );
        }
      } finally {
        isRefreshing = false;
      }
    };

    void refresh();
    const intervalId = window.setInterval(() => void refresh(), 20_000);
    const channel = supabase
      ?.channel('nuhood-feedback-notifications')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'feedback_messages' },
        () => void refresh()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'feedback' },
        () => void refresh()
      )
      .subscribe();
    return () => {
      active = false;
      window.clearInterval(intervalId);
      if (channel) void supabase?.removeChannel(channel);
    };
  }, [translations]);

  const dismissNotification = (id: string) => {
    setNotifications((current) => {
      const next = current.filter((notification) => notification.id !== id);
      persistPendingNotifications(next);
      return next;
    });
  };

  const dismissAll = () => {
    setNotifications([]);
    persistPendingNotifications([]);
  };

  return { notifications, error, dismissNotification, dismissAll };
}
