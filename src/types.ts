export type ViewTab = 'today' | 'timeline' | 'schedule' | 'plan' | 'focus' | 'ideas' | 'achievements';

export type TaskPriority = 'top' | 'important' | 'optional';

export type TaskCategory = 'study' | 'personal' | 'project' | 'break';

export type EnergyLevel = 'sleepy' | 'coffee' | 'ok' | 'zone';

export type PomodoroMode = '15/3' | '25/5' | '50/10';

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  category: TaskCategory;
  priority: TaskPriority;
  durationMinutes: number;
  pomodoroCount: number;
  startHour: number | null; // 6..23
  startMinute: number; // 0 or 30
  note?: string;
  done: boolean;
  subtasks: Subtask[];
  calendarEventId?: string;
  calendarHtmlLink?: string;
  createdAt: number;
}

export interface DailySpark {
  date: string;
  quote: string;
  quoteAuthor: string;
  fortune: string;
  miniIdea: string;
  revealed: boolean;
}

export interface DayPhoto {
  date: string;
  dataUrl: string;
  caption: string;
  createdAt: number;
}

export interface Habit {
  id: string;
  label: string;
  target: number;
  unit: string;
}

export interface HabitLog {
  date: string;
  counts: Record<string, number>;
}

export interface ProgressState {
  xp: number;
  streak: number;
  lastActiveDate: string | null;
  focusSessionsToday: number;
  focusMinutesToday: number;
  focusDate: string;
}

export interface DayWrap {
  date: string;
  completedCount: number;
  totalCount: number;
  focusMinutes: number;
  habitsDone: number;
  goodMoment: string;
  aiComment: string;
  photoDataUrl?: string;
  photoCaption?: string;
  savedAt: number;
}

export interface WheelIdea {
  shortLabel: string;
  title: string;
  description: string;
  durationMinutes: number;
}

export interface ChatAction {
  type: 'start_focus' | 'add_break' | 'add_task' | 'open_ideas';
  label: string;
  payloadTitle?: string;
  durationMinutes?: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  actions?: ChatAction[];
  timestamp: number;
}

export interface CalendarEventItem {
  id: string;
  title: string;
  startIso: string;
  endIso: string;
  startHour: number;
  startMinute: number;
  durationMinutes: number;
  htmlLink?: string;
  isAllDay?: boolean;
}

export interface AIPlannedTask {
  title: string;
  category: TaskCategory;
  priority: TaskPriority;
  durationMinutes: number;
  pomodoroCount: number;
  startHour: number;
  startMinute: number;
  note: string;
}

export type ClassKind = 'lecture' | 'exercise' | 'seminar' | 'other';

export interface RecurringClass {
  id: string;
  title: string;
  weekday: number; // 1 = Monday .. 7 = Sunday
  startHour: number; // 7..22
  startMinute: number; // 0 | 30
  durationMinutes: number;
  kind: ClassKind;
  room?: string;
}

export type StickyTone = 'butter' | 'sage' | 'blush' | 'sand';

export interface StickyNote {
  id: string;
  title: string;
  dueDate: string; // YYYY-MM-DD
  tone: StickyTone;
  note?: string;
  brokenDownAt?: number;
  createdAt: number;
}

export interface DailyReward {
  date: string; // YYYY-MM-DD
  label: string;
  claimed: boolean;
  claimedAt?: number;
}

export interface MonthlyAchievementReport {
  monthKey: string; // YYYY-MM
  headline: string;
  summary: string;
  highlights: string[];
  strengths: string[];
  categoryInsight: string;
  gentleAdvice: string;
  completedCount: number;
  totalCount: number;
  totalMinutes: number;
  analyzedAt: number;
}

export type NotebookTheme = 'cream' | 'peach' | 'sage';



