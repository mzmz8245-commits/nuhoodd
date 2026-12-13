import React, { useState } from 'react';
import { Check, Flame, Plus, Sun, Sunset, Trash2 } from 'lucide-react';
import type { AthkarCustomItem, DailyWorshipLog, PrayerName } from '../../types/nuhood';
import type { TranslationBundle } from '../../i18n/translations';
import {
  PRAYER_ORDER,
  calculateWorshipStreak,
  countPrayersCompleted,
  createEmptyWorshipLog,
  getTodayIsoDate,
} from '../../utils/metrics';
import { soundEngine } from '../../utils/soundEngine';

interface WorshipViewProps {
  worshipLogs: Record<string, DailyWorshipLog>;
  customAthkar: AthkarCustomItem[];
  t: TranslationBundle;
  onTogglePrayer: (date: string, prayer: PrayerName) => void;
  onToggleAthkarPeriod: (date: string, period: 'morningAthkar' | 'eveningAthkar') => void;
  onAddCustomAthkar: (text: string, period: 'morning' | 'evening') => void;
  onToggleCustomAthkar: (id: string, date: string) => void;
  onDeleteCustomAthkar: (id: string) => void;
}

export const WorshipView: React.FC<WorshipViewProps> = ({
  worshipLogs,
  customAthkar,
  t,
  onTogglePrayer,
  onToggleAthkarPeriod,
  onAddCustomAthkar,
  onToggleCustomAthkar,
  onDeleteCustomAthkar,
}) => {
  const today = getTodayIsoDate();
  const todayLog = worshipLogs[today] ?? createEmptyWorshipLog(today);
  const completedCount = countPrayersCompleted(todayLog);
  const streak = calculateWorshipStreak(worshipLogs, today);

  const [dhikrText, setDhikrText] = useState('');
  const [dhikrPeriod, setDhikrPeriod] = useState<'morning' | 'evening'>('morning');

  const handleSubmitDhikr = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = dhikrText.trim();
    if (!trimmed) return;
    soundEngine.playClick();
    onAddCustomAthkar(trimmed, dhikrPeriod);
    setDhikrText('');
  };

  return (
    <section aria-labelledby="worship-heading" className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1
            id="worship-heading"
            className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--text-primary)]"
          >
            {t.worship.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.worship.subtitle}</p>
        </div>

        <div className="luxury-card rounded-xl px-4 py-2.5 flex items-center gap-3 self-start sm:self-auto">
          <Flame className="w-4 h-4 text-[var(--accent-champagne)]" />
          <div className="text-xs text-[var(--text-secondary)]">{t.worship.streak}</div>
          <div className="text-lg font-semibold tabular-nums text-[var(--text-primary)]">
            {streak} {t.common.days}
          </div>
        </div>
      </header>

      {/* 5 Daily Prayers */}
      <div className="luxury-card rounded-2xl p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
            {t.worship.prayersTitle}
          </h2>
          <span className="text-sm font-medium tabular-nums text-[var(--accent-champagne)]">
            {completedCount} / 5
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {PRAYER_ORDER.map((prayer) => {
            const checked = todayLog.prayers[prayer];
            return (
              <button
                key={prayer}
                type="button"
                aria-pressed={checked}
                onClick={() => {
                  if (!checked) soundEngine.playComplete();
                  else soundEngine.playClick();
                  onTogglePrayer(today, prayer);
                }}
                className={`rounded-xl p-4 border text-start transition-all cursor-pointer flex flex-col justify-between min-h-[104px] ${
                  checked
                    ? 'bg-[#10B981]/12 border-[#10B981]/45 text-[var(--text-primary)]'
                    : 'bg-[var(--bg-surface-inner)] border-[var(--border-hairline)] hover:border-[var(--accent-champagne)]/50 text-[var(--text-primary)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{t.worship.prayers[prayer]}</span>
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center border ${
                      checked
                        ? 'bg-[#10B981] border-[#10B981] text-white'
                        : 'border-[var(--border-hairline)] text-transparent'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </span>
                </div>
                <span className="text-xs text-[var(--text-secondary)] mt-4">
                  {checked ? t.common.completed : t.common.today}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Morning & Evening Athkar + Custom Wird */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 luxury-card rounded-2xl p-6 space-y-4">
          <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
            {t.worship.athkarTitle}
          </h2>

          <div className="space-y-3">
            {[
              {
                key: 'morningAthkar' as const,
                label: t.worship.morningAthkar,
                icon: Sun,
                checked: todayLog.morningAthkar,
              },
              {
                key: 'eveningAthkar' as const,
                label: t.worship.eveningAthkar,
                icon: Sunset,
                checked: todayLog.eveningAthkar,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={item.checked}
                  onClick={() => {
                    if (!item.checked) soundEngine.playComplete();
                    else soundEngine.playClick();
                    onToggleAthkarPeriod(today, item.key);
                  }}
                  className={`w-full rounded-xl p-4 border flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    item.checked
                      ? 'bg-[#10B981]/12 border-[#10B981]/45'
                      : 'bg-[var(--bg-surface-inner)] border-[var(--border-hairline)] hover:border-[var(--accent-champagne)]/50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4 text-[var(--accent-champagne)]" />
                    <span className="text-sm font-medium text-[var(--text-primary)]">
                      {item.label}
                    </span>
                  </div>
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center border ${
                      item.checked
                        ? 'bg-[#10B981] border-[#10B981] text-white'
                        : 'border-[var(--border-hairline)] text-transparent'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 luxury-card rounded-2xl p-6 space-y-4">
          <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
            {t.worship.addDhikr}
          </h2>

          <form onSubmit={handleSubmitDhikr} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={dhikrText}
              onChange={(e) => setDhikrText(e.target.value)}
              placeholder={t.worship.dhikrPlaceholder}
              aria-label={t.worship.dhikrPlaceholder}
              className="flex-1 h-10 px-3.5 rounded-xl bg-[#F6F3EE] dark:bg-[#100D0B] border border-[#181512]/12 dark:border-[#F3EFEA]/10 text-sm text-[#181512] dark:text-[#F3EFEA] placeholder-[#6E675F] dark:placeholder-[#6E665F] focus:outline-none focus:border-[#B38F5B]/60 dark:focus:border-[#D8C3A5]/50"
            />
            <select
              value={dhikrPeriod}
              onChange={(e) => setDhikrPeriod(e.target.value as 'morning' | 'evening')}
              aria-label={t.worship.athkarTitle}
              className="h-10 px-3 rounded-xl bg-[#F6F3EE] dark:bg-[#100D0B] border border-[#181512]/12 dark:border-[#F3EFEA]/10 text-sm text-[#181512] dark:text-[#F3EFEA] focus:outline-none focus:border-[#B38F5B]/60 dark:focus:border-[#D8C3A5]/50"
            >
              <option value="morning">{t.worship.periodMorning}</option>
              <option value="evening">{t.worship.periodEvening}</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-[#181512] text-[#F6F3EE] hover:bg-[#2A2520] dark:bg-[#F3EFEA] dark:text-[#120F0C] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer dark:hover:bg-[#E5DFD7] transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{t.common.add}</span>
            </button>
          </form>

          {customAthkar.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--text-secondary)] border border-dashed border-[var(--border-hairline)] rounded-xl">
              {t.worship.emptyCustomAthkar}
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]">
              {customAthkar.map((item) => {
                const doneToday = item.completedDates.includes(today);
                return (
                  <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        if (!doneToday) soundEngine.playComplete();
                        else soundEngine.playClick();
                        onToggleCustomAthkar(item.id, today);
                      }}
                      className="flex items-center gap-3 text-start flex-1 min-w-0 cursor-pointer"
                    >
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 ${
                          doneToday
                            ? 'bg-[#10B981] border-[#10B981] text-white'
                            : 'border-[var(--border-hairline)]'
                        }`}
                      >
                        {doneToday && <Check className="w-3 h-3" />}
                      </span>
                      <div className="min-w-0">
                        <div
                          className={`text-sm truncate ${
                            doneToday
                              ? 'line-through text-[var(--text-secondary)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {item.text}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)]">
                          {item.period === 'morning'
                            ? t.worship.periodMorning
                            : t.worship.periodEvening}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onDeleteCustomAthkar(item.id);
                      }}
                      aria-label={`${t.common.delete} ${item.text}`}
                      className="p-2 text-[var(--text-secondary)] hover:text-red-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
