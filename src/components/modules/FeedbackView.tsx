import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, Hammer, Rocket, Trash2 } from 'lucide-react';
import type { FeedbackCategory, FeedbackItem, FeedbackStatus } from '../../types/nuhood';
import type { TranslationBundle } from '../../i18n/translations';
import { feedbackService, getNextFeedbackStatus } from '../../services/feedbackService';
import { soundEngine } from '../../utils/soundEngine';

interface FeedbackViewProps {
  t: TranslationBundle;
}

const TIMELINE_STAGES: FeedbackStatus[] = ['Pending', 'AI Building', 'Testing', 'Deployed'];

export const FeedbackView: React.FC<FeedbackViewProps> = ({ t }) => {
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [category, setCategory] = useState<FeedbackCategory>('feature');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void feedbackService
      .list()
      .then((loadedItems) => {
        if (active) setItems(loadedItems);
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(error instanceof Error ? error.message : 'Failed to load reports.');
        }
      });
    return () => {
      active = false;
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
            className="w-full h-10 rounded-xl bg-[#181512] text-[#F6F3EE] hover:bg-[#2A2520] dark:bg-[#F3EFEA] dark:text-[#120F0C] text-xs font-semibold cursor-pointer dark:hover:bg-[#E5DFD7] transition-colors disabled:opacity-45"
          >
            {t.feedback.submit}
          </button>
        </form>

        <div className="lg:col-span-7 luxury-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
              {t.feedback.timelineTitle}
            </h2>
            <span className="text-xs tabular-nums text-[var(--text-secondary)]">
              {items.length}
            </span>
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
                          {new Date(item.createdAt).toLocaleDateString()}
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
