import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSevenDaySeries,
  calculateWorshipStreak,
  computeDailyOverviewMetrics,
  computePixelClipInset,
  createEmptyWorshipLog,
  formatPixelClipInset,
  getFitnessSplitDay,
  getSlidePillPlan,
  shiftIsoDate,
} from './metrics';
import type { NuhoodStore } from '../types/nuhood';

function makeEmptyStore(): NuhoodStore {
  return {
    preferences: {
      language: 'ar',
      theme: 'dark',
      muted: false,
      fitnessCycleStartDate: '2026-12-10',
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

test('empty store reports zero metrics across all KPIs (zero mock data)', () => {
  const store = makeEmptyStore();
  const metrics = computeDailyOverviewMetrics(store, '2026-12-13');
  assert.equal(metrics.overallDailyScore, 0);
  assert.equal(metrics.prayersToday, 0);
  assert.equal(metrics.worshipPercent, 0);
  assert.equal(metrics.worshipStreak, 0);
  assert.equal(metrics.studyTasksDone, 0);
  assert.equal(metrics.habitsDoneToday, 0);
  assert.equal(metrics.projectsDone, 0);

  const series = buildSevenDaySeries(store, '2026-12-13');
  assert.equal(series.length, 7);
  assert.equal(series.every((pt) => pt.score === 0), true);
});

test('worship streak counts consecutive 5-prayer days accurately', () => {
  const today = '2026-12-13';
  const y1 = shiftIsoDate(today, -1);
  const y2 = shiftIsoDate(today, -2);
  const y3 = shiftIsoDate(today, -3);

  const completeDay = (date: string) => {
    const log = createEmptyWorshipLog(date);
    log.prayers = { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true };
    return log;
  };

  const logs = {
    [y2]: completeDay(y2),
    [y1]: completeDay(y1),
  };

  assert.equal(calculateWorshipStreak(logs, today), 2);

  logs[today] = completeDay(today);
  assert.equal(calculateWorshipStreak(logs, today), 3);

  logs[shiftIsoDate(y3, -1)] = completeDay(shiftIsoDate(y3, -1));
  assert.equal(calculateWorshipStreak(logs, today), 3);
});

test('3-days-on / 1-day-off fitness split cycles correctly', () => {
  assert.equal(getFitnessSplitDay('2026-12-10', '2026-12-10').phase, 'push');
  assert.equal(getFitnessSplitDay('2026-12-10', '2026-12-11').phase, 'pull');
  assert.equal(getFitnessSplitDay('2026-12-10', '2026-12-12').phase, 'legs');
  assert.equal(getFitnessSplitDay('2026-12-10', '2026-12-13').phase, 'rest');
  assert.equal(getFitnessSplitDay('2026-12-10', '2026-12-13').isRestDay, true);
  assert.equal(getFitnessSplitDay('2026-12-10', '2026-12-14').phase, 'push');
});

test('GSAP pixel clip-path inset and slidePill lead/trail edges handle LTR & RTL moves', () => {
  const container = { left: 100, top: 20, right: 900, bottom: 64 };
  const tabLeft = { left: 104, top: 24, right: 304, bottom: 60 };
  const tabRight = { left: 696, top: 24, right: 896, bottom: 60 };

  const insetLeft = computePixelClipInset(container, tabLeft);
  const insetRight = computePixelClipInset(container, tabRight);

  assert.deepEqual(insetLeft, { l: 4, t: 4, r: 596, b: 4 });
  assert.deepEqual(insetRight, { l: 596, t: 4, r: 4, b: 4 });
  assert.equal(formatPixelClipInset(insetLeft), 'inset(4px 596px 4px 4px round 12px)');

  const moveRight = getSlidePillPlan(insetLeft, insetRight);
  assert.equal(moveRight.lead, 'r');
  assert.equal(moveRight.trail, 'l');
  assert.equal(moveRight.leadDuration, 0.35);
  assert.equal(moveRight.trailDuration, 0.55);

  const moveLeft = getSlidePillPlan(insetRight, insetLeft);
  assert.equal(moveLeft.lead, 'l');
  assert.equal(moveLeft.trail, 'r');
  assert.equal(moveLeft.leadDuration, 0.35);
  assert.equal(moveLeft.trailDuration, 0.55);
});
