import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Plus, Trash2 } from 'lucide-react';
import type { Language, ProjectColumn, ProjectPriority, ProjectTask } from '../../types/nuhood';
import type { TranslationBundle } from '../../i18n/translations';
import { soundEngine } from '../../utils/soundEngine';

interface ProjectsViewProps {
  projects: ProjectTask[];
  language: Language;
  t: TranslationBundle;
  onAddProject: (title: string, description: string, priority: ProjectPriority) => void;
  onMoveProject: (id: string, column: ProjectColumn) => void;
  onDeleteProject: (id: string) => void;
}

const COLUMNS: ProjectColumn[] = ['todo', 'in-progress', 'done'];

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  projects,
  language,
  t,
  onAddProject,
  onMoveProject,
  onDeleteProject,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<ProjectPriority>('medium');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    soundEngine.playClick();
    onAddProject(trimmed, description.trim(), priority);
    setTitle('');
    setDescription('');
  };

  const priorityDotClass = (p: ProjectPriority) => {
    if (p === 'high') return 'bg-rose-400';
    if (p === 'medium') return 'bg-[var(--accent-champagne)]';
    return 'bg-[#10B981]';
  };

  return (
    <section aria-labelledby="projects-heading" className="space-y-6">
      <header>
        <h1
          id="projects-heading"
          className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--text-primary)]"
        >
          {t.projects.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.projects.subtitle}</p>
      </header>

      {/* Inline Project Creation Form */}
      <form
        onSubmit={handleSubmit}
        className="luxury-card rounded-2xl p-5 grid grid-cols-1 md:grid-cols-12 gap-3"
      >
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t.projects.titlePlaceholder}
          aria-label={t.projects.titlePlaceholder}
          className="md:col-span-4 h-10 px-3.5 rounded-xl bg-[#F6F3EE] dark:bg-[#100D0B] border border-[#181512]/12 dark:border-[#F3EFEA]/10 text-sm text-[#181512] dark:text-[#F3EFEA] placeholder-[#6E675F] dark:placeholder-[#6E665F] focus:outline-none focus:border-[#B38F5B]/60 dark:focus:border-[#D8C3A5]/50"
        />
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t.projects.descPlaceholder}
          aria-label={t.projects.descPlaceholder}
          className="md:col-span-4 h-10 px-3.5 rounded-xl bg-[#F6F3EE] dark:bg-[#100D0B] border border-[#181512]/12 dark:border-[#F3EFEA]/10 text-sm text-[#181512] dark:text-[#F3EFEA] placeholder-[#6E675F] dark:placeholder-[#6E665F] focus:outline-none focus:border-[#B38F5B]/60 dark:focus:border-[#D8C3A5]/50"
        />
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value as ProjectPriority)}
          aria-label={t.projects.priorityLabel}
          className="md:col-span-2 h-10 px-3 rounded-xl bg-[#F6F3EE] dark:bg-[#100D0B] border border-[#181512]/12 dark:border-[#F3EFEA]/10 text-sm text-[#181512] dark:text-[#F3EFEA] focus:outline-none focus:border-[#B38F5B]/60 dark:focus:border-[#D8C3A5]/50"
        >
          <option value="high">{t.projects.priorities.high}</option>
          <option value="medium">{t.projects.priorities.medium}</option>
          <option value="low">{t.projects.priorities.low}</option>
        </select>
        <button
          type="submit"
          className="md:col-span-2 h-10 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#181512] text-[#F6F3EE] hover:bg-[#2A2520] dark:bg-[#F3EFEA] dark:text-[#120F0C] text-xs font-semibold cursor-pointer dark:hover:bg-[#E5DFD7] transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>{t.common.add}</span>
        </button>
      </form>

      {/* Horizontal Kanban Board */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        {COLUMNS.map((col, colIndex) => {
          const colTasks = projects.filter((p) => p.column === col);
          return (
            <div
              key={col}
              className="luxury-card rounded-2xl p-4 space-y-3 min-h-[260px]"
            >
              <div className="flex items-center justify-between px-1 pb-2 border-b border-[var(--border-hairline)]">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.projects.columns[col]}
                </h2>
                <span className="text-xs font-medium tabular-nums text-[var(--text-secondary)]">
                  {colTasks.length}
                </span>
              </div>

              {colTasks.length === 0 ? (
                <div className="py-10 text-center text-xs text-[var(--text-secondary)]">
                  {t.projects.emptyColumn}
                </div>
              ) : (
                <div className="space-y-3">
                  {colTasks.map((task) => {
                    const prevCol = colIndex > 0 ? COLUMNS[colIndex - 1] : null;
                    const nextCol = colIndex < COLUMNS.length - 1 ? COLUMNS[colIndex + 1] : null;

                    return (
                      <article
                        key={task.id}
                        className="luxury-inner rounded-xl p-4 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-[var(--text-primary)] leading-snug">
                            {task.title}
                          </h3>
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              onDeleteProject(task.id);
                            }}
                            aria-label={`${t.common.delete} ${task.title}`}
                            className="text-[var(--text-secondary)] hover:text-red-400 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {task.description && (
                          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                            {task.description}
                          </p>
                        )}

                        <div className="pt-1 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                            <span
                              className={`w-2 h-2 rounded-full ${priorityDotClass(task.priority)}`}
                            />
                            <span>{t.projects.priorities[task.priority]}</span>
                          </div>

                          <div className="flex items-center gap-1">
                            {prevCol && (
                              <button
                                type="button"
                                onClick={() => {
                                  soundEngine.playClick();
                                  onMoveProject(task.id, prevCol);
                                }}
                                aria-label={t.projects.moveBack}
                                className="p-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                              >
                                {language === 'ar' ? (
                                  <ArrowRight className="w-3.5 h-3.5" />
                                ) : (
                                  <ArrowLeft className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                            {nextCol && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (nextCol === 'done') soundEngine.playComplete();
                                  else soundEngine.playClick();
                                  onMoveProject(task.id, nextCol);
                                }}
                                aria-label={t.projects.moveForward}
                                className="p-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--accent-champagne)] cursor-pointer"
                              >
                                {language === 'ar' ? (
                                  <ArrowLeft className="w-3.5 h-3.5" />
                                ) : (
                                  <ArrowRight className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
