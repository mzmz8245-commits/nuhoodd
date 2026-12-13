import type { CoachMessage, Language, NuhoodStore } from '../types/nuhood';
import { computeDailyOverviewMetrics, getFitnessSplitDay, getTodayIsoDate } from '../utils/metrics';

export interface CoachContextSnapshot {
  date: string;
  language: Language;
  overview: ReturnType<typeof computeDailyOverviewMetrics>;
  academics: NuhoodStore['academics'];
  fitnessSplitPhase: string;
  latestBodyWeightKg: number | null;
  recentWorkoutsCount: number;
  todayWaterCups: number;
  todaySleepHours: number;
  openProjects: number;
}

export function buildCoachContext(store: NuhoodStore): CoachContextSnapshot {
  const today = getTodayIsoDate();
  const overview = computeDailyOverviewMetrics(store, today);
  const split = getFitnessSplitDay(store.preferences.fitnessCycleStartDate, today);
  const latestWeight =
    store.bodyWeights.length > 0
      ? store.bodyWeights[store.bodyWeights.length - 1].weightKg
      : null;
  const wellness = store.wellnessLogs[today];

  return {
    date: today,
    language: store.preferences.language,
    overview,
    academics: store.academics,
    fitnessSplitPhase: split.phase,
    latestBodyWeightKg: latestWeight,
    recentWorkoutsCount: store.workouts.length,
    todayWaterCups: wellness?.waterCups ?? 0,
    todaySleepHours: wellness?.sleepHours ?? 0,
    openProjects: store.projects.filter((p) => p.column !== 'done').length,
  };
}

export async function askAiCoach(
  prompt: string,
  history: CoachMessage[],
  store: NuhoodStore
): Promise<string> {
  const context = buildCoachContext(store);
  const response = await fetch('/api/coach', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt,
      history: history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
      context,
    }),
  });

  const data = (await response.json()) as { reply?: string; error?: string };
  if (!response.ok || !data.reply) {
    throw new Error(data.error || 'Failed to get response from AI Coach');
  }

  return data.reply;
}
