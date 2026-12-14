import type { NuhoodStore } from '../types/nuhood';
import { getTodayIsoDate } from '../utils/metrics';
import { supabase } from './supabaseClient';

const STORAGE_KEY = 'nuhood_life_store_v1';
let syncTimer: ReturnType<typeof setTimeout> | null = null;
let initialPullDone = false;

export function createInitialStore(): NuhoodStore {
  return {
    preferences: {
      language: 'ar',
      theme: 'dark',
      muted: false,
      fitnessCycleStartDate: getTodayIsoDate(),
      notifications: {
        enabled: true,
        browserEnabled: false,
        soundEnabled: false,
        categories: {
          worship: true,
          academics: true,
          fitness: true,
          routine: true,
          projects: true,
          motivation: true,
          feedback: true,
        },
        times: {
          worship: '15:30',
          academics: '18:00',
          fitness: '17:00',
          routine: '09:00',
          projects: '19:00',
          motivation: '10:00',
        },
      },
    },
    worshipLogs: {},
    customAthkar: [],
    studyTasks: [],
    academics: {
      quduratPercent: 0,
      tahsiliPercent: 0,
      pomodoroFocusMinutes: 0,
      pomodoroSessionsCompleted: 0,
    },
    workouts: [],
    bodyWeights: [],
    habits: [],
    wellnessLogs: {},
    projects: [],
    feedbacks: [],
    coachMessages: [],
  };
}

function mergeWithBase(parsed: Partial<NuhoodStore>): NuhoodStore {
  const base = createInitialStore();
  return {
    ...base,
    ...parsed,
    preferences: {
      ...base.preferences,
      ...(parsed.preferences ?? {}),
      notifications: {
        ...base.preferences.notifications,
        ...(parsed.preferences?.notifications ?? {}),
        categories: {
          ...base.preferences.notifications.categories,
          ...(parsed.preferences?.notifications?.categories ?? {}),
        },
        times: {
          ...base.preferences.notifications.times,
          ...(parsed.preferences?.notifications?.times ?? {}),
        },
      },
    },
    academics: {
      ...base.academics,
      ...(parsed.academics ?? {}),
    },
  };
}

export const storageService = {
  load(): NuhoodStore {
    if (typeof window === 'undefined') return createInitialStore();
    if (supabase && !initialPullDone) {
      initialPullDone = true;
      supabase
        .from('app_state')
        .select('store_data')
        .eq('id', 'primary_user')
        .maybeSingle()
        .then(({ data, error }) => {
          if (!error && data?.store_data) {
            const merged = mergeWithBase(data.store_data as Partial<NuhoodStore>);
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
          }
        });
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialStore();
      return mergeWithBase(JSON.parse(raw) as Partial<NuhoodStore>);
    } catch {
      return createInitialStore();
    }
  },

  save(store: NuhoodStore): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore storage quota errors gracefully
    }
    if (supabase) {
      if (syncTimer) clearTimeout(syncTimer);
      syncTimer = setTimeout(() => {
        supabase
          ?.from('app_state')
          .upsert({
            id: 'primary_user',
            store_data: store,
            updated_at: new Date().toISOString(),
          })
          .then(() => {});
      }, 600);
    }
  },
};