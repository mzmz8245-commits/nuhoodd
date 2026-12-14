import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type {
  CoachMessage,
  DailyWellnessLog,
  FeedbackNotification,
  ModuleId,
  NotificationPreferences,
  NuhoodStore,
  PrayerName,
  ProjectColumn,
  ProjectPriority,
  StudyTask,
  WorkoutSetEntry,
} from './types/nuhood';
import { translations } from './i18n/translations';
import { storageService } from './services/storageService';
import { createEmptyWorshipLog, getTodayIsoDate } from './utils/metrics';
import { soundEngine } from './utils/soundEngine';
import { HeaderBar } from './components/HeaderBar';
import { ElasticPillNav } from './components/ElasticPillNav';
import { OverviewView } from './components/modules/OverviewView';
import { WorshipView } from './components/modules/WorshipView';
import { AcademicsView } from './components/modules/AcademicsView';
import { FitnessView } from './components/modules/FitnessView';
import { HabitsView } from './components/modules/HabitsView';
import { ProjectsView } from './components/modules/ProjectsView';
import { AiCoachView } from './components/modules/AiCoachView';
import { FeedbackView } from './components/modules/FeedbackView';
import { SettingsView } from './components/modules/SettingsView';
import { useFeedbackNotifications } from './hooks/useFeedbackNotifications';
import { useScheduledNotifications } from './hooks/useScheduledNotifications';
import {
  readNotificationCenter,
  saveNotificationCenter,
  showSystemNotification,
} from './services/notificationService';
import { isNativeCapacitorApp } from './services/pushNotificationService';

const NOTIFICATION_TARGETS: Record<FeedbackNotification['category'], ModuleId> = {
  worship: 'worship',
  academics: 'academics',
  fitness: 'fitness',
  routine: 'habits',
  projects: 'projects',
  motivation: 'overview',
  feedback: 'feedback',
};

export function App() {
  const [store, setStore] = useState<NuhoodStore>(() => storageService.load());
  const [activeModule, setActiveModule] = useState<ModuleId>('overview');
  const [aiCoachModalOpen, setAiCoachModalOpen] = useState(false);
  const [notificationCenter, setNotificationCenter] = useState(readNotificationCenter);
  const [notificationDeliveryError, setNotificationDeliveryError] = useState<string | null>(null);
  const planetIframeRef = useRef<HTMLIFrameElement>(null);
  const deliveredNotificationIds = useRef(
    new Set(notificationCenter.map((notification) => notification.id))
  );

  const { language, theme, muted } = store.preferences;
  const t = translations[language];
  const notificationPreferences = store.preferences.notifications;
  const addNotification = useCallback(
    (notification: FeedbackNotification) => {
      if (deliveredNotificationIds.current.has(notification.id)) return;
      deliveredNotificationIds.current.add(notification.id);
      setNotificationCenter((current) => {
        const next = [...current, notification].slice(-50);
        saveNotificationCenter(next);
        return next;
      });

      if (!notificationPreferences.enabled) return;
      if (notificationPreferences.soundEnabled && !muted) soundEngine.playComplete();
      if (
        notificationPreferences.browserEnabled &&
        (!isNativeCapacitorApp() || notification.category === 'feedback')
      ) {
        void showSystemNotification(
          t.settings.notifications,
          notification.body,
          notification.id,
          false
        )
          .then(() => setNotificationDeliveryError(null))
          .catch((error: unknown) => {
            setNotificationDeliveryError(
              error instanceof Error ? error.message : t.settings.statusError
            );
          });
      }
    },
    [muted, notificationPreferences, t.settings]
  );
  const feedbackNotificationError = useFeedbackNotifications(
    t.feedback,
    notificationPreferences,
    addNotification
  );
  const {
    error: scheduledNotificationError,
    nativePendingReminders,
    syncingNativeReminders,
  } = useScheduledNotifications(
    store,
    notificationPreferences,
    t.settings.scheduleLabels,
    addNotification,
    t.settings.scheduleConfirmationError,
    t.settings.scheduleUnsupported
  );
  const notificationError =
    feedbackNotificationError || scheduledNotificationError || notificationDeliveryError;

  const dismissNotification = (id: string) => {
    deliveredNotificationIds.current.delete(id);
    setNotificationCenter((current) => {
      const next = current.filter((notification) => notification.id !== id);
      saveNotificationCenter(next);
      return next;
    });
  };

  const dismissAllNotifications = () => {
    deliveredNotificationIds.current.clear();
    setNotificationCenter([]);
    saveNotificationCenter([]);
  };

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.lang = language;
    root.dir = language === 'ar' ? 'rtl' : 'ltr';
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [language, theme]);

  useEffect(() => {
    soundEngine.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    storageService.save(store);
  }, [store]);

  useEffect(() => {
    let mouseX = 0;
    let mouseY = 0;
    let scheduledFrame: number | null = null;

    const forwardInteraction = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const scrollProgress = maxScroll > 0 ? window.scrollY / maxScroll : 0;
      planetIframeRef.current?.contentWindow?.postMessage(
        { scrollProgress, mouseX, mouseY },
        '*'
      );
    };

    const scheduleForwardInteraction = () => {
      if (scheduledFrame !== null) return;
      scheduledFrame = window.requestAnimationFrame(() => {
        scheduledFrame = null;
        forwardInteraction();
      });
    };

    const handleMouseMove = (event: MouseEvent) => {
      mouseX = (event.clientX / window.innerWidth) * 2 - 1;
      mouseY = (event.clientY / window.innerHeight) * 2 - 1;
      scheduleForwardInteraction();
    };

    const handleTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!touch) return;
      mouseX = (touch.clientX / window.innerWidth) * 2 - 1;
      mouseY = (touch.clientY / window.innerHeight) * 2 - 1;
      scheduleForwardInteraction();
    };

    window.addEventListener('scroll', scheduleForwardInteraction, { passive: true });
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    scheduleForwardInteraction();

    return () => {
      window.removeEventListener('scroll', scheduleForwardInteraction);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchmove', handleTouchMove);
      if (scheduledFrame !== null) {
        window.cancelAnimationFrame(scheduledFrame);
      }
    };
  }, []);

  useEffect(() => {
    if (!aiCoachModalOpen) return;

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAiCoachModalOpen(false);
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [aiCoachModalOpen]);

  const toggleLanguage = () => {
    setStore((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        language: prev.preferences.language === 'ar' ? 'en' : 'ar',
      },
    }));
  };

  const toggleTheme = () => {
    setStore((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        theme: prev.preferences.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  };

  const toggleMute = () => {
    const nextMuted = !muted;
    soundEngine.setMuted(nextMuted);
    if (!nextMuted) {
      soundEngine.playClick();
    }
    setStore((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        muted: nextMuted,
      },
    }));
  };

  const handleNotificationPreferencesChange = (notifications: NotificationPreferences) => {
    setStore((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        notifications,
      },
    }));
  };

  // Worship Handlers
  const handleTogglePrayer = (date: string, prayer: PrayerName) => {
    setStore((prev) => {
      const existing = prev.worshipLogs[date] ?? createEmptyWorshipLog(date);
      return {
        ...prev,
        worshipLogs: {
          ...prev.worshipLogs,
          [date]: {
            ...existing,
            prayers: {
              ...existing.prayers,
              [prayer]: !existing.prayers[prayer],
            },
          },
        },
      };
    });
  };

  const handleToggleAthkarPeriod = (
    date: string,
    period: 'morningAthkar' | 'eveningAthkar'
  ) => {
    setStore((prev) => {
      const existing = prev.worshipLogs[date] ?? createEmptyWorshipLog(date);
      return {
        ...prev,
        worshipLogs: {
          ...prev.worshipLogs,
          [date]: {
            ...existing,
            [period]: !existing[period],
          },
        },
      };
    });
  };

  const handleAddCustomAthkar = (text: string, period: 'morning' | 'evening') => {
    setStore((prev) => ({
      ...prev,
      customAthkar: [
        {
          id: `dhikr_${Date.now()}`,
          text,
          period,
          completedDates: [],
        },
        ...prev.customAthkar,
      ],
    }));
  };

  const handleToggleCustomAthkar = (id: string, date: string) => {
    setStore((prev) => ({
      ...prev,
      customAthkar: prev.customAthkar.map((item) => {
        if (item.id !== id) return item;
        const exists = item.completedDates.includes(date);
        return {
          ...item,
          completedDates: exists
            ? item.completedDates.filter((d) => d !== date)
            : [...item.completedDates, date],
        };
      }),
    }));
  };

  const handleDeleteCustomAthkar = (id: string) => {
    setStore((prev) => ({
      ...prev,
      customAthkar: prev.customAthkar.filter((item) => item.id !== id),
    }));
  };

  // Academics Handlers
  const handleUpdateTrack = (
    field: 'quduratPercent' | 'tahsiliPercent',
    value: number
  ) => {
    setStore((prev) => ({
      ...prev,
      academics: {
        ...prev.academics,
        [field]: Math.max(0, Math.min(100, value)),
      },
    }));
  };

  const handleCompleteFocusSession = (minutes: number) => {
    setStore((prev) => ({
      ...prev,
      academics: {
        ...prev.academics,
        pomodoroFocusMinutes: prev.academics.pomodoroFocusMinutes + minutes,
        pomodoroSessionsCompleted: prev.academics.pomodoroSessionsCompleted + 1,
      },
    }));
  };

  const handleAddStudyTask = (title: string, subject: StudyTask['subject']) => {
    setStore((prev) => ({
      ...prev,
      studyTasks: [
        {
          id: `study_${Date.now()}`,
          title,
          subject,
          completed: false,
          minutesLogged: 0,
          createdAt: new Date().toISOString(),
        },
        ...prev.studyTasks,
      ],
    }));
  };

  const handleToggleStudyTask = (id: string) => {
    setStore((prev) => ({
      ...prev,
      studyTasks: prev.studyTasks.map((tItem) =>
        tItem.id === id ? { ...tItem, completed: !tItem.completed } : tItem
      ),
    }));
  };

  const handleDeleteStudyTask = (id: string) => {
    setStore((prev) => ({
      ...prev,
      studyTasks: prev.studyTasks.filter((tItem) => tItem.id !== id),
    }));
  };

  // Fitness Handlers
  const handleResetCycleStart = (date: string) => {
    setStore((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        fitnessCycleStartDate: date,
      },
    }));
  };

  const handleAddWorkout = (entry: Omit<WorkoutSetEntry, 'id' | 'date'>) => {
    const today = getTodayIsoDate();
    setStore((prev) => ({
      ...prev,
      workouts: [
        {
          id: `wk_${Date.now()}`,
          date: today,
          ...entry,
        },
        ...prev.workouts,
      ],
    }));
  };

  const handleDeleteWorkout = (id: string) => {
    setStore((prev) => ({
      ...prev,
      workouts: prev.workouts.filter((w) => w.id !== id),
    }));
  };

  const handleAddBodyWeight = (weightKg: number) => {
    const today = getTodayIsoDate();
    setStore((prev) => ({
      ...prev,
      bodyWeights: [
        ...prev.bodyWeights,
        {
          id: `bw_${Date.now()}`,
          date: today,
          weightKg,
        },
      ],
    }));
  };

  // Habits Handlers
  const handleAddHabit = (title: string, targetPerDay: number, unit: string) => {
    setStore((prev) => ({
      ...prev,
      habits: [
        ...prev.habits,
        {
          id: `hb_${Date.now()}`,
          title,
          targetPerDay,
          unit,
          logsByDate: {},
        },
      ],
    }));
  };

  const handleStepHabit = (id: string, date: string, delta: number) => {
    setStore((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== id) return h;
        const curr = h.logsByDate[date] ?? 0;
        const next = Math.max(0, curr + delta);
        return {
          ...h,
          logsByDate: {
            ...h.logsByDate,
            [date]: next,
          },
        };
      }),
    }));
  };

  const handleDeleteHabit = (id: string) => {
    setStore((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== id),
    }));
  };

  const handleUpdateWellness = (date: string, patch: Partial<DailyWellnessLog>) => {
    setStore((prev) => {
      const current = prev.wellnessLogs[date] ?? {
        date,
        waterCups: 0,
        waterGoalCups: 8,
        sleepHours: 0,
      };
      return {
        ...prev,
        wellnessLogs: {
          ...prev.wellnessLogs,
          [date]: {
            ...current,
            ...patch,
          },
        },
      };
    });
  };

  // Projects Handlers
  const handleAddProject = (
    title: string,
    description: string,
    priority: ProjectPriority
  ) => {
    setStore((prev) => ({
      ...prev,
      projects: [
        {
          id: `prj_${Date.now()}`,
          title,
          description,
          column: 'todo',
          priority,
          createdAt: new Date().toISOString(),
        },
        ...prev.projects,
      ],
    }));
  };

  const handleMoveProject = (id: string, column: ProjectColumn) => {
    setStore((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === id ? { ...p, column } : p)),
    }));
  };

  const handleDeleteProject = (id: string) => {
    setStore((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id),
    }));
  };

  // AI Coach Handlers
  const handleAppendCoachMessages = (
    userMsg: CoachMessage,
    assistantMsg: CoachMessage
  ) => {
    setStore((prev) => ({
      ...prev,
      coachMessages: [...prev.coachMessages, userMsg, assistantMsg],
    }));
  };

  const handleClearCoachMessages = () => {
    setStore((prev) => ({
      ...prev,
      coachMessages: [],
    }));
  };

  return (
    <div
      className="min-h-screen relative text-[var(--text-primary)] overflow-x-hidden"
      style={{ background: 'transparent' }}
    >
      <iframe
        ref={planetIframeRef}
        src="/planet/earth.html"
        title="3D Earth"
        style={{
          position: 'fixed',
          inset: 0,
          width: '100vw',
          height: '100vh',
          border: 'none',
          zIndex: 0,
          pointerEvents: 'none',
        }}
      />

      {/* Subtle mint ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 ambient-obsidian-glow z-0"
      />

      <div className="relative z-[1] flex flex-col min-h-screen">
        <HeaderBar
          language={language}
          theme={theme}
          muted={muted}
          t={t}
          onToggleLanguage={toggleLanguage}
          onToggleTheme={toggleTheme}
          onToggleMute={toggleMute}
        />

        <ElasticPillNav
          activeModule={activeModule}
          onSelect={setActiveModule}
          labels={t.nav}
          language={language}
          badgeCount={notificationCenter.length}
        />

        {notificationCenter.length > 0 && (
          <aside
            aria-label={t.settings.notificationCenter}
            className="fixed end-4 top-24 z-[80] w-[min(24rem,calc(100vw-2rem))] space-y-2"
          >
            <div className="flex items-center justify-between rounded-xl px-3 py-2 luxury-card">
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                {t.settings.notificationCenter}
              </span>
              <button
                type="button"
                onClick={dismissAllNotifications}
                className="text-[11px] text-[var(--accent-mint)] hover:underline"
              >
                {t.settings.dismissAll}
              </button>
            </div>
            {notificationCenter.slice(-3).map((notification) => (
              <div
                key={notification.id}
                className="flex items-start gap-2 rounded-xl p-3 luxury-card"
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveModule(NOTIFICATION_TARGETS[notification.category]);
                    dismissNotification(notification.id);
                  }}
                  className="min-w-0 flex-1 text-start"
                >
                  <span className="block truncate text-xs font-semibold text-[var(--text-primary)]">
                    {notification.title}
                  </span>
                  <span className="mt-1 block text-xs text-[var(--text-secondary)]">
                    {notification.body}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => dismissNotification(notification.id)}
                  aria-label={t.settings.dismissNotification}
                  className="shrink-0 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </aside>
        )}

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 pt-5 pb-12">
          {notificationError && activeModule === 'feedback' && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-200"
            >
              {notificationError}
            </div>
          )}
          {notificationError && activeModule === 'settings' && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-200"
            >
              {notificationError}
            </div>
          )}
          {activeModule === 'overview' && (
            <OverviewView
              store={store}
              t={t}
              language={language}
              onNavigate={setActiveModule}
              onOpenAiCoach={() => setAiCoachModalOpen(true)}
            />
          )}

          {activeModule === 'worship' && (
            <WorshipView
              worshipLogs={store.worshipLogs}
              customAthkar={store.customAthkar}
              t={t}
              onTogglePrayer={handleTogglePrayer}
              onToggleAthkarPeriod={handleToggleAthkarPeriod}
              onAddCustomAthkar={handleAddCustomAthkar}
              onToggleCustomAthkar={handleToggleCustomAthkar}
              onDeleteCustomAthkar={handleDeleteCustomAthkar}
            />
          )}

          {activeModule === 'academics' && (
            <AcademicsView
              academics={store.academics}
              studyTasks={store.studyTasks}
              t={t}
              onUpdateTrack={handleUpdateTrack}
              onCompleteFocusSession={handleCompleteFocusSession}
              onAddStudyTask={handleAddStudyTask}
              onToggleStudyTask={handleToggleStudyTask}
              onDeleteStudyTask={handleDeleteStudyTask}
            />
          )}

          {activeModule === 'fitness' && (
            <FitnessView
              cycleStartDate={store.preferences.fitnessCycleStartDate}
              workouts={store.workouts}
              bodyWeights={store.bodyWeights}
              t={t}
              onResetCycleStart={handleResetCycleStart}
              onAddWorkout={handleAddWorkout}
              onDeleteWorkout={handleDeleteWorkout}
              onAddBodyWeight={handleAddBodyWeight}
            />
          )}

          {activeModule === 'habits' && (
            <HabitsView
              habits={store.habits}
              wellnessLogs={store.wellnessLogs}
              t={t}
              onAddHabit={handleAddHabit}
              onStepHabit={handleStepHabit}
              onDeleteHabit={handleDeleteHabit}
              onUpdateWellness={handleUpdateWellness}
            />
          )}

          {activeModule === 'projects' && (
            <ProjectsView
              projects={store.projects}
              language={language}
              t={t}
              onAddProject={handleAddProject}
              onMoveProject={handleMoveProject}
              onDeleteProject={handleDeleteProject}
            />
          )}

          {activeModule === 'ai-coach' && (
            <AiCoachView
              store={store}
              t={t}
              onAppendMessages={handleAppendCoachMessages}
              onClearMessages={handleClearCoachMessages}
            />
          )}

          {activeModule === 'feedback' && <FeedbackView t={t} language={language} />}
          {activeModule === 'settings' && (
            <SettingsView
              t={t}
              language={language}
              theme={theme}
              muted={muted}
              notifications={notificationPreferences}
              notificationCenter={notificationCenter}
              nativePendingReminders={nativePendingReminders}
              syncingNativeReminders={syncingNativeReminders}
              onToggleLanguage={toggleLanguage}
              onToggleTheme={toggleTheme}
              onToggleMute={toggleMute}
              onNotificationsChange={handleNotificationPreferencesChange}
              onDismissNotification={dismissNotification}
              onDismissAllNotifications={dismissAllNotifications}
            />
          )}
        </main>
      </div>

      {aiCoachModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#030816]/80 p-3 sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setAiCoachModalOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="coach-heading"
            className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl p-4 sm:p-6 luxury-card"
          >
            <button
              type="button"
              onClick={() => setAiCoachModalOpen(false)}
              aria-label={language === 'ar' ? 'إغلاق المساعد الذكي' : 'Close AI Coach'}
              className="secondary-action absolute end-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-xl"
            >
              <X className="h-4 w-4" />
            </button>
            <AiCoachView
              store={store}
              t={t}
              onAppendMessages={handleAppendCoachMessages}
              onClearMessages={handleClearCoachMessages}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
