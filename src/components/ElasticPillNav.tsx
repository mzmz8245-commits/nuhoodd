import React, { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import {
  Activity,
  BookOpen,
  Bot,
  CheckCircle2,
  FolderKanban,
  LayoutGrid,
  MessageSquarePlus,
  MoonStar,
  Settings,
} from 'lucide-react';
import type { Language, ModuleId } from '../types/nuhood';
import {
  computePixelClipInset,
  formatPixelClipInset,
  getSlidePillPlan,
  type PixelClipInset,
} from '../utils/metrics';
import { soundEngine } from '../utils/soundEngine';

export const MODULE_ORDER: ModuleId[] = [
  'overview',
  'worship',
  'academics',
  'fitness',
  'habits',
  'projects',
  'ai-coach',
  'feedback',
  'settings',
];

export const MODULE_ICONS: Record<ModuleId, React.ComponentType<{ className?: string }>> = {
  overview: LayoutGrid,
  worship: MoonStar,
  academics: BookOpen,
  fitness: Activity,
  habits: CheckCircle2,
  projects: FolderKanban,
  'ai-coach': Bot,
  feedback: MessageSquarePlus,
  settings: Settings,
};

interface ElasticPillNavProps {
  activeModule: ModuleId;
  onSelect: (id: ModuleId) => void;
  labels: Record<ModuleId, string>;
  language: Language;
  badgeCount?: number;
}

export const ElasticPillNav: React.FC<ElasticPillNavProps> = ({
  activeModule,
  onSelect,
  labels,
  language,
  badgeCount = 0,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const btnRefs = useRef<Partial<Record<ModuleId, HTMLButtonElement | null>>>({});
  const overlayItemRefs = useRef<Partial<Record<ModuleId, HTMLSpanElement | null>>>({});
  const stateRef = useRef<PixelClipInset>({ l: 0, t: 0, r: 0, b: 0 });
  const initializedRef = useRef<boolean>(false);
  const prevLanguageRef = useRef<Language>(language);

  const syncOverlayWidths = useCallback(() => {
    for (const id of MODULE_ORDER) {
      const btn = btnRefs.current[id];
      const clone = overlayItemRefs.current[id];
      if (btn && clone) {
        const w = btn.getBoundingClientRect().width;
        clone.style.width = `${w}px`;
      }
    }
  }, []);

  const slidePill = useCallback(
    (targetId: ModuleId, immediate: boolean) => {
      const container = containerRef.current;
      const overlayEl = overlayRef.current;
      const targetBtn = btnRefs.current[targetId];
      if (!container || !overlayEl || !targetBtn) return;

      syncOverlayWidths();

      const containerRect = container.getBoundingClientRect();
      const targetRect = targetBtn.getBoundingClientRect();
      if (containerRect.width <= 0 || targetRect.width <= 0) return;

      const to = computePixelClipInset(containerRect, targetRect);

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const st = stateRef.current;
      gsap.killTweensOf(st);

      if (immediate || !initializedRef.current || prefersReduced) {
        st.l = to.l;
        st.t = to.t;
        st.r = to.r;
        st.b = to.b;
        gsap.set(overlayEl, { clipPath: formatPixelClipInset(st) });
        initializedRef.current = true;
        return;
      }

      const plan = getSlidePillPlan(st, to);
      const paint = () => gsap.set(overlayEl, { clipPath: formatPixelClipInset(st) });

      st.t = to.t;
      st.b = to.b;
      gsap.to(st, {
        [plan.lead]: to[plan.lead],
        duration: plan.leadDuration,
        ease: plan.leadEase,
        onUpdate: paint,
      });
      gsap.to(st, {
        [plan.trail]: to[plan.trail],
        duration: plan.trailDuration,
        ease: plan.trailEase,
        onUpdate: paint,
      });
    },
    [syncOverlayWidths]
  );

  useLayoutEffect(() => {
    const languageChanged = prevLanguageRef.current !== language;
    prevLanguageRef.current = language;

    const targetBtn = btnRefs.current[activeModule];
    if (targetBtn) {
      targetBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }

    if (languageChanged) {
      const rafId = window.requestAnimationFrame(() => {
        slidePill(activeModule, true);
      });
      return () => window.cancelAnimationFrame(rafId);
    }

    slidePill(activeModule, false);
  }, [activeModule, language, slidePill]);

  useEffect(() => {
    const handleResize = () => {
      slidePill(activeModule, true);
    };
    window.addEventListener('resize', handleResize);
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    if (observer && containerRef.current) observer.observe(containerRef.current);
    return () => {
      window.removeEventListener('resize', handleResize);
      observer?.disconnect();
    };
  }, [activeModule, slidePill]);

  const handleTabClick = (id: ModuleId) => {
    if (id !== activeModule) {
      soundEngine.playTabSwitch();
      onSelect(id);
    }
  };

  return (
    <nav
      aria-label={language === 'ar' ? 'التنقل الرئيسي' : 'Primary Navigation'}
      className="main-nav-container flex justify-center"
    >
      <div className="nav-glass relative inline-flex items-center p-1 rounded-2xl overflow-x-auto max-w-full no-scrollbar">
        <div ref={containerRef} className="relative inline-flex items-center min-w-max">
          {/* Layer 1: Base Layer */}
          {MODULE_ORDER.map((id) => {
            const Icon = MODULE_ICONS[id];
            const isActive = activeModule === id;
            return (
              <button
                key={id}
                ref={(el) => {
                  btnRefs.current[id] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={
                  id === 'feedback' && badgeCount > 0
                    ? `${labels[id]} (${badgeCount})`
                    : labels[id]
                }
                onClick={() => handleTabClick(id)}
                className="nav-pill-button shrink-0 whitespace-nowrap px-3.5 py-2 text-xs sm:text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#5df0a8]"
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{labels[id]}</span>
                {id === 'feedback' && badgeCount > 0 && (
                  <span className="inline-flex min-w-4 h-4 items-center justify-center rounded-full bg-[#5df0a8] px-1 text-[10px] font-bold text-[#031811]">
                    {badgeCount > 9 ? '9+' : badgeCount}
                  </span>
                )}
              </button>
            );
          })}

          {/* Layer 2: Clipped active mint-green pill overlay */}
          <div
            ref={overlayRef}
            aria-hidden="true"
            className="active-nav-pill pointer-events-none absolute inset-0 flex items-center rounded-xl"
            style={{ clipPath: 'inset(0px 100% 0px 0px round 12px)' }}
          >
            {MODULE_ORDER.map((id) => {
              const Icon = MODULE_ICONS[id];
              return (
                <span
                  key={id}
                  ref={(el) => {
                    overlayItemRefs.current[id] = el;
                  }}
                  className="shrink-0 whitespace-nowrap px-3.5 py-2 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2"
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{labels[id]}</span>
                  {id === 'feedback' && badgeCount > 0 && (
                    <span className="inline-flex min-w-4 h-4 items-center justify-center rounded-full bg-[#031811]/15 px-1 text-[10px] font-bold text-[#031811]">
                      {badgeCount > 9 ? '9+' : badgeCount}
                    </span>
                  )}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
};
