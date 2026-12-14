import React from 'react';
import { Globe, Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import type { Language, ThemeMode } from '../types/nuhood';
import type { TranslationBundle } from '../i18n/translations';
import { soundEngine } from '../utils/soundEngine';

interface HeaderBarProps {
  language: Language;
  theme: ThemeMode;
  muted: boolean;
  t: TranslationBundle;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onToggleMute: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  language,
  theme,
  muted,
  t,
  onToggleLanguage,
  onToggleTheme,
  onToggleMute,
}) => {
  const todayFormatted = new Intl.DateTimeFormat(language === 'ar' ? 'ar-SA' : 'en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date());

  return (
    <header className="safe-area-header glass-surface w-full border-b border-[var(--border-hairline)] backdrop-blur-md">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-3">
        {/* Zone 1: Wordmark */}
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-editorial text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0">
            {t.brandName}
          </span>
        </div>

        {/* Zone 2: Quiet Date Context */}
        <div className="hidden sm:flex items-center gap-2 text-xs text-[var(--text-secondary)] whitespace-nowrap shrink-0 tabular-nums">
          <span>{todayFormatted}</span>
        </div>

        {/* Zone 3: Language, Theme, Sound */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onToggleLanguage();
            }}
            aria-label={language === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[#181512]/5 dark:hover:bg-[#F3EFEA]/5 border border-transparent hover:border-[var(--border-hairline)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 shrink-0" />
            <span>{t.header.langSwitch}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onToggleTheme();
            }}
            aria-label={theme === 'dark' ? t.header.themeLight : t.header.themeDark}
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[#181512]/5 dark:hover:bg-[#F3EFEA]/5 border border-transparent hover:border-[var(--border-hairline)] transition-colors shrink-0 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? t.header.soundOn : t.header.soundMuted}
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[#181512]/5 dark:hover:bg-[#F3EFEA]/5 border border-transparent hover:border-[var(--border-hairline)] transition-colors shrink-0 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
};
