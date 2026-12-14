export type Language = 'ar' | 'en';
export type ThemeMode = 'dark' | 'light';

export type ModuleId =
  | 'overview'
  | 'worship'
  | 'academics'
  | 'fitness'
  | 'habits'
  | 'projects'
  | 'ai-coach'
  | 'feedback'
  | 'settings';

export type PrayerName = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface DailyWorshipLog {
  date: string; // YYYY-MM-DD
  prayers: Record<PrayerName, boolean>;
  morningAthkar: boolean;
  eveningAthkar: boolean;
}

export interface AthkarCustomItem {
  id: string;
  text: string;
  period: 'morning' | 'evening';
  completedDates: string[];
}

export interface StudyTask {
  id: string;
  title: string;
  subject: 'qudurat' | 'tahsili' | 'general';
  completed: boolean;
  minutesLogged: number;
  createdAt: string;
}

export interface AcademicProgress {
  quduratPercent: number;
  tahsiliPercent: number;
  pomodoroFocusMinutes: number;
  pomodoroSessionsCompleted: number;
}

export interface WorkoutSetEntry {
  id: string;
  date: string; // YYYY-MM-DD
  splitDay: 'push' | 'pull' | 'legs' | 'rest';
  exercise: string;
  sets: number;
  reps: number;
  weightKg: number;
}

export interface BodyWeightEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
}

export interface HabitItem {
  id: string;
  title: string;
  targetPerDay: number;
  unit: string;
  logsByDate: Record<string, number>;
}

export interface DailyWellnessLog {
  date: string; // YYYY-MM-DD
  waterCups: number;
  waterGoalCups: number;
  sleepHours: number;
}

export type ProjectColumn = 'todo' | 'in-progress' | 'done';
export type ProjectPriority = 'high' | 'medium' | 'low';

export interface ProjectTask {
  id: string;
  title: string;
  description: string;
  column: ProjectColumn;
  priority: ProjectPriority;
  createdAt: string;
}

export type FeedbackCategory = 'bug' | 'feature' | 'ui' | 'performance';
export type FeedbackStatus = 'Pending' | 'AI Building' | 'Testing' | 'Deployed';

export interface FeedbackItem {
  id: string;
  title: string;
  details: string;
  category: FeedbackCategory;
  status: FeedbackStatus;
  createdAt: string;
  updatedAt?: string;
}

export type FeedbackMessageSender = 'user' | 'ai' | 'system';

export interface FeedbackMessage {
  id: string;
  feedback_id: string;
  sender: FeedbackMessageSender;
  content: string;
  created_at: string;
}

export interface FeedbackNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  createdAt: string;
}

export type ScheduledNotificationCategory =
  | 'worship'
  | 'academics'
  | 'fitness'
  | 'routine'
  | 'projects'
  | 'motivation';

export type NotificationCategory = ScheduledNotificationCategory | 'feedback';

export interface NotificationPreferences {
  enabled: boolean;
  browserEnabled: boolean;
  soundEnabled: boolean;
  categories: Record<NotificationCategory, boolean>;
  times: Record<ScheduledNotificationCategory, string>;
}

export interface CoachMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface AppPreferences {
  language: Language;
  theme: ThemeMode;
  muted: boolean;
  fitnessCycleStartDate: string; // YYYY-MM-DD
  notifications: NotificationPreferences;
}

export interface NuhoodStore {
  preferences: AppPreferences;
  worshipLogs: Record<string, DailyWorshipLog>;
  customAthkar: AthkarCustomItem[];
  studyTasks: StudyTask[];
  academics: AcademicProgress;
  workouts: WorkoutSetEntry[];
  bodyWeights: BodyWeightEntry[];
  habits: HabitItem[];
  wellnessLogs: Record<string, DailyWellnessLog>;
  projects: ProjectTask[];
  feedbacks: FeedbackItem[];
  coachMessages: CoachMessage[];
}
