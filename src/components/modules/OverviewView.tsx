import React, { useMemo, useState } from 'react';
import { ArrowUpRight, CheckCircle2, Flame } from 'lucide-react';
import type { Language, ModuleId, NuhoodStore } from '../../types/nuhood';
import type { TranslationBundle } from '../../i18n/translations';
import {
  buildSevenDaySeries,
  computeDailyOverviewMetrics,
  getTodayIsoDate,
} from '../../utils/metrics';
import { soundEngine } from '../../utils/soundEngine';

interface OverviewViewProps {
  store: NuhoodStore;
  t: TranslationBundle;
  language: Language;
  onNavigate: (id: ModuleId) => void;
}

function buildSmoothPath(coords: Array<{ x: number; y: number }>): string {
  if (coords.length === 0) return '';
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
  let d = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 0; i < coords.length - 1; i += 1) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  store,
  t,
  language,
  onNavigate,
}) => {
  const today = getTodayIsoDate();
  const metrics = useMemo(() => computeDailyOverviewMetrics(store, today), [store, today]);
  const series = useMemo(() => buildSevenDaySeries(store, today), [store, today]);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const hasChartActivity = series.some((pt) => pt.score > 0);

  // Chart SVG dimensions
  const width = 680;
  const height = 220;
  const padX = 28;
  const padTop = 24;
  const padBottom = 28;
  const usableW = width - padX * 2;
  const usableH = height - padTop - padBottom;

  const coords = series.map((pt, idx) => {
    const x = padX + (idx / Math.max(1, series.length - 1)) * usableW;
    const y = padTop + usableH - (pt.score / 100) * usableH;
    return { x, y, ...pt };
  });

  const linePath = buildSmoothPath(coords);
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x} ${height - padBottom} L ${coords[0].x} ${height - padBottom} Z`
      : '';

  const formatShortDay = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return new Intl.DateTimeFormat(language === 'ar' ? 'ar-SA' : 'en-US', {
      weekday: 'short',
      timeZone: 'UTC',
    }).format(dt);
  };

  const activePoint = activeIndex !== null ? coords[activeIndex] : null;

  const kpis = [
    {
      label: t.overview.dailyScore,
      value: `${metrics.overallDailyScore}%`,
      meta: `${t.overview.streakLabel}: ${metrics.worshipStreak} ${t.common.days}`,
      accent: true,
      target: 'worship' as ModuleId,
    },
    {
      label: t.overview.prayersCompleted,
      value: `${metrics.prayersToday}/5`,
      meta: `${metrics.worshipPercent}% ${t.common.completed}`,
      accent: false,
      target: 'worship' as ModuleId,
    },
    {
      label: t.overview.focusMinutes,
      value: `${metrics.pomodoroMinutes}`,
      meta: `${metrics.studyTasksDone}/${metrics.studyTasksTotal} ${t.overview.summaryStudy}`,
      accent: false,
      target: 'academics' as ModuleId,
    },
    {
      label: t.overview.habitsCompleted,
      value: `${metrics.habitsDoneToday}/${metrics.habitsTotal}`,
      meta: `${metrics.projectsDone}/${metrics.projectsTotal} ${t.nav.projects}`,
      accent: false,
      target: 'habits' as ModuleId,
    },
  ];

  return (
    <section aria-labelledby="overview-heading" className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1
            id="overview-heading"
            className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--text-primary)]"
          >
            {t.overview.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.overview.subtitle}</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)] tabular-nums">
          <Flame className="w-4 h-4 text-[var(--accent-champagne)]" />
          <span>{t.overview.streakLabel}:</span>
          <span className="font-semibold text-[var(--text-primary)]">
            {metrics.worshipStreak} {t.common.days}
          </span>
        </div>
      </header>

      {/* Bento KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={() => {
              soundEngine.playTabSwitch();
              onNavigate(kpi.target);
            }}
            className="luxury-card rounded-2xl p-5 text-start transition-colors hover:border-[var(--accent-champagne)]/50 group cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {kpi.label}
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-secondary)] group-hover:text-[var(--accent-champagne)] transition-colors" />
            </div>
            <div
              className={`mt-3 text-3xl font-semibold tabular-nums tracking-tight ${
                kpi.accent ? 'text-[var(--accent-champagne)]' : 'text-[var(--text-primary)]'
              }`}
            >
              {kpi.value}
            </div>
            <div className="mt-2 text-xs text-[var(--text-secondary)] tabular-nums truncate">
              {kpi.meta}
            </div>
          </button>
        ))}
      </div>

      {/* Main Bento Row: Weekly Momentum Area Chart + Daily Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 luxury-card rounded-2xl p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                {t.overview.chartTitle}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {t.overview.chartSubtitle}
              </p>
            </div>
            {activePoint && (
              <div className="text-xs tabular-nums text-[var(--text-secondary)]">
                <span className="text-[var(--text-primary)] font-medium">
                  {activePoint.date}
                </span>
                <span className="mx-1.5">·</span>
                <span className="text-[var(--accent-champagne)] font-semibold">
                  {activePoint.score}%
                </span>
              </div>
            )}
          </div>

          <div className="relative w-full h-[230px]">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-full overflow-visible"
              role="img"
              aria-label={t.overview.chartTitle}
            >
              <defs>
                <linearGradient id="champagneAreaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--accent-champagne)" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="var(--accent-champagne)" stopOpacity="0.0" />
                </linearGradient>
                <filter id="champagneGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3.5" result="coloredBlur" />
                  <feMerge>
                    <feMergeNode in="coloredBlur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Subtle horizontal reference gridlines */}
              {[0, 25, 50, 75, 100].map((pct) => {
                const gy = padTop + usableH - (pct / 100) * usableH;
                return (
                  <g key={pct}>
                    <line
                      x1={padX}
                      y1={gy}
                      x2={width - padX}
                      y2={gy}
                      stroke="var(--border-hairline)"
                      strokeDasharray="3 4"
                    />
                  </g>
                );
              })}

              {hasChartActivity && (
                <>
                  <path d={areaPath} fill="url(#champagneAreaFill)" />
                  <path
                    d={linePath}
                    fill="none"
                    stroke="var(--accent-champagne)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    filter="url(#champagneGlow)"
                  />
                </>
              )}

              {/* Interactive Data Points */}
              {coords.map((pt, idx) => {
                const isSelected = activeIndex === idx;
                return (
                  <g key={pt.date}>
                    <text
                      x={pt.x}
                      y={height - 6}
                      textAnchor="middle"
                      className="fill-[var(--text-secondary)] text-[11px]"
                    >
                      {formatShortDay(pt.date)}
                    </text>

                    {hasChartActivity && (
                      <>
                        {isSelected && (
                          <line
                            x1={pt.x}
                            y1={padTop}
                            x2={pt.x}
                            y2={height - padBottom}
                            stroke="var(--accent-champagne)"
                            strokeOpacity="0.35"
                            strokeDasharray="2 3"
                          />
                        )}
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isSelected ? 6 : 4}
                          fill="var(--bg-surface)"
                          stroke="var(--accent-champagne)"
                          strokeWidth={isSelected ? 3 : 2}
                        />
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={18}
                          fill="transparent"
                          className="cursor-pointer"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onMouseLeave={() => setActiveIndex(null)}
                          onClick={() => {
                            soundEngine.playClick();
                            setActiveIndex((prev) => (prev === idx ? null : idx));
                          }}
                        />
                      </>
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Interactive Floating Dark Tooltip */}
            {hasChartActivity && activePoint && (
              <div
                className="pointer-events-none absolute top-2 z-20 rounded-xl bg-[#181512] text-[#F3EFEA] border border-[rgba(243,239,234,0.14)] px-3.5 py-2.5 shadow-2xl text-xs tabular-nums min-w-[148px]"
                style={{
                  left: `${Math.min(78, Math.max(6, (activePoint.x / width) * 100 - 10))}%`,
                }}
              >
                <div className="font-semibold text-[#D8C3A5] mb-1">{activePoint.date}</div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#9A9187]">{t.overview.tooltipScore}</span>
                  <span className="font-semibold">{activePoint.score}%</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#9A9187]">{t.overview.tooltipPrayers}</span>
                  <span>{activePoint.prayers}/5</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#9A9187]">{t.overview.tooltipHabits}</span>
                  <span>{activePoint.habitsDone}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#9A9187]">{t.overview.tooltipWorkouts}</span>
                  <span>{activePoint.workouts}</span>
                </div>
              </div>
            )}

            {!hasChartActivity && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] bg-[var(--bg-surface)]/90 px-4 py-2 rounded-lg border border-[var(--border-hairline)] text-center max-w-sm">
                  {t.overview.chartEmpty}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Daily Completion Summary */}
        <div className="lg:col-span-4 luxury-card rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
              {t.overview.summaryTitle}
            </h2>
            <div className="mt-5 divide-y divide-[var(--border-hairline)]">
              {[
                {
                  id: 'worship' as ModuleId,
                  label: t.overview.summaryWorship,
                  value: `${metrics.prayersToday}/5`,
                  done: metrics.prayersToday === 5,
                },
                {
                  id: 'academics' as ModuleId,
                  label: t.overview.summaryStudy,
                  value: `${metrics.studyTasksDone}/${metrics.studyTasksTotal}`,
                  done: metrics.studyTasksTotal > 0 && metrics.studyTasksDone === metrics.studyTasksTotal,
                },
                {
                  id: 'fitness' as ModuleId,
                  label: t.overview.summaryFitness,
                  value: `${metrics.workoutsLogged}`,
                  done: metrics.workoutsLogged > 0,
                },
                {
                  id: 'projects' as ModuleId,
                  label: t.overview.summaryProjects,
                  value: `${metrics.projectsDone}/${metrics.projectsTotal}`,
                  done: metrics.projectsTotal > 0 && metrics.projectsDone === metrics.projectsTotal,
                },
              ].map((row) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playTabSwitch();
                    onNavigate(row.id);
                  }}
                  className="w-full py-3.5 flex items-center justify-between gap-3 text-start hover:opacity-85 transition-opacity cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${
                        row.done ? 'text-[#10B981]' : 'text-[var(--text-secondary)]'
                      }`}
                    />
                    <span className="text-sm text-[var(--text-primary)] truncate">
                      {row.label}
                    </span>
                  </div>
                  <span className="text-sm font-semibold tabular-nums text-[var(--accent-champagne)]">
                    {row.value}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playTabSwitch();
              onNavigate('ai-coach');
            }}
            className="mt-5 w-full py-2.5 px-4 rounded-xl bg-[var(--bg-surface-inner)] border border-[var(--border-hairline)] hover:border-[var(--accent-champagne)]/60 text-xs font-medium text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            {t.nav['ai-coach']}
          </button>
        </div>
      </div>
    </section>
  );
};
