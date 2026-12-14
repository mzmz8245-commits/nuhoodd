import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  Hammer,
  MessageCircle,
  Rocket,
  Send,
  Trash2,
} from 'lucide-react';
import type {
  FeedbackCategory,
  FeedbackItem,
  FeedbackMessage,
  FeedbackStatus,
  Language,
} from '../../types/nuhood';
import type { TranslationBundle } from '../../i18n/translations';
import { feedbackService, getNextFeedbackStatus } from '../../services/feedbackService';
import { feedbackMessageService } from '../../services/feedbackMessageService';
import { enablePushNotifications } from '../../services/pushNotificationService';
import { supabase } from '../../services/supabaseClient';
import { soundEngine } from '../../utils/soundEngine';

interface FeedbackViewProps {
  t: TranslationBundle;
  language: Language;
}

const TIMELINE_STAGES: FeedbackStatus[] = ['Pending', 'AI Building', 'Testing', 'Deployed'];

function groupMessages(messages: FeedbackMessage[]): Record<string, FeedbackMessage[]> {
  return messages.reduce<Record<string, FeedbackMessage[]>>((grouped, message) => {
    grouped[message.feedback_id] = [...(grouped[message.feedback_id] ?? []), message];
    return grouped;
  }, {});
}

function mergeMessages(
  current: Record<string, FeedbackMessage[]>,
  feedbackId: string,
  messages: FeedbackMessage[]
): Record<string, FeedbackMessage[]> {
  const existing = current[feedbackId] ?? [];
  const byId = new Map(existing.map((message) => [message.id, message]));
  messages.forEach((message) => byId.set(message.id, message));
  return {
    ...current,
    [feedbackId]: [...byId.values()].sort((a, b) =>
      a.created_at.localeCompare(b.created_at)
    ),
  };
}

export const FeedbackView: React.FC<FeedbackViewProps> = ({ t, language }) => {
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [messagesByFeedback, setMessagesByFeedback] = useState<
    Record<string, FeedbackMessage[]>
  >({});
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [category, setCategory] = useState<FeedbackCategory>('feature');
  const [submitting, setSubmitting] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [sendingMessageId, setSendingMessageId] = useState<string | null>(null);
  const [enablingNotifications, setEnablingNotifications] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let isRefreshing = false;
    const refresh = async () => {
      if (isRefreshing) return;
      isRefreshing = true;
      try {
        const loadedItems = await feedbackService.list();
        const loadedMessages = await feedbackMessageService.listForFeedbacks(
          loadedItems.map((item) => item.id)
        );
        if (active) {
          setItems(loadedItems);
          setMessagesByFeedback(groupMessages(loadedMessages));
          setErrorMessage(null);
        }
      } catch (error) {
        if (active) {
          setErrorMessage(error instanceof Error ? error.message : 'Failed to load reports.');
        }
      } finally {
        isRefreshing = false;
      }
    };

    void refresh();
    const intervalId = window.setInterval(() => void refresh(), 20_000);
    const channel = supabase
      ?.channel('nuhood-feedback-chat')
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
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || submitting) return;
    setSubmitting(true);
    setErrorMessage(null);
    soundEngine.playComplete();
    try {
      const created = await feedbackService.submit({ title, details, category });
      setItems((prev) => [created, ...prev]);
      setTitle('');
      setDetails('');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdvance = async (item: FeedbackItem) => {
    const next = getNextFeedbackStatus(item.status);
    if (next === item.status) return;
    soundEngine.playClick();
    setErrorMessage(null);
    try {
      const updated = await feedbackService.advanceStatus(item.id, next);
      if (updated) {
        setItems((prev) => prev.map((entry) => (entry.id === item.id ? updated : entry)));
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to update report.');
    }
  };

  const handleRemove = async (id: string) => {
    soundEngine.playClick();
    setErrorMessage(null);
    try {
      await feedbackService.remove(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to delete report.');
    }
  };

  const handleSendMessage = async (event: React.FormEvent, item: FeedbackItem) => {
    event.preventDefault();
    const content = (replyDrafts[item.id] ?? '').trim();
    if (!content || sendingMessageId) return;

    setSendingMessageId(item.id);
    setErrorMessage(null);
    soundEngine.playClick();
    try {
      const savedMessage = await feedbackMessageService.send(item.id, 'user', content);
      setMessagesByFeedback((current) =>
        mergeMessages(current, item.id, [savedMessage])
      );
      setReplyDrafts((current) => ({ ...current, [item.id]: '' }));
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to send message.');
      setSendingMessageId(null);
      return;
    }

    try {
      const acknowledgement = await feedbackMessageService.send(
        item.id,
        'system',
        t.feedback.autoReply
      );
      setMessagesByFeedback((current) =>
        mergeMessages(current, item.id, [acknowledgement])
      );
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to save the reply.');
    } finally {
      setSendingMessageId(null);
    }
  };

  const handleEnableNotifications = async () => {
    setEnablingNotifications(true);
    setErrorMessage(null);
    try {
      await enablePushNotifications();
      setPushEnabled(true);
    } catch (error) {
      const code = error instanceof Error ? error.message : '';
      const translatedError =
        code === 'PUSH_UNSUPPORTED' || code === 'NOTIFICATION_UNSUPPORTED'
          ? t.feedback.pushUnsupported
          : code === 'NOTIFICATION_PERMISSION_DENIED'
            ? t.feedback.pushPermissionDenied
            : code === 'VAPID_PUBLIC_KEY_MISSING'
              ? t.feedback.pushConfigMissing
              : code === 'SUPABASE_UNCONFIGURED'
                ? t.feedback.pushSupabaseMissing
                : t.feedback.pushError;
      setErrorMessage(translatedError);
    } finally {
      setEnablingNotifications(false);
    }
  };

  const stageIcon = (stage: FeedbackStatus) => {
    if (stage === 'Pending') return Clock;
    if (stage === 'AI Building') return Hammer;
    if (stage === 'Testing') return CheckCircle2;
    return Rocket;
  };

  return (
    <section
      aria-labelledby="feedback-heading"
      className="feedback-status-layout space-y-6"
    >
      <header>
        <h1
          id="feedback-heading"
          className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--text-primary)]"
        >
          {t.feedback.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.feedback.subtitle}</p>
      </header>

      {errorMessage && (
        <div
          role="alert"
          aria-live="assertive"
          className="rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 luxury-card rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
            {t.feedback.formTitle}
          </h2>

          <div className="space-y-1.5">
            <label
              htmlFor="fb-title"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              {t.feedback.titleLabel}
            </label>
            <input
              id="fb-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.feedback.titlePlaceholder}
              required
              className="w-full h-10 px-3.5 rounded-xl bg-[#F6F3EE] dark:bg-[#100D0B] border border-[#181512]/12 dark:border-[#F3EFEA]/10 text-sm text-[#181512] dark:text-[#F3EFEA] placeholder-[#6E675F] dark:placeholder-[#6E665F] focus:outline-none focus:border-[#5df0a8]/60 dark:focus:border-[#9ef8cb]/50"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="fb-category"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              {t.feedback.categoryLabel}
            </label>
            <select
              id="fb-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as FeedbackCategory)}
              className="w-full h-10 px-3.5 rounded-xl bg-[#F6F3EE] dark:bg-[#100D0B] border border-[#181512]/12 dark:border-[#F3EFEA]/10 text-sm text-[#181512] dark:text-[#F3EFEA] focus:outline-none focus:border-[#5df0a8]/60 dark:focus:border-[#9ef8cb]/50"
            >
              <option value="feature">{t.feedback.categories.feature}</option>
              <option value="bug">{t.feedback.categories.bug}</option>
              <option value="ui">{t.feedback.categories.ui}</option>
              <option value="performance">{t.feedback.categories.performance}</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="fb-details"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              {t.feedback.detailsLabel}
            </label>
            <textarea
              id="fb-details"
              rows={4}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={t.feedback.detailsPlaceholder}
              className="w-full p-3.5 rounded-xl bg-[#F6F3EE] dark:bg-[#100D0B] border border-[#181512]/12 dark:border-[#F3EFEA]/10 text-sm text-[#181512] dark:text-[#F3EFEA] placeholder-[#6E675F] dark:placeholder-[#6E665F] focus:outline-none focus:border-[#5df0a8]/60 dark:focus:border-[#9ef8cb]/50 resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !title.trim()}
            className="primary-action w-full h-10 rounded-xl text-xs font-semibold cursor-pointer transition-colors disabled:opacity-45"
          >
            {t.feedback.submit}
          </button>
        </form>

        <div className="lg:col-span-7 luxury-card rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
              {t.feedback.timelineTitle}
            </h2>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => void handleEnableNotifications()}
                disabled={enablingNotifications || pushEnabled}
                className="secondary-action inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium disabled:opacity-70"
              >
                <Bell className="h-3.5 w-3.5" />
                {pushEnabled
                  ? t.feedback.notificationsEnabled
                  : enablingNotifications
                    ? t.feedback.enablingNotifications
                    : t.feedback.enableNotifications}
              </button>
              <span className="text-xs tabular-nums text-[var(--text-secondary)]">
                {items.length}
              </span>
            </div>
          </div>

          {items.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-[var(--border-hairline)] rounded-xl">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                {t.feedback.emptyTimeline}
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                {t.feedback.emptyTimelineHint}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => {
                const currentIdx = TIMELINE_STAGES.indexOf(item.status);
                return (
                  <article key={item.id} className="luxury-inner rounded-xl p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs text-[var(--text-secondary)]">
                          {t.feedback.categories[item.category]} ·{' '}
                          {new Date(item.createdAt).toLocaleDateString(
                            language === 'ar' ? 'ar' : 'en'
                          )}
                        </div>
                        <h3 className="text-sm font-semibold text-[var(--text-primary)] mt-0.5">
                          {item.title}
                        </h3>
                        {item.details && (
                          <p className="text-xs text-[var(--text-secondary)] mt-1">
                            {item.details}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleRemove(item.id)}
                        aria-label={`${t.common.delete} ${item.title}`}
                        className="p-1.5 text-[var(--text-secondary)] hover:text-red-400 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* 4-Step Delivery Timeline */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[var(--border-hairline)]">
                      {TIMELINE_STAGES.map((stage, idx) => {
                        const Icon = stageIcon(stage);
                        const reached = idx <= currentIdx;
                        const active = idx === currentIdx;
                        return (
                          <div
                            key={stage}
                            className={`flex items-center gap-1.5 text-[11px] ${
                              active
                                ? 'text-[var(--accent-mint)] font-semibold'
                                : reached
                                  ? 'text-[#5df0a8]'
                                  : 'text-[var(--text-secondary)] opacity-60'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{t.feedback.statuses[stage]}</span>
                          </div>
                        );
                      })}
                    </div>

                    {item.status !== 'Deployed' && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => void handleAdvance(item)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-mint)] hover:underline cursor-pointer"
                        >
                          <span>{t.feedback.advanceStage}</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    <div className="border-t border-[var(--border-hairline)] pt-3">
                      <h4 className="mb-2 flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                        <MessageCircle className="h-3.5 w-3.5 text-[var(--accent-mint)]" />
                        {t.feedback.chatTitle}
                      </h4>
                      <div
                        aria-live="polite"
                        className="mb-3 max-h-48 space-y-2 overflow-y-auto"
                      >
                        {(messagesByFeedback[item.id] ?? []).map((message) => (
                          <div
                            key={message.id}
                            className={`rounded-lg px-3 py-2 text-xs ${
                              message.sender === 'user'
                                ? 'ms-4 bg-[rgba(93,240,168,0.12)] text-[var(--text-primary)]'
                                : 'me-4 bg-[rgba(15,23,42,0.55)] text-[var(--text-secondary)]'
                            }`}
                          >
                            <div className="mb-1 font-semibold">
                              {message.sender === 'user'
                                ? t.feedback.userLabel
                                : message.sender === 'ai'
                                  ? t.feedback.aiLabel
                                  : t.feedback.systemLabel}
                            </div>
                            <p className="whitespace-pre-wrap break-words">{message.content}</p>
                          </div>
                        ))}
                        {(messagesByFeedback[item.id] ?? []).length === 0 && (
                          <p className="text-xs text-[var(--text-secondary)]">
                            {t.feedback.chatPlaceholder}
                          </p>
                        )}
                      </div>
                      <form
                        onSubmit={(event) => void handleSendMessage(event, item)}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="text"
                          value={replyDrafts[item.id] ?? ''}
                          onChange={(event) =>
                            setReplyDrafts((current) => ({
                              ...current,
                              [item.id]: event.target.value,
                            }))
                          }
                          aria-label={`${t.feedback.chatTitle}: ${item.title}`}
                          placeholder={t.feedback.chatPlaceholder}
                          className="min-w-0 flex-1 rounded-xl border border-[var(--border-hairline)] bg-[rgba(8,12,26,0.55)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[#5df0a8]/60"
                        />
                        <button
                          type="submit"
                          disabled={
                            sendingMessageId !== null || !(replyDrafts[item.id] ?? '').trim()
                          }
                          aria-label={t.feedback.sendMessage}
                          className="primary-action inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl disabled:opacity-45"
                        >
                          <Send className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
