import React, { useState } from 'react';
import { Dumbbell, Plus, RotateCcw, Scale, Trash2 } from 'lucide-react';
import type { BodyWeightEntry, WorkoutSetEntry } from '../../types/nuhood';
import type { TranslationBundle } from '../../i18n/translations';
import { getFitnessSplitDay, getTodayIsoDate, type SplitPhase } from '../../utils/metrics';
import { soundEngine } from '../../utils/soundEngine';

interface FitnessViewProps {
  cycleStartDate: string;
  workouts: WorkoutSetEntry[];
  bodyWeights: BodyWeightEntry[];
  t: TranslationBundle;
  onResetCycleStart: (date: string) => void;
  onAddWorkout: (entry: Omit<WorkoutSetEntry, 'id' | 'date'>) => void;
  onDeleteWorkout: (id: string) => void;
  onAddBodyWeight: (weightKg: number) => void;
}

export const FitnessView: React.FC<FitnessViewProps> = ({
  cycleStartDate,
  workouts,
  bodyWeights,
  t,
  onResetCycleStart,
  onAddWorkout,
  onDeleteWorkout,
  onAddBodyWeight,
}) => {
  const today = getTodayIsoDate();
  const split = getFitnessSplitDay(cycleStartDate, today);

  const [exercise, setExercise] = useState('');
  const [sets, setSets] = useState('3');
  const [reps, setReps] = useState('10');
  const [weightKg, setWeightKg] = useState('40');
  const [bodyWeightInput, setBodyWeightInput] = useState('');

  const cyclePhases: SplitPhase[] = ['push', 'pull', 'legs', 'rest'];

  const handleLogWorkout = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = exercise.trim();
    if (!trimmed) return;
    soundEngine.playComplete();
    onAddWorkout({
      splitDay: split.phase,
      exercise: trimmed,
      sets: Math.max(1, Number(sets) || 1),
      reps: Math.max(1, Number(reps) || 1),
      weightKg: Math.max(0, Number(weightKg) || 0),
    });
    setExercise('');
  };

  const handleLogWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(bodyWeightInput);
    if (!Number.isFinite(val) || val <= 0) return;
    soundEngine.playComplete();
    onAddBodyWeight(val);
    setBodyWeightInput('');
  };

  // Body Weight SVG chart math
  const svgW = 460;
  const svgH = 170;
  const padX = 24;
  const padY = 20;
  const recentWeights = bodyWeights.slice(-10);
  const minW =
    recentWeights.length > 0 ? Math.min(...recentWeights.map((w) => w.weightKg)) - 1 : 60;
  const maxW =
    recentWeights.length > 0 ? Math.max(...recentWeights.map((w) => w.weightKg)) + 1 : 80;
  const spanW = Math.max(1, maxW - minW);

  const weightPoints = recentWeights.map((entry, idx) => {
    const x = padX + (idx / Math.max(1, recentWeights.length - 1)) * (svgW - padX * 2);
    const y = padY + (1 - (entry.weightKg - minW) / spanW) * (svgH - padY * 2);
    return { x, y, ...entry };
  });

  const weightLine = weightPoints
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
    .join(' ');

  return (
    <section aria-labelledby="fitness-heading" className="space-y-6">
      <header>
        <h1
          id="fitness-heading"
          className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--text-primary)]"
        >
          {t.fitness.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.fitness.subtitle}</p>
      </header>

      {/* 3-Days-On / 1-Day-Off Split Cycle */}
      <div className="luxury-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
              {t.fitness.splitTitle}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {t.fitness.splitCycle}:{' '}
              <span className="text-[var(--accent-champagne)] font-semibold">
                {t.fitness.phases[split.phase]}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onResetCycleStart(today);
            }}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[var(--bg-surface-inner)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] self-start sm:self-auto cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.fitness.resetCycleStart}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {cyclePhases.map((phase, idx) => {
            const isActive = split.dayIndex === idx;
            return (
              <div
                key={phase}
                className={`rounded-xl p-4 border ${
                  isActive
                    ? 'bg-[var(--accent-champagne-soft)] border-[var(--accent-champagne)]/60'
                    : 'bg-[var(--bg-surface-inner)] border-[var(--border-hairline)]'
                }`}
              >
                <div className="text-xs text-[var(--text-secondary)] tabular-nums">
                  {t.common.dayUnit} {idx + 1}
                </div>
                <div className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                  {t.fitness.phases[phase]}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Workout Log & Body Weight Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 luxury-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Dumbbell className="w-4 h-4 text-[var(--accent-champagne)]" />
            <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
              {t.fitness.logWorkout}
            </h2>
          </div>

          <form onSubmit={handleLogWorkout} className="grid grid-cols-2 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              value={exercise}
              onChange={(e) => setExercise(e.target.value)}
              placeholder={t.fitness.exercisePlaceholder}
              aria-label={t.fitness.exerciseLabel}
              className="col-span-2 sm:col-span-5 h-10 px-3 rounded-xl bg-[#F6F3EE] dark:bg-[#100D0B] border border-[#181512]/12 dark:border-[#F3EFEA]/10 text-sm text-[#181512] dark:text-[#F3EFEA] placeholder-[#6E675F] dark:placeholder-[#6E665F] focus:outline-none focus:border-[#B38F5B]/60 dark:focus:border-[#D8C3A5]/50"
            />
            <input
              type="number"
              min={1}
              value={sets}
              onChange={(e) => setSets(e.target.value)}
              aria-label={t.fitness.setsLabel}
              placeholder={t.fitness.setsLabel}
              className="sm:col-span-2 h-10 px-3 rounded-xl bg-[#F6F3EE] dark:bg-[#100D0B] border border-[#181512]/12 dark:border-[#F3EFEA]/10 text-sm tabular-nums text-[#181512] dark:text-[#F3EFEA] placeholder-[#6E675F] dark:placeholder-[#6E665F] focus:outline-none focus:border-[#B38F5B]/60 dark:focus:border-[#D8C3A5]/50"
            />
            <input
              type="number"
              min={1}
              value={reps}
              onChange={(e) => setReps(e.target.value)}
              aria-label={t.fitness.repsLabel}
              placeholder={t.fitness.repsLabel}
              className="sm:col-span-2 h-10 px-3 rounded-xl bg-[#F6F3EE] dark:bg-[#100D0B] border border-[#181512]/12 dark:border-[#F3EFEA]/10 text-sm tabular-nums text-[#181512] dark:text-[#F3EFEA] placeholder-[#6E675F] dark:placeholder-[#6E665F] focus:outline-none focus:border-[#B38F5B]/60 dark:focus:border-[#D8C3A5]/50"
            />
            <input
              type="number"
              min={0}
              step="0.5"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              aria-label={t.fitness.weightLabel}
              placeholder={t.fitness.weightLabel}
              className="sm:col-span-2 h-10 px-3 rounded-xl bg-[#F6F3EE] dark:bg-[#100D0B] border border-[#181512]/12 dark:border-[#F3EFEA]/10 text-sm tabular-nums text-[#181512] dark:text-[#F3EFEA] placeholder-[#6E675F] dark:placeholder-[#6E665F] focus:outline-none focus:border-[#B38F5B]/60 dark:focus:border-[#D8C3A5]/50"
            />
            <button
              type="submit"
              aria-label={t.fitness.logWorkout}
              className="col-span-2 sm:col-span-1 h-10 inline-flex items-center justify-center rounded-xl bg-[#181512] text-[#F6F3EE] hover:bg-[#2A2520] dark:bg-[#F3EFEA] dark:text-[#120F0C] font-semibold cursor-pointer dark:hover:bg-[#E5DFD7] transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>

          {workouts.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-[var(--border-hairline)] rounded-xl">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                {t.fitness.emptyWorkouts}
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                {t.fitness.emptyWorkoutsHint}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]">
              {workouts.map((w) => (
                <div key={w.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                      {w.exercise}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] tabular-nums">
                      {w.date} · {w.sets} × {w.reps} · {w.weightKg} {t.common.kg}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onDeleteWorkout(w.id);
                    }}
                    aria-label={`${t.common.delete} ${w.exercise}`}
                    className="p-2 text-[var(--text-secondary)] hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Body Weight Trend */}
        <div className="lg:col-span-5 luxury-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Scale className="w-4 h-4 text-[var(--accent-champagne)]" />
              <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                {t.fitness.bodyWeightTitle}
              </h2>
            </div>
            {recentWeights.length > 0 && (
              <span className="text-sm font-semibold tabular-nums text-[var(--accent-champagne)]">
                {recentWeights[recentWeights.length - 1].weightKg} {t.common.kg}
              </span>
            )}
          </div>

          <form onSubmit={handleLogWeight} className="flex gap-2.5">
            <input
              type="number"
              step="0.1"
              min="20"
              max="300"
              value={bodyWeightInput}
              onChange={(e) => setBodyWeightInput(e.target.value)}
              placeholder={t.fitness.weightInputPlaceholder}
              aria-label={t.fitness.weightInputPlaceholder}
              className="flex-1 h-10 px-3.5 rounded-xl bg-[#F6F3EE] dark:bg-[#100D0B] border border-[#181512]/12 dark:border-[#F3EFEA]/10 text-sm tabular-nums text-[#181512] dark:text-[#F3EFEA] placeholder-[#6E675F] dark:placeholder-[#6E665F] focus:outline-none focus:border-[#B38F5B]/60 dark:focus:border-[#D8C3A5]/50"
            />
            <button
              type="submit"
              className="h-10 px-4 rounded-xl bg-[#181512] text-[#F6F3EE] hover:bg-[#2A2520] dark:bg-[#F3EFEA] dark:text-[#120F0C] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer dark:hover:bg-[#E5DFD7] transition-colors"
            >
              {t.fitness.logWeight}
            </button>
          </form>

          {recentWeights.length < 2 ? (
            <div className="py-10 text-center border border-dashed border-[var(--border-hairline)] rounded-xl text-xs text-[var(--text-secondary)]">
              {t.fitness.emptyWeights}
            </div>
          ) : (
            <div className="w-full h-[175px]">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full h-full overflow-visible"
                role="img"
                aria-label={t.fitness.bodyWeightTitle}
              >
                <path
                  d={weightLine}
                  fill="none"
                  stroke="var(--accent-champagne)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {weightPoints.map((pt) => (
                  <g key={pt.id}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="4"
                      fill="var(--bg-surface)"
                      stroke="var(--accent-champagne)"
                      strokeWidth="2"
                    />
                    <text
                      x={pt.x}
                      y={pt.y - 10}
                      textAnchor="middle"
                      className="fill-[var(--text-secondary)] text-[10px] tabular-nums"
                    >
                      {pt.weightKg}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
