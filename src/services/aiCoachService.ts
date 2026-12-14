import type {
  CoachMessage,
  Language,
  NuhoodStore,
  ScheduledNotificationCategory,
} from '../types/nuhood';
import { computeDailyOverviewMetrics, getFitnessSplitDay, getTodayIsoDate } from '../utils/metrics';

export interface CoachContextSnapshot {
  date: string;
  language: Language;
  overview: ReturnType<typeof computeDailyOverviewMetrics>;
  academics: NuhoodStore['academics'];
  fitnessSplitPhase: string;
  latestBodyWeightKg: number | null;
  recentWorkoutsCount: number;
  todayWaterCups: number;
  todaySleepHours: number;
  openProjects: number;
}

export function buildCoachContext(store: NuhoodStore): CoachContextSnapshot {
  const today = getTodayIsoDate();
  const overview = computeDailyOverviewMetrics(store, today);
  const split = getFitnessSplitDay(store.preferences.fitnessCycleStartDate, today);
  const latestWeight =
    store.bodyWeights.length > 0
      ? store.bodyWeights[store.bodyWeights.length - 1].weightKg
      : null;
  const wellness = store.wellnessLogs[today];

  return {
    date: today,
    language: store.preferences.language,
    overview,
    academics: store.academics,
    fitnessSplitPhase: split.phase,
    latestBodyWeightKg: latestWeight,
    recentWorkoutsCount: store.workouts.length,
    todayWaterCups: wellness?.waterCups ?? 0,
    todaySleepHours: wellness?.sleepHours ?? 0,
    openProjects: store.projects.filter((p) => p.column !== 'done').length,
  };
}

export async function askAiCoach(
  prompt: string,
  history: CoachMessage[],
  store: NuhoodStore
): Promise<string> {
  const context = buildCoachContext(store);
  let savedApiKey = '';
  try {
    savedApiKey =
      typeof window !== 'undefined'
        ? window.localStorage.getItem('nuhood_gemini_api_key') ?? ''
        : '';
  } catch {
    savedApiKey = '';
  }
  const apiKey =
    savedApiKey ||
    import.meta.env.VITE_GEMINI_API_KEY ||
    '';

  if (!apiKey) {
    throw new Error(
      context.language === 'ar'
        ? 'مفتاح Gemini API غير مضاف في إعدادات التطبيق.'
        : 'Gemini API key is missing in app configuration.'
    );
  }

  const systemPrompt =
    context.language === 'ar'
      ? `أنت المساعد الشخصي الذكي داخل تطبيق "نُهوض" لإدارة الحياة. أجب بأسلوب عملي، مشجع، ومختصر باللغة العربية بناءً على بيانات المستخدم الحية التالية:\n${JSON.stringify(context)}`
      : `You are the personal AI Coach inside the "Nuhood" Life OS app. Give practical, motivating, and concise advice based on the user's live metrics:\n${JSON.stringify(context)}`;

  const contents = [
    ...history.slice(-10).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
    {
      role: 'user',
      parts: [{ text: prompt }],
    },
  ];

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
      }),
    }
  );

  const data = await response.json();
  const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!response.ok || !reply) {
    throw new Error(data?.error?.message || 'Failed to get response from Gemini AI Coach');
  }

  return reply.trim();
}

export async function generateNotificationMessage(
  category: ScheduledNotificationCategory,
  store: NuhoodStore
): Promise<string> {
  const isArabic = store.preferences.language === 'ar';
  const previousMessageKey = `nuhood_notification_last_ai_message_${category}`;
  let previousMessage = '';
  try {
    previousMessage =
      typeof window !== 'undefined'
        ? window.localStorage.getItem(previousMessageKey) ?? ''
        : '';
  } catch {
    previousMessage = '';
  }
  const categoryLabel: Record<ScheduledNotificationCategory, string> = isArabic
    ? {
        worship: 'العبادات وتذكير صلاة العصر',
        academics: 'الدراسة والتركيز',
        fitness: 'النادي والصحة',
        routine: 'الروتين والعادات',
        projects: 'المشاريع والإنجاز',
        motivation: 'رسالة تحفيزية عامة',
      }
    : {
        worship: 'worship and the Asr prayer reminder',
        academics: 'study and focus',
        fitness: 'fitness and health',
        routine: 'daily routines and habits',
        projects: 'projects and progress',
        motivation: 'general motivation',
      };
  const prompt = isArabic
    ? `اكتب إشعاراً قصيراً جداً ومشجعاً (جملة واحدة) عن ${categoryLabel[category]}. اجعله جديداً وغير مكرر، لطيفاً وغير ضاغط، ومن دون ادعاء معرفة وقت الصلاة الفعلي. لا تكرر أو تعِد صياغة هذه الرسالة السابقة: ${previousMessage || 'لا توجد رسالة سابقة'}.`
    : `Write one very short, encouraging notification about ${categoryLabel[category]}. Make it fresh, non-repetitive, kind, and avoid claiming to know the actual prayer time. Do not repeat or rephrase this previous message: ${previousMessage || 'No previous message'}.`;

  const message = (await askAiCoach(prompt, [], store)).trim();
  if (
    previousMessage &&
    previousMessage.localeCompare(message, undefined, { sensitivity: 'accent' }) === 0
  ) {
    throw new Error('The model repeated the previous notification.');
  }
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(previousMessageKey, message);
    }
  } catch {
    // Notification delivery does not depend on caching the previous AI message.
  }
  return message;
}