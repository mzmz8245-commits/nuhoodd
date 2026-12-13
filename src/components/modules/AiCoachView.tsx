import React, { useState } from 'react';
import { Bot, Send, Trash2 } from 'lucide-react';
import type { CoachMessage, NuhoodStore } from '../../types/nuhood';
import type { TranslationBundle } from '../../i18n/translations';
import { askAiCoach } from '../../services/aiCoachService';
import { soundEngine } from '../../utils/soundEngine';

interface AiCoachViewProps {
  store: NuhoodStore;
  t: TranslationBundle;
  onAppendMessages: (userMsg: CoachMessage, assistantMsg: CoachMessage) => void;
  onClearMessages: () => void;
}

export const AiCoachView: React.FC<AiCoachViewProps> = ({
  store,
  t,
  onAppendMessages,
  onClearMessages,
}) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendPrompt = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    soundEngine.playClick();
    setError(null);
    setLoading(true);
    setInput('');

    const userMsg: CoachMessage = {
      id: `msg_u_${Date.now()}`,
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    };

    try {
      const reply = await askAiCoach(trimmed, store.coachMessages, store);
      const assistantMsg: CoachMessage = {
        id: `msg_a_${Date.now()}`,
        role: 'assistant',
        content: reply,
        createdAt: new Date().toISOString(),
      };
      soundEngine.playComplete();
      onAppendMessages(userMsg, assistantMsg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI Coach');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendPrompt(input);
  };

  return (
    <section aria-labelledby="coach-heading" className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1
            id="coach-heading"
            className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--text-primary)]"
          >
            {t.aiCoach.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.aiCoach.subtitle}</p>
        </div>

        {store.coachMessages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClearMessages();
            }}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] self-start sm:self-auto cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t.aiCoach.clearChat}</span>
          </button>
        )}
      </header>

      <div className="luxury-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4 min-h-[480px]">
        <div className="text-xs text-[var(--text-secondary)] pb-3 border-b border-[var(--border-hairline)] flex items-center gap-2">
          <Bot className="w-4 h-4 text-[var(--accent-champagne)] shrink-0" />
          <span>{t.aiCoach.contextBanner}</span>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto max-h-[420px] pe-1">
          {store.coachMessages.length === 0 ? (
            <div className="py-10 text-center space-y-4">
              <div>
                <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                  {t.aiCoach.emptyTitle}
                </h2>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 max-w-md mx-auto">
                  {t.aiCoach.emptyHint}
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {t.aiCoach.suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => void sendPrompt(suggestion)}
                    className="px-3.5 py-2 rounded-xl bg-[var(--bg-surface-inner)] border border-[var(--border-hairline)] hover:border-[var(--accent-champagne)]/60 text-xs text-[var(--text-primary)] transition-colors cursor-pointer text-start"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            store.coachMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#181512] text-[#F6F3EE] dark:bg-[#F3EFEA] dark:text-[#0D0B09]'
                      : 'luxury-inner text-[var(--text-primary)]'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex justify-start">
              <div className="luxury-inner rounded-2xl px-4 py-3 text-xs text-[var(--text-secondary)]">
                {t.aiCoach.thinking}
              </div>
            </div>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl px-4 py-2.5 bg-red-500/10 border border-red-500/30 text-xs text-red-400"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex gap-2.5 pt-2 border-t border-[var(--border-hairline)]">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.aiCoach.inputPlaceholder}
            aria-label={t.aiCoach.inputPlaceholder}
            disabled={loading}
            className="flex-1 h-11 px-4 rounded-xl bg-[#F6F3EE] dark:bg-[#100D0B] border border-[#181512]/12 dark:border-[#F3EFEA]/10 text-sm text-[#181512] dark:text-[#F3EFEA] placeholder-[#6E675F] dark:placeholder-[#6E665F] focus:outline-none focus:border-[#B38F5B]/60 dark:focus:border-[#D8C3A5]/50"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[#181512] text-[#F6F3EE] hover:bg-[#2A2520] dark:bg-[#F3EFEA] dark:text-[#120F0C] text-xs font-semibold disabled:opacity-45 cursor-pointer dark:hover:bg-[#E5DFD7] transition-colors"
          >
            <Send className="w-4 h-4" />
            <span>{t.aiCoach.send}</span>
          </button>
        </form>
      </div>
    </section>
  );
};
