import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type {
  FeedbackNotification,
  NotificationCategory,
  NuhoodStore,
  ScheduledNotificationCategory,
} from '../types/nuhood';
import { generateNotificationMessage } from './aiCoachService';

const NOTIFICATION_CENTER_KEY = 'nuhood_feedback_pending_notifications_v1';
const FALLBACK_INDEX_PREFIX = 'nuhood_notification_fallback_index_';
const FIRST_NATIVE_NOTIFICATION_ID = 90_000_000;
const LAST_NATIVE_NOTIFICATION_ID = 90_999_999;
let nextNativeNotificationId = FIRST_NATIVE_NOTIFICATION_ID;

function getNextNativeNotificationId(): number {
  const id = nextNativeNotificationId;
  nextNativeNotificationId += 1;
  if (nextNativeNotificationId > LAST_NATIVE_NOTIFICATION_ID) {
    nextNativeNotificationId = FIRST_NATIVE_NOTIFICATION_ID;
  }
  return id;
}

const FALLBACK_MESSAGES: Record<
  ScheduledNotificationCategory,
  { ar: string[]; en: string[] }
> = {
  worship: {
    ar: [
      'حان وقت وقفة هادئة مع صلاتك؛ تحقّق من دخول وقت العصر حسب تقويمك.',
      'امنح الصلاة حقها من السكينة، واضبط وقت العصر وفق موقعك.',
      'تذكير لطيف: راجع وقت العصر المحلي وخذ استراحة للعبادة.',
    ],
    en: [
      'Take a calm moment for prayer; check your local Asr time.',
      'Give prayer a peaceful moment and confirm Asr for your location.',
      'A gentle reminder to check your local Asr time and pause for worship.',
    ],
  },
  academics: {
    ar: [
      'ابدأ بخطوة دراسية صغيرة الآن؛ جلسة تركيز واحدة تصنع فرقاً.',
      'اختر مهمة واحدة وأنجزها بهدوء قبل الانتقال إلى غيرها.',
      'وقت مناسب لمراجعة هدفك الدراسي وتقسيمه إلى خطوة واضحة.',
    ],
    en: [
      'Start with one small study step; a focused session can make a difference.',
      'Choose one task and finish it calmly before moving to the next.',
      'Take a moment to turn your study goal into one clear action.',
    ],
  },
  fitness: {
    ar: [
      'حافظ على نشاطك اليوم بما يناسب طاقتك، ولو بمشي قصير.',
      'خطوة صحية بسيطة اليوم تدعم استمراريتك غداً.',
      'تفقّد خطتك الرياضية واختر حركة مناسبة لوقتك.',
    ],
    en: [
      'Keep moving in a way that suits your energy, even with a short walk.',
      'One small healthy step today supports consistency tomorrow.',
      'Check your training plan and choose a movement that fits your day.',
    ],
  },
  routine: {
    ar: [
      'راجع روتينك اليومي واختر عادة واحدة تحب الالتزام بها.',
      'رتّب خطوتك التالية؛ البساطة تساعدك على الاستمرار.',
      'خذ دقيقة لتجديد تركيزك والعودة إلى روتينك بهدوء.',
    ],
    en: [
      'Review your routine and choose one habit you want to keep today.',
      'Set up your next step; simplicity makes consistency easier.',
      'Take a minute to reset and return to your routine calmly.',
    ],
  },
  projects: {
    ar: [
      'اختر أصغر خطوة تالية في أحد مشاريعك وابدأ بها.',
      'تقدّم المشروع يبدأ بمهمة واضحة؛ حدّد خطوتك القادمة.',
      'راجع مشاريعك وأنجز جزءاً صغيراً مما يهمك اليوم.',
    ],
    en: [
      'Choose the smallest next step in a project and get started.',
      'Project progress starts with a clear task; decide your next move.',
      'Review your projects and make a little progress on what matters.',
    ],
  },
  motivation: {
    ar: [
      'التقدم الهادئ ما زال تقدماً؛ واصل بما تستطيع اليوم.',
      'لا يلزم أن تنجز كل شيء الآن؛ خطوة واحدة كافية للبداية.',
      'امنح نفسك فرصة جديدة، وابدأ من النقطة التي أنت فيها.',
    ],
    en: [
      'Steady progress is still progress; do what you can today.',
      'You do not have to do everything now; one step is enough to begin.',
      'Give yourself a fresh start and begin where you are.',
    ],
  },
};

function isNotificationCategory(value: unknown): value is NotificationCategory {
  return (
    value === 'worship' ||
    value === 'academics' ||
    value === 'fitness' ||
    value === 'routine' ||
    value === 'projects' ||
    value === 'motivation' ||
    value === 'feedback'
  );
}

function isStoredNotification(
  value: unknown
): value is {
  id: string;
  category?: unknown;
  title: string;
  body: string;
  createdAt: string;
} {
  if (!value || typeof value !== 'object') return false;
  return (
    'id' in value &&
    typeof value.id === 'string' &&
    'title' in value &&
    typeof value.title === 'string' &&
    'body' in value &&
    typeof value.body === 'string' &&
    'createdAt' in value &&
    typeof value.createdAt === 'string'
  );
}

export function readNotificationCenter(): FeedbackNotification[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(NOTIFICATION_CENTER_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item): FeedbackNotification[] => {
      if (!isStoredNotification(item)) return [];
      return [
        {
          id: item.id,
          category: isNotificationCategory(item.category) ? item.category : 'feedback',
          title: item.title,
          body: item.body,
          createdAt: item.createdAt,
        },
      ];
    });
  } catch {
    return [];
  }
}

export function saveNotificationCenter(notifications: FeedbackNotification[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      NOTIFICATION_CENTER_KEY,
      JSON.stringify(notifications.slice(-50))
    );
  } catch {
    // Keep the notification center available for the current session.
  }
}

export async function showSystemNotification(
  title: string,
  body: string,
  tag: string,
  sound = true
): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    if (!Capacitor.isPluginAvailable('LocalNotifications')) return;
    const { display } = await LocalNotifications.checkPermissions();
    if (display !== 'granted') return;
    await LocalNotifications.schedule({
      notifications: [
        {
          id: getNextNativeNotificationId(),
          title,
          body,
          schedule: { at: new Date(Date.now() + 1_000) },
          sound: sound ? 'default' : undefined,
          foreground: true,
          threadIdentifier: tag,
          extra: { url: '/' },
        },
      ],
    });
    return;
  }
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  if ('serviceWorker' in navigator) {
    const registration = await navigator.serviceWorker.getRegistration('/');
    if (registration) {
      await registration.showNotification(title, {
        body,
        tag,
        silent: !sound,
        data: { url: '/' },
      });
      return;
    }
  }

  new Notification(title, { body, tag, silent: !sound });
}

export async function getScheduledNotificationText(
  category: ScheduledNotificationCategory,
  store: NuhoodStore
): Promise<{ text: string; source: 'ai' | 'fallback' }> {
  try {
    const text = await generateNotificationMessage(category, store);
    if (text.trim()) return { text: text.trim(), source: 'ai' };
  } catch {
    // The local message set is the intentional fallback when AI is unavailable.
  }

  const messages = FALLBACK_MESSAGES[category][store.preferences.language];
  const storageKey = `${FALLBACK_INDEX_PREFIX}${category}`;
  let index = 0;
  if (typeof window !== 'undefined') {
    try {
      const current = Number.parseInt(window.localStorage.getItem(storageKey) ?? '0', 10);
      if (Number.isFinite(current)) index = current;
      window.localStorage.setItem(storageKey, String(index + 1));
    } catch {
      index = Math.floor(Math.random() * messages.length);
    }
  }

  return {
    text: messages[((index % messages.length) + messages.length) % messages.length],
    source: 'fallback',
  };
}
