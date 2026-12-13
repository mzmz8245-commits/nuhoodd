import React, { useState } from 'react';
import { Droplets, Minus, Moon, Plus, Trash2 } from 'lucide-react';
import type { DailyWellnessLog, HabitItem } from '../../types/nuhood';
import type { TranslationBundle } from '../../i18n/translations';
import { getTodayIsoDate } from '../../utils/metrics';
import { soundEngine } from '../../utils/soundEngine';

interface HabitsViewProps {
  habits: HabitItem[];
  wellnessLogs: Record<string, DailyWellnessLog>;
  t: TranslationBundle;
  onAddHabit: (title: string, targetPerDay: number, unit: string) => void;
  onStepHabit: (id: string, date: string, delta: number) => void;
  onDeleteHabit: (id: string) => void;
  onUpdateWellness: (date: string, patch: Partial<DailyWellnessLog>) => void;
}

export const HabitsView: React.FC<HabitsViewProps> = ({
  habits,
  wellnessLogs,
  t,
  onAddHabit,
  onStepHabit,
  onDeleteHabit,
  onUpdateWellness,
}) => {
  const today = getTodayIsoDate();
  const wellness = wellnessLogs[today] ?? {
    date: today,
    waterCups: 0,
    waterGoalCups: 8,
    sleepHours: 0,
  };

  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('1');
  const [unit, setUnit] = useState('');
  const [sleepInput, setSleepInput] = useState(
    wellness.sleepHours > 0 ? String(wellness.sleepHours) : ''
  );

  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    soundEngine.playClick();
    onAddHabit(trimmed, Math.max(1, Number(target) || 1), unit.trim() || t.common.completed);
    setTitle('');
    setTarget('1');
    setUnit('');
  };

  const handleSaveSleep = (e: React.FormEvent) => {
    e.preventDefault();
    const hrs = Number(sleepInput);
    if (!Number.isFinite(hrs) || hrs < 0 || hrs > 24) return;
    soundEngine.playComplete();
    onUpdateWellness(today, { sleepHours: hrs });
  };

  const waterPct = Math.min(100, Math.round((wellness.waterCups / wellness.waterGoalCups) * 100));

  return (
    <section aria-labelledby="habits-heading" className="space-y-6">
      <header>
        <h1
          id="habits-heading"
          className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--text-primary)]"
        >
          {t.habits.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.habits.subtitle}</p>
      </header>

      {/* Water & Sleep Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="luxury-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Droplets className="w-4 h-4 text-[var(--accent-champagne)]" />
              <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                {t.habits.waterTitle}
              </h2>
            </div>
            <span className="text-sm font-semibold tabular-nums text-[var(--accent-champagne)]">
              {wellness.waterCups} / {wellness.waterGoalCups} {t.common.cups}
            </span>
          </div>

          <div className="h-2.5 w-full rounded-full bg-[#EAE4DA] dark:bg-[#100D0B] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--accent-champagne)] transition-all duration-300"
              style={{ width: `${waterPct}%` }}
            />
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onUpdateWellness(today, { waterCups: Math.max(0, wellness.waterCups - 1) });
              }}
              aria-label="-1"
              className="h-10 w-10 inline-flex items-center justify-center rounded-xl bg-[#F6F3EE] dark:bg-[#100D0B] border border-[#181512]/12 dark:border-[#F3EFEA]/10 text-[var(--text-primary)] cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playComplete();
                onUpdateWellness(today, { waterCups: wellness.waterCups + 1 });
              }}
              className="flex-1 h-10 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#181512] text-[#F6F3EE] hover:bg-[#2A2520] dark:bg-[#F3EFEA] dark:text-[#120F0C] text-xs font-semibold cursor-pointer dark:hover:bg-[#E5DFD7] transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>+1 {t.common.cups}</span>
            </button>
          </div>
        </div>

        <div className="luxury-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Moon className="w-4 h-4 text-[var(--accent-champagne)]" />
              <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                {t.habits.sleepTitle}
              </h2>
            </div>
            <span className="text-sm font-semibold tabular-nums text-[var(--accent-champagne)]">
              {wellness.sleepHours} {t.common.hours}
            </span>
          </div>

          <form onSubmit={handleSaveSleep} className="flex gap-2.5">
            <input
              type="number"
              step="0.5"
              min="0"
              max="24"
              value={sleepInput}
              onChange={(e) => setSleepInput(e.target.value)}
              placeholder={t.habits.sleepHoursLabel}
              aria-label={t.habits.sleepHoursLabel}
              className="flex-1 h-10 px-3.5 rounded-xl bg-[#F6F3EE] dark:bg-[#100D0B] border border-[#181512]/12 dark:border-[#F3EFEA]/10 text-sm tabular-nums text-[#181512] dark:text-[#F3EFEA] placeholder-[#6E675F] dark:placeholder-[#6E665F] focus:outline-none focus:border-[#B38F5B]/60 dark:focus:border-[#D8C3A5]/50"
            />
            <button
              type="submit"
              className="h-10 px-4 rounded-xl bg-[#181512] text-[#F6F3EE] hover:bg-[#2A2520] dark:bg-[#F3EFEA] dark:text-[#120F0C] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer dark:hover:bg-[#E5DFD7] transition-colors"
            >
              {t.habits.logSleep}
            </button>
          </form>
        </div>
      </div>

      {/* Add Habit + Circular Progress Rings */}
      <div className="luxury-card rounded-2xl p-6 space-y-5">
        <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
          {t.habits.addHabit}
        </h2>

        <form onSubmit={handleAddHabit} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.habits.habitPlaceholder}
            aria-label={t.habits.habitPlaceholder}
            className="sm:col-span-6 h-10 px-3.5 rounded-xl bg-[#F6F3EE] dark:bg-[#100D0B] border border-[#181512]/12 dark:border-[#F3EFEA]/10 text-sm text-[#181512] dark:text-[#F3EFEA] placeholder-[#6E675F] dark:placeholder-[#6E665F] focus:outline-none focus:border-[#B38F5B]/60 dark:focus:border-[#D8C3A5]/50"
          />
          <input
            type="number"
            min="1"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder={t.habits.targetPlaceholder}
            aria-label={t.habits.targetPlaceholder}
            className="sm:col-span-2 h-10 px-3 rounded-xl bg-[#F6F3EE] dark:bg-[#100D0B] border border-[#181512]/12 dark:border-[#F3EFEA]/10 text-sm tabular-nums text-[#181512] dark:text-[#F3EFEA] placeholder-[#6E675F] dark:placeholder-[#6E665F] focus:outline-none focus:border-[#B38F5B]/60 dark:focus:border-[#D8C3A5]/50"
          />
          <input
            type="text"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder={t.habits.unitPlaceholder}
            aria-label={t.habits.unitPlaceholder}
            className="sm:col-span-2 h-10 px-3 rounded-xl bg-[#F6F3EE] dark:bg-[#100D0B] border border-[#181512]/12 dark:border-[#F3EFEA]/10 text-sm text-[#181512] dark:text-[#F3EFEA] placeholder-[#6E675F] dark:placeholder-[#6E665F] focus:outline-none focus:border-[#B38F5B]/60 dark:focus:border-[#D8C3A5]/50"
          />
          <button
            type="submit"
            className="sm:col-span-2 h-10 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#181512] text-[#F6F3EE] hover:bg-[#2A2520] dark:bg-[#F3EFEA] dark:text-[#120F0C] text-xs font-semibold cursor-pointer dark:hover:bg-[#E5DFD7] transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{t.common.add}</span>
          </button>
        </form>

        {habits.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-[var(--border-hairline)] rounded-xl">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              {t.habits.emptyHabits}
            </p>
            <p className="text-xs text-[var(--text-secondary)] mt-1">{t.habits.emptyHabitsHint}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {habits.map((habit) => {
              const current = habit.logsByDate[today] ?? 0;
              const ratio = Math.min(1, current / Math.max(1, habit.targetPerDay));
              const isDone = current >= habit.targetPerDay;
              const r = 26;
              const circ = 2 * Math.PI * r;
              const offset = circ * (1 - ratio);

              return (
                <div
                  key={habit.id}
                  className="luxury-inner rounded-xl p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 64 64">
                        <circle
                          cx="32"
                          cy="32"
                          r={r}
                          fill="none"
                          stroke="var(--border-hairline)"
                          strokeWidth="4.5"
                        />
                        <circle
                          cx="32"
                          cy="32"
                          r={r}
                          fill="none"
                          stroke={isDone ? '#10B981' : 'var(--accent-champagne)'}
                          strokeWidth="4.5"
                          strokeLinecap="round"
                          strokeDasharray={circ}
                          strokeDashoffset={offset}
                          className="transition-[stroke-dashoffset] duration-300"
                        />
                      </svg>
                      <span className="absolute text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                        {Math.round(ratio * 100)}%
                      </span>
                    </div>

                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {habit.title}
                      </div>
                      <div className="text-xs text-[var(--text-secondary)] tabular-nums mt-0.5">
                        {current} / {habit.targetPerDay} {habit.unit}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onStepHabit(habit.id, today, -1);
                      }}
                      aria-label={`Decrease ${habit.title}`}
                      className="w-8 h-8 inline-flex items-center justify-center rounded-lg bg-[#FFFFFF] dark:bg-[#161310] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (current + 1 >= habit.targetPerDay) soundEngine.playComplete();
                        else soundEngine.playClick();
                        onStepHabit(habit.id, today, 1);
                      }}
                      aria-label={`Increment ${habit.title}`}
                      className="w-8 h-8 inline-flex items-center justify-center rounded-lg bg-[#181512] text-[#F6F3EE] dark:bg-[#F3EFEA] dark:text-[#120F0C] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onDeleteHabit(habit.id);
                      }}
                      aria-label={`${t.common.delete} ${habit.title}`}
                      className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
