import React, { useEffect, useState } from 'react';
import { Bell, BellOff, Check, Languages, Moon, Sun, Volume2, VolumeX, X } from 'lucide-react';
import type {
  FeedbackNotification,
  Language,
  NotificationPreferences,
  ScheduledNotificationCategory,
  ThemeMode,
} from '../../types/nuhood';
import type { TranslationBundle } from '../../i18n/translations';
import type { NativeScheduledReminder } from '../../services/nativeNotificationService';
import {
  configureExternalPushSubscription,
  getNotificationPermissionStatus,
  isNativeCapacitorApp,
  isNativeLocalNotificationsAvailable,
  registerNotificationServiceWorker,
  requestNotificationPermission,
  type ExternalPushStatus,
} from '../../services/pushNotificationService';

type PermissionViewStatus =
  | 'idle'
  | 'requesting'
  | 'enabled'
  | 'denied'
  | 'unsupported'
  | 'not-configured'
  | 'storage-unavailable'
  | 'error';

interface SettingsViewProps {
  t: TranslationBundle;
  language: Language;
  theme: ThemeMode;
  muted: boolean;
  notifications: NotificationPreferences;
  notificationCenter: FeedbackNotification[];
  nativePendingReminders: NativeScheduledReminder[];
  syncingNativeReminders: boolean;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onToggleMute: () => void;
  onNotificationsChange: (preferences: NotificationPreferences) => void;
  onDismissNotification: (id: string) => void;
  onDismissAllNotifications: () => void;
}

function getInitialPermissionStatus(): PermissionViewStatus {
  if (isNativeCapacitorApp()) return 'idle';
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'enabled';
  if (Notification.permission === 'denied') return 'denied';
  return 'idle';
}

function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
  );
}

function isHomeScreenApp(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return Boolean(nav.standalone || window.matchMedia('(display-mode: standalone)').matches);
}

function permissionStatusText(
  status: PermissionViewStatus,
  settings: TranslationBundle['settings']
): string {
  switch (status) {
    case 'enabled':
      return settings.statusEnabled;
    case 'denied':
      return settings.statusDenied;
    case 'unsupported':
      return settings.statusUnsupported;
    case 'not-configured':
      return settings.statusNotConfigured;
    case 'storage-unavailable':
      return settings.statusStorageUnavailable;
    case 'error':
      return settings.statusError;
    default:
      return settings.internalNotice;
  }
}

function pushStatusToView(status: ExternalPushStatus): PermissionViewStatus {
  if (status === 'ready') return 'enabled';
  if (status === 'unsupported') return 'unsupported';
  if (status === 'storage-unavailable') return 'storage-unavailable';
  return 'not-configured';
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  t,
  language,
  theme,
  muted,
  notifications,
  notificationCenter,
  nativePendingReminders,
  syncingNativeReminders,
  onToggleLanguage,
  onToggleTheme,
  onToggleMute,
  onNotificationsChange,
  onDismissNotification,
  onDismissAllNotifications,
}) => {
  const [permissionStatus, setPermissionStatus] = useState<PermissionViewStatus>(
    getInitialPermissionStatus
  );
  const [configuringExternal, setConfiguringExternal] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [apiKeySaved, setApiKeySaved] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const settings = t.settings;
  const iosHomeScreenHint =
    isIOSDevice() && !isNativeCapacitorApp() && !isHomeScreenApp();

  useEffect(() => {
    try {
      setApiKey(window.localStorage.getItem('nuhood_gemini_api_key') ?? '');
    } catch {
      setApiKey('');
    }
  }, []);

  useEffect(() => {
    let active = true;
    void getNotificationPermissionStatus().then(
      (permission) => {
        if (!active) return;
        if (permission === 'granted') setPermissionStatus('enabled');
        else if (permission === 'denied') setPermissionStatus('denied');
        else if (permission === 'unsupported') setPermissionStatus('unsupported');
      },
      (error: unknown) => {
        if (!active) return;
        setPermissionStatus('error');
        setRequestError(error instanceof Error ? error.message : settings.statusError);
      }
    );
    return () => {
      active = false;
    };
  }, [settings.statusError]);

  const handleRequestNotificationPermission = async () => {
    setPermissionStatus('requesting');
    setRequestError(null);

    let permission;
    try {
      permission = await requestNotificationPermission();
    } catch (error) {
      setPermissionStatus('error');
      setRequestError(error instanceof Error ? error.message : settings.statusError);
      return;
    }

    if (permission === 'unsupported') {
      setPermissionStatus('unsupported');
      onNotificationsChange({ ...notifications, browserEnabled: false });
      return;
    }
    if (permission !== 'granted') {
      setPermissionStatus(permission === 'denied' ? 'denied' : 'idle');
      onNotificationsChange({ ...notifications, browserEnabled: false });
      return;
    }

    onNotificationsChange({ ...notifications, browserEnabled: true });
    if (isNativeCapacitorApp()) {
      setPermissionStatus('enabled');
      return;
    }

    void registerNotificationServiceWorker().catch((error: unknown) => {
      setRequestError(error instanceof Error ? error.message : settings.statusError);
    });

    if (iosHomeScreenHint) {
      setPermissionStatus('unsupported');
      return;
    }

    setPermissionStatus('enabled');
    setConfiguringExternal(true);
    try {
      const pushStatus = await configureExternalPushSubscription();
      setPermissionStatus(pushStatusToView(pushStatus));
    } catch (error) {
      setPermissionStatus('error');
      setRequestError(error instanceof Error ? error.message : settings.statusError);
    } finally {
      setConfiguringExternal(false);
    }
  };

  const toggleNotificationCategory = (
    category: keyof NotificationPreferences['categories'],
    checked: boolean
  ) => {
    onNotificationsChange({
      ...notifications,
      categories: {
        ...notifications.categories,
        [category]: checked,
      },
    });
  };

  const updateReminderTime = (category: ScheduledNotificationCategory, time: string) => {
    onNotificationsChange({
      ...notifications,
      times: {
        ...notifications.times,
        [category]: time,
      },
    });
  };

  const handleSaveApiKey = () => {
    try {
      if (apiKey.trim()) {
        window.localStorage.setItem('nuhood_gemini_api_key', apiKey.trim());
      } else {
        window.localStorage.removeItem('nuhood_gemini_api_key');
      }
      setApiKeySaved(true);
      setRequestError(null);
    } catch (error) {
      setApiKeySaved(false);
      setRequestError(error instanceof Error ? error.message : settings.statusError);
    }
  };

  const permissionLabel =
    permissionStatus === 'requesting'
      ? settings.requestingPermission
      : configuringExternal
        ? settings.configuringExternal
      : permissionStatusText(permissionStatus, settings);

  return (
    <section aria-labelledby="settings-heading" className="space-y-6">
      <header>
        <h1
          id="settings-heading"
          className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--text-primary)]"
        >
          {settings.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{settings.subtitle}</p>
      </header>

      {requestError && (
        <div
          role="alert"
          className="rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          {requestError}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="luxury-card space-y-4 rounded-2xl p-5 sm:p-6">
          <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
            {settings.appPreferences}
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={onToggleLanguage}
              className="secondary-action inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm"
            >
              <Languages className="h-4 w-4" />
              <span>{settings.language}: {language === 'ar' ? 'العربية' : 'English'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="secondary-action inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              <span>{settings.theme}: {theme === 'dark' ? t.header.themeDark : t.header.themeLight}</span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="secondary-action inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              <span>{settings.sound}: {muted ? t.header.soundMuted : t.header.soundOn}</span>
            </button>
          </div>
        </section>

        <section className="luxury-card space-y-4 rounded-2xl p-5 sm:p-6">
          <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
            {settings.aiSection}
          </h2>
          <label htmlFor="settings-gemini-key" className="block text-xs text-[var(--text-secondary)]">
            {settings.aiKeyLabel}
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="settings-gemini-key"
              type="password"
              autoComplete="off"
              value={apiKey}
              onChange={(event) => {
                setApiKey(event.target.value);
                setApiKeySaved(false);
              }}
              placeholder={settings.aiKeyPlaceholder}
              className="min-w-0 flex-1 rounded-xl border border-[var(--border-hairline)] bg-[rgba(8,12,26,0.55)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#5df0a8]/60"
            />
            <button
              type="button"
              onClick={handleSaveApiKey}
              className="primary-action inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold"
            >
              {apiKeySaved && <Check className="h-4 w-4" />}
              {settings.saveAiKey}
            </button>
          </div>
          {apiKeySaved && (
            <p role="status" className="text-xs text-[#9ef8cb]">{settings.aiKeySaved}</p>
          )}
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{settings.aiKeyHint}</p>
        </section>
      </div>

      <section className="luxury-card space-y-5 rounded-2xl p-5 sm:p-6">
        <div>
          <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
            {settings.notifications}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            {settings.internalNotice}
          </p>
        </div>

        <div className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-hairline)] p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            {permissionStatus === 'enabled' ? (
              <Bell className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-mint)]" />
            ) : (
              <BellOff className="mt-0.5 h-5 w-5 shrink-0 text-[var(--text-secondary)]" />
            )}
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                {settings.browserPermission}
              </h3>
              <p role="status" className="mt-1 text-xs text-[var(--text-secondary)]">
                {permissionLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleRequestNotificationPermission()}
            disabled={permissionStatus === 'requesting' || configuringExternal}
            className="primary-action inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold disabled:opacity-60"
          >
            <Bell className="h-4 w-4" />
            {permissionStatus === 'requesting'
              ? settings.requestingPermission
              : configuringExternal
                ? settings.configuringExternal
                : settings.enableSystemNotifications}
          </button>
        </div>

        {iosHomeScreenHint && (
          <p className="rounded-xl border border-[#5df0a8]/25 bg-[rgba(93,240,168,0.08)] px-4 py-3 text-xs leading-relaxed text-[var(--text-primary)]">
            {settings.iosHomeScreenHint}
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] px-4 py-3">
            <span className="text-sm text-[var(--text-primary)]">{settings.internalNotifications}</span>
            <input
              type="checkbox"
              checked={notifications.enabled}
              onChange={(event) =>
                onNotificationsChange({ ...notifications, enabled: event.target.checked })
              }
              aria-label={settings.internalNotifications}
              className="h-4 w-4 accent-[#5df0a8]"
            />
          </label>
          <label className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] px-4 py-3">
            <span className="text-sm text-[var(--text-primary)]">{settings.deviceNotifications}</span>
            <input
              type="checkbox"
              checked={notifications.browserEnabled}
              disabled={
                isNativeCapacitorApp()
                  ? !isNativeLocalNotificationsAvailable() || permissionStatus !== 'enabled'
                  : typeof window === 'undefined' ||
                    !('Notification' in window) ||
                    Notification.permission !== 'granted'
              }
              onChange={(event) =>
                onNotificationsChange({ ...notifications, browserEnabled: event.target.checked })
              }
              aria-label={settings.deviceNotifications}
              className="h-4 w-4 accent-[#5df0a8] disabled:opacity-50"
            />
          </label>
          <label className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] px-4 py-3">
            <span className="text-sm text-[var(--text-primary)]">{settings.notificationSound}</span>
            <input
              type="checkbox"
              checked={notifications.soundEnabled}
              onChange={(event) =>
                onNotificationsChange({ ...notifications, soundEnabled: event.target.checked })
              }
              aria-label={settings.notificationSound}
              className="h-4 w-4 accent-[#5df0a8]"
            />
          </label>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            {settings.categoryHeading}
          </h3>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {(Object.keys(settings.categoryLabels) as Array<keyof NotificationPreferences['categories']>).map(
              (category) => (
                <label
                  key={category}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] px-4 py-3"
                >
                  <span className="text-sm text-[var(--text-primary)]">
                    {settings.categoryLabels[category]}
                  </span>
                  <input
                    type="checkbox"
                    checked={notifications.categories[category]}
                    onChange={(event) =>
                      toggleNotificationCategory(category, event.target.checked)
                    }
                    aria-label={settings.categoryLabels[category]}
                    className="h-4 w-4 accent-[#5df0a8]"
                  />
                </label>
              )
            )}
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            {settings.scheduleHeading}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(Object.keys(settings.scheduleLabels) as ScheduledNotificationCategory[]).map(
              (category) => (
                <label
                  key={category}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] px-4 py-3"
                >
                  <span className="text-sm text-[var(--text-primary)]">
                    {settings.scheduleLabels[category]}
                  </span>
                  <input
                    type="time"
                    value={notifications.times[category]}
                    onChange={(event) => updateReminderTime(category, event.target.value)}
                    disabled={!notifications.categories[category] || !notifications.enabled}
                    aria-label={settings.scheduleLabels[category]}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[rgba(8,12,26,0.55)] px-2 py-1 text-sm text-[var(--text-primary)] disabled:opacity-50"
                  />
                </label>
              )
            )}
          </div>
          <p className="text-xs text-[var(--text-secondary)]">{settings.localScheduleHint}</p>
          {isNativeCapacitorApp() && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-xl border border-[var(--border-hairline)] px-4 py-3"
            >
              <p className="text-sm font-medium text-[var(--text-primary)]">
                {syncingNativeReminders
                  ? settings.scheduleSyncing
                  : settings.schedulePendingCount(nativePendingReminders.length)}
              </p>
              {nativePendingReminders.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {nativePendingReminders.map((reminder) => (
                    <li
                      key={reminder.id}
                      className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]"
                    >
                      <span>{reminder.title}</span>
                      <span dir="ltr">
                        {reminder.time ?? settings.scheduleTimeUnavailable}
                        {reminder.repeatsDaily ? ` · ${settings.scheduleRepeatsDaily}` : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </section>

      <section className="luxury-card space-y-4 rounded-2xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
            {settings.notificationCenter}
          </h2>
          {notificationCenter.length > 0 && (
            <button
              type="button"
              onClick={onDismissAllNotifications}
              className="secondary-action inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs"
            >
              <X className="h-3.5 w-3.5" />
              {settings.dismissAll}
            </button>
          )}
        </div>
        {notificationCenter.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[var(--border-hairline)] px-4 py-8 text-center text-sm text-[var(--text-secondary)]">
            {settings.noNotifications}
          </p>
        ) : (
          <div className="max-h-96 space-y-2 overflow-y-auto">
            {[...notificationCenter].reverse().map((notification) => (
              <article
                key={notification.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border-hairline)] p-3"
              >
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    {notification.title}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{notification.body}</p>
                  <time className="mt-2 block text-[10px] text-[var(--text-secondary)]">
                    {new Date(notification.createdAt).toLocaleString(language === 'ar' ? 'ar' : 'en')}
                  </time>
                </div>
                <button
                  type="button"
                  onClick={() => onDismissNotification(notification.id)}
                  aria-label={settings.dismissNotification}
                  className="shrink-0 rounded-lg p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </section>
  );
};
