import React, { useEffect, useState } from 'react';
import { Check, Pause, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { AcademicProgress, StudyTask } from '../../types/nuhood';
import type { TranslationBundle } from '../../i18n/translations';
import { soundEngine } from '../../utils/soundEngine';

interface AcademicsViewProps {
  academics: AcademicProgress;
  studyTasks: StudyTask[];
  t: TranslationBundle;
  onUpdateTrack: (field: 'quduratPercent' | 'tahsiliPercent', value: number) => void;
  onCompleteFocusSession: (minutes: number) => void;
  onAddStudyTask: (title: string, subject: StudyTask['subject']) => void;
  onToggleStudyTask: (id: string) => void;
  onDeleteStudyTask: (id: string) => void;
}

const FOCUS_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;

export const AcademicsView: React.FC<AcademicsViewProps> = ({
  academics,
  studyTasks,
  t,
  onUpdateTrack,
  onCompleteFocusSession,
  onAddStudyTask,
  onToggleStudyTask,
  onDeleteStudyTask,
}) => {
  const [mode, setMode] = useState<'focus' | 'break'>('focus');
  const [secondsLeft, setSecondsLeft] = useState<number>(FOCUS_SECONDS);
  const [running, setRunning] = useState<boolean>(false);

  const [taskTitle, setTaskTitle] = useState('');
  const [subject, setSubject] = useState<StudyTask['subject']>('qudurat');

  const totalDuration = mode === 'focus' ? FOCUS_SECONDS : BREAK_SECONDS;
  const progressRatio = 1 - secondsLeft / totalDuration;

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setRunning(false);
          soundEngine.playComplete();
          if (mode === 'focus') {
            onCompleteFocusSession(25);
            setMode('break');
            return BREAK_SECONDS;
          }
          setMode('focus');
          return FOCUS_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, mode, onCompleteFocusSession]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const radius = 78;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progressRatio);

  const handleTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = taskTitle.trim();
    if (!trimmed) return;
    soundEngine.playClick();
    onAddStudyTask(trimmed, subject);
    setTaskTitle('');
  };

  const subjectLabel = (s: StudyTask['subject']) => {
    if (s === 'qudurat') return t.academics.subjectQudurat;
    if (s === 'tahsili') return t.academics.subjectTahsili;
    return t.academics.subjectGeneral;
  };

  return (
    <section aria-labelledby="academics-heading" className="space-y-6">
      <header>
        <h1
          id="academics-heading"
          className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--text-primary)]"
        >
          {t.academics.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.academics.subtitle}</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Minimalist Radial Pomodoro Timer */}
        <div className="lg:col-span-5 luxury-card rounded-2xl p-6 flex flex-col items-center justify-between gap-5">
          <div className="w-full flex items-center justify-between gap-2">
            <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
              {t.academics.timerTitle}
            </h2>
            <div className="inline-flex items-center p-1 rounded-lg bg-[var(--bg-surface-inner)] border border-[var(--border-hairline)]">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setRunning(false);
                  setMode('focus');
                  setSecondsLeft(FOCUS_SECONDS);
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  mode === 'focus'
                    ? 'bg-[#181512] text-[#F6F3EE] dark:bg-[#F3EFEA] dark:text-[#0D0B09]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {t.academics.focusMode}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setRunning(false);
                  setMode('break');
                  setSecondsLeft(BREAK_SECONDS);
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  mode === 'break'
                    ? 'bg-[#181512] text-[#F6F3EE] dark:bg-[#F3EFEA] dark:text-[#0D0B09]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {t.academics.breakMode}
              </button>
            </div>
          </div>

          <div className="relative w-48 h-48 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 180 180">
              <circle
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                stroke="var(--border-hairline)"
                strokeWidth="6"
              />
              <circle
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                stroke="var(--accent-champagne)"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-500 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-4xl font-semibold tabular-nums tracking-tight text-[var(--text-primary)]">
                {mins}:{secs}
              </span>
              <span className="text-xs text-[var(--text-secondary)] mt-1 tabular-nums">
                {t.academics.sessionsLogged}: {academics.pomodoroSessionsCompleted}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full justify-center">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setRunning((r) => !r);
              }}
              className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-[#181512] text-[#F6F3EE] hover:bg-[#2A2520] dark:bg-[#F3EFEA] dark:text-[#120F0C] text-xs font-semibold cursor-pointer dark:hover:bg-[#E5DFD7] transition-colors"
            >
              {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{running ? t.academics.pauseTimer : t.academics.startTimer}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setRunning(false);
                setSecondsLeft(mode === 'focus' ? FOCUS_SECONDS : BREAK_SECONDS);
              }}
              aria-label={t.academics.resetTimer}
              className="inline-flex items-center justify-center h-10 w-10 rounded-xl bg-[#F6F3EE] dark:bg-[#100D0B] border border-[#181512]/12 dark:border-[#F3EFEA]/10 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Qudurat & Tahsili Progress + Study Queue */}
        <div className="lg:col-span-7 space-y-5">
          <div className="luxury-card rounded-2xl p-6 space-y-4">
            <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
              {t.academics.tracksTitle}
            </h2>

            {[
              {
                field: 'quduratPercent' as const,
                label: t.academics.qudurat,
                value: academics.quduratPercent,
              },
              {
                field: 'tahsiliPercent' as const,
                label: t.academics.tahsili,
                value: academics.tahsiliPercent,
              },
            ].map((track) => (
              <div key={track.field} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-[var(--text-primary)]">{track.label}</span>
                  <span className="tabular-nums font-semibold text-[var(--accent-champagne)]">
                    {track.value}%
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#EAE4DA] dark:bg-[#100D0B] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent-champagne)] transition-all duration-300"
                    style={{ width: `${track.value}%` }}
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={track.value}
                  aria-label={track.label}
                  onChange={(e) => onUpdateTrack(track.field, Number(e.target.value))}
                  className="w-full accent-[var(--accent-champagne)] cursor-pointer"
                />
              </div>
            ))}
          </div>

          <div className="luxury-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                {t.academics.tasksTitle}
              </h2>
              <span className="text-xs tabular-nums text-[var(--text-secondary)]">
                {studyTasks.filter((item) => item.completed).length}/{studyTasks.length}
              </span>
            </div>

            <form onSubmit={handleTaskSubmit} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder={t.academics.taskPlaceholder}
                aria-label={t.academics.taskPlaceholder}
                className="flex-1 h-10 px-3.5 rounded-xl bg-[#F6F3EE] dark:bg-[#100D0B] border border-[#181512]/12 dark:border-[#F3EFEA]/10 text-sm text-[#181512] dark:text-[#F3EFEA] placeholder-[#6E675F] dark:placeholder-[#6E665F] focus:outline-none focus:border-[#B38F5B]/60 dark:focus:border-[#D8C3A5]/50"
              />
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value as StudyTask['subject'])}
                aria-label={t.academics.tracksTitle}
                className="h-10 px-3 rounded-xl bg-[#F6F3EE] dark:bg-[#100D0B] border border-[#181512]/12 dark:border-[#F3EFEA]/10 text-sm text-[#181512] dark:text-[#F3EFEA] focus:outline-none focus:border-[#B38F5B]/60 dark:focus:border-[#D8C3A5]/50"
              >
                <option value="qudurat">{t.academics.subjectQudurat}</option>
                <option value="tahsili">{t.academics.subjectTahsili}</option>
                <option value="general">{t.academics.subjectGeneral}</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-[#181512] text-[#F6F3EE] hover:bg-[#2A2520] dark:bg-[#F3EFEA] dark:text-[#120F0C] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer dark:hover:bg-[#E5DFD7] transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>{t.academics.addTask}</span>
              </button>
            </form>

            {studyTasks.length === 0 ? (
              <div className="py-8 text-center border border-dashed border-[var(--border-hairline)] rounded-xl">
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {t.academics.emptyTasks}
                </p>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  {t.academics.emptyTasksHint}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-hairline)]">
                {studyTasks.map((task) => (
                  <div key={task.id} className="py-3 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        if (!task.completed) soundEngine.playComplete();
                        else soundEngine.playClick();
                        onToggleStudyTask(task.id);
                      }}
                      className="flex items-center gap-3 text-start flex-1 min-w-0 cursor-pointer"
                    >
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 ${
                          task.completed
                            ? 'bg-[#10B981] border-[#10B981] text-white'
                            : 'border-[var(--border-hairline)]'
                        }`}
                      >
                        {task.completed && <Check className="w-3 h-3" />}
                      </span>
                      <div className="min-w-0">
                        <div
                          className={`text-sm truncate ${
                            task.completed
                              ? 'line-through text-[var(--text-secondary)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {task.title}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)]">
                          {subjectLabel(task.subject)}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onDeleteStudyTask(task.id);
                      }}
                      aria-label={`${t.common.delete} ${task.title}`}
                      className="p-2 text-[var(--text-secondary)] hover:text-red-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
