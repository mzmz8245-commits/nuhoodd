import { useEffect, useState } from 'react';
import type {
  FeedbackItem,
  FeedbackMessage,
  FeedbackNotification,
  NotificationPreferences,
} from '../types/nuhood';
import type { TranslationBundle } from '../i18n/translations';
import { feedbackMessageService } from '../services/feedbackMessageService';
import { feedbackService } from '../services/feedbackService';
import { supabase } from '../services/supabaseClient';

const SEEN_KEYS_STORAGE = 'nuhood_feedback_seen_notifications_v1';
const RECENT_WINDOW_MS = 24 * 60 * 60 * 1000;

function readSeenKeys(): Set<string> {
  try {
    const stored = localStorage.getItem(SEEN_KEYS_STORAGE);
    const values: unknown = stored ? JSON.parse(stored) : [];
    return new Set(Array.isArray(values) ? values.filter((value) => typeof value === 'string') : []);
  } catch {
    return new Set();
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
    category: 'feedback',
    title: report.title,
    body:
      kind === 'ai'
        ? translations.notificationAiReply
        : translations.notificationCompleted,
    createdAt: timestamp,
  };
}

export function useFeedbackNotifications(
  translations: TranslationBundle['feedback'],
  preferences: NotificationPreferences,
  onNotification: (notification: FeedbackNotification) => void
) {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!preferences.enabled || !preferences.categories.feedback) return;

    let active = true;
    let hasInitialSnapshot = false;
    let isRefreshing = false;
    let previousMessageIds = new Set<string>();
    let previousStatuses = new Map<string, FeedbackItem['status']>();
    const seenKeys = readSeenKeys();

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

        for (const notification of candidates) {
          if (seenKeys.has(notification.id)) continue;
          seenKeys.add(notification.id);
          onNotification(notification);
        }
        try {
          localStorage.setItem(SEEN_KEYS_STORAGE, JSON.stringify([...seenKeys].slice(-1000)));
        } catch {
          // In-session de-duplication still applies through seenKeys.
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
  }, [onNotification, preferences.categories.feedback, preferences.enabled, translations]);

  return error;
}
