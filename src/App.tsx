import React, { useEffect, useLayoutEffect, useState } from 'react';
import type {
  CoachMessage,
  DailyWellnessLog,
  ModuleId,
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

export function App() {
  const [store, setStore] = useState<NuhoodStore>(() => storageService.load());
  const [activeModule, setActiveModule] = useState<ModuleId>('overview');

  const { language, theme, muted } = store.preferences;
  const t = translations[language];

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
    <div className="min-h-screen relative bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-x-hidden">
      {/* Subtle warm bronze top-left ambient radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 ambient-obsidian-glow z-0"
      />

      <div className="relative z-10 flex flex-col min-h-screen">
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
        />

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 pt-5 pb-12">
          {activeModule === 'overview' && (
            <OverviewView
              store={store}
              t={t}
              language={language}
              onNavigate={setActiveModule}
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

          {activeModule === 'feedback' && <FeedbackView t={t} />}
        </main>
      </div>
    </div>
  );
}

export default App;
