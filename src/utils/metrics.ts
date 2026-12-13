import type { DailyWorshipLog, NuhoodStore, PrayerName } from '../types/nuhood';

export const PRAYER_ORDER: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export function getTodayIsoDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const year = dt.getUTCFullYear();
  const month = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dt.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createEmptyWorshipLog(date: string): DailyWorshipLog {
  return {
    date,
    prayers: {
      fajr: false,
      dhuhr: false,
      asr: false,
      maghrib: false,
      isha: false,
    },
    morningAthkar: false,
    eveningAthkar: false,
  };
}

export function countPrayersCompleted(log?: DailyWorshipLog): number {
  if (!log) return 0;
  return PRAYER_ORDER.reduce((acc, p) => acc + (log.prayers[p] ? 1 : 0), 0);
}

/**
 * Counts consecutive days ending on `today` (or yesterday if `today` isn't complete yet)
 * where all 5 daily prayers were completed.
 */
export function calculateWorshipStreak(
  worshipLogs: Record<string, DailyWorshipLog>,
  today: string
): number {
  const todayComplete = countPrayersCompleted(worshipLogs[today]) === 5;
  let cursor = todayComplete ? today : shiftIsoDate(today, -1);
  let streak = 0;

  while (true) {
    const log = worshipLogs[cursor];
    if (log && countPrayersCompleted(log) === 5) {
      streak += 1;
      cursor = shiftIsoDate(cursor, -1);
    } else {
      break;
    }
  }

  return streak;
}

export type SplitPhase = 'push' | 'pull' | 'legs' | 'rest';

export interface SplitCycleDay {
  dayIndex: number; // 0..3 within 4-day cycle
  phase: SplitPhase;
  isRestDay: boolean;
}

/**
 * Computes 3-days-on / 1-day-off split position from cycleStartDate -> targetDate.
 */
export function getFitnessSplitDay(cycleStartDate: string, targetDate: string): SplitCycleDay {
  const [sy, sm, sd] = cycleStartDate.split('-').map(Number);
  const [ty, tm, td] = targetDate.split('-').map(Number);
  const startUtc = Date.UTC(sy, sm - 1, sd);
  const targetUtc = Date.UTC(ty, tm - 1, td);
  const diffDays = Math.floor((targetUtc - startUtc) / 86_400_000);
  const dayIndex = ((diffDays % 4) + 4) % 4;
  const phases: SplitPhase[] = ['push', 'pull', 'legs', 'rest'];
  const phase = phases[dayIndex];
  return {
    dayIndex,
    phase,
    isRestDay: phase === 'rest',
  };
}

export interface DailyOverviewMetrics {
  worshipPercent: number;
  prayersToday: number;
  worshipStreak: number;
  studyTasksDone: number;
  studyTasksTotal: number;
  pomodoroMinutes: number;
  habitsDoneToday: number;
  habitsTotal: number;
  projectsDone: number;
  projectsTotal: number;
  workoutsLogged: number;
  overallDailyScore: number;
}

export function computeDailyOverviewMetrics(
  store: NuhoodStore,
  today: string = getTodayIsoDate()
): DailyOverviewMetrics {
  const todayWorship = store.worshipLogs[today];
  const prayersToday = countPrayersCompleted(todayWorship);
  const athkarPoints =
    (todayWorship?.morningAthkar ? 1 : 0) + (todayWorship?.eveningAthkar ? 1 : 0);
  const worshipPercent = Math.round(((prayersToday + athkarPoints) / 7) * 100);
  const worshipStreak = calculateWorshipStreak(store.worshipLogs, today);

  const studyTasksTotal = store.studyTasks.length;
  const studyTasksDone = store.studyTasks.filter((t) => t.completed).length;

  const habitsTotal = store.habits.length;
  const habitsDoneToday = store.habits.filter(
    (h) => (h.logsByDate[today] ?? 0) >= h.targetPerDay
  ).length;

  const projectsTotal = store.projects.length;
  const projectsDone = store.projects.filter((p) => p.column === 'done').length;

  const ratios: number[] = [];
  if (prayersToday > 0 || athkarPoints > 0) {
    ratios.push((prayersToday + athkarPoints) / 7);
  }
  if (studyTasksTotal > 0) {
    ratios.push(studyTasksDone / studyTasksTotal);
  }
  if (habitsTotal > 0) {
    ratios.push(habitsDoneToday / habitsTotal);
  }
  if (projectsTotal > 0) {
    ratios.push(projectsDone / projectsTotal);
  }

  const overallDailyScore =
    ratios.length === 0
      ? 0
      : Math.round((ratios.reduce((sum, r) => sum + r, 0) / ratios.length) * 100);

  return {
    worshipPercent,
    prayersToday,
    worshipStreak,
    studyTasksDone,
    studyTasksTotal,
    pomodoroMinutes: store.academics.pomodoroFocusMinutes,
    habitsDoneToday,
    habitsTotal,
    projectsDone,
    projectsTotal,
    workoutsLogged: store.workouts.length,
    overallDailyScore,
  };
}

export interface DailySeriesPoint {
  date: string;
  score: number;
  prayers: number;
  habitsDone: number;
  workouts: number;
}

/**
 * Produces a 7-day time series ending on `today` based strictly on real logged data.
 */
export function buildSevenDaySeries(
  store: NuhoodStore,
  today: string = getTodayIsoDate()
): DailySeriesPoint[] {
  const points: DailySeriesPoint[] = [];

  for (let offset = -6; offset <= 0; offset += 1) {
    const date = shiftIsoDate(today, offset);
    const worship = store.worshipLogs[date];
    const prayers = countPrayersCompleted(worship);
    const athkar = (worship?.morningAthkar ? 1 : 0) + (worship?.eveningAthkar ? 1 : 0);

    const habitsDone = store.habits.filter(
      (h) => (h.logsByDate[date] ?? 0) >= h.targetPerDay
    ).length;
    const workouts = store.workouts.filter((w) => w.date === date).length;

    const hasAnyActivity = prayers > 0 || athkar > 0 || habitsDone > 0 || workouts > 0;
    let score = 0;

    if (hasAnyActivity) {
      const components: number[] = [(prayers + athkar) / 7];
      if (store.habits.length > 0) {
        components.push(habitsDone / store.habits.length);
      }
      if (workouts > 0) {
        components.push(1);
      }
      score = Math.round(
        (components.reduce((acc, v) => acc + v, 0) / components.length) * 100
      );
    }

    points.push({
      date,
      score,
      prayers,
      habitsDone,
      workouts,
    });
  }

  return points;
}

export interface PixelRectBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface PixelClipInset {
  l: number;
  t: number;
  r: number;
  b: number;
}

export function computePixelClipInset(
  containerRect: PixelRectBox,
  targetRect: PixelRectBox
): PixelClipInset {
  return {
    l: Math.max(0, Number((targetRect.left - containerRect.left).toFixed(2))),
    t: Math.max(0, Number((targetRect.top - containerRect.top).toFixed(2))),
    r: Math.max(0, Number((containerRect.right - targetRect.right).toFixed(2))),
    b: Math.max(0, Number((containerRect.bottom - targetRect.bottom).toFixed(2))),
  };
}

export function formatPixelClipInset(s: PixelClipInset): string {
  return `inset(${s.t}px ${s.r}px ${s.b}px ${s.l}px round 12px)`;
}

export interface SlidePillPlan {
  lead: 'l' | 'r';
  trail: 'l' | 'r';
  leadDuration: number;
  leadEase: string;
  trailDuration: number;
  trailEase: string;
}

/**
 * Exact liquid-elastic edge timing for dual-layer slidePill:
 * Leading edge shoots ahead (0.35s, power2.out) while trailing edge stretches and catches up (0.55s, power3.inOut).
 */
export function getSlidePillPlan(prev: PixelClipInset, to: PixelClipInset): SlidePillPlan {
  const fwd = to.l > prev.l;
  const [lead, trail]: ['l' | 'r', 'l' | 'r'] = fwd ? ['r', 'l'] : ['l', 'r'];
  return {
    lead,
    trail,
    leadDuration: 0.35,
    leadEase: 'power2.out',
    trailDuration: 0.55,
    trailEase: 'power3.inOut',
  };
}

