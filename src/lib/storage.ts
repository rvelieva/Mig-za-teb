import {
  ClassKind,
  DailyReward,
  DailySpark,
  DayPhoto,
  DayWrap,
  EnergyLevel,
  Habit,
  HabitLog,
  MonthlyAchievementReport,
  NotebookTheme,
  PomodoroMode,
  ProgressState,
  RecurringClass,
  StickyNote,
  StickyTone,
  Task,
  WheelIdea,
} from '../types';

export function getTodayKey(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatBulgarianDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('bg-BG', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

export function formatShortDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('bg-BG', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatTimeSlot(hour: number, minute = 0): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

// 1 = Monday .. 7 = Sunday
export function getWeekdayNumber(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const day = dt.getDay();
  return day === 0 ? 7 : day;
}

export function daysUntilDate(targetDateKey: string, fromDateKey = getTodayKey()): number {
  const [ty, tm, td] = targetDateKey.split('-').map(Number);
  const [fy, fm, fd] = fromDateKey.split('-').map(Number);
  const target = new Date(ty, (tm || 1) - 1, td || 1);
  const from = new Date(fy, (fm || 1) - 1, fd || 1);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((target.getTime() - from.getTime()) / msPerDay);
}

export function shiftDateKey(baseDateKey: string, offsetDays: number): string {
  const [y, m, d] = baseDateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + offsetDays);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function getMonthKey(dateKey: string): string {
  return dateKey.slice(0, 7);
}

export function shiftMonthKey(monthKey: string, offsetMonths: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1 + offsetMonths, 1);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  return `${ny}-${nm}`;
}

export function formatBulgarianMonth(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, 1);
  return dt.toLocaleDateString('bg-BG', { month: 'long', year: 'numeric' });
}

export function isEndOfMonth(dateKey: string): boolean {
  const [y, m, d] = dateKey.split('-').map(Number);
  const lastDay = new Date(y, m || 1, 0).getDate();
  return d >= lastDay - 2;
}

export const WEEKDAY_FULL_BG: Record<number, string> = {
  1: 'Понеделник',
  2: 'Вторник',
  3: 'Сряда',
  4: 'Четвъртък',
  5: 'Петък',
  6: 'Събота',
  7: 'Неделя',
};

export const CLASS_KIND_LABELS: Record<ClassKind, string> = {
  lecture: 'Лекция',
  exercise: 'Упражнение',
  seminar: 'Семинар',
  other: 'Занятие',
};

export const STICKY_TONE_STYLES: Record<
  StickyTone,
  { label: string; bg: string; border: string; tape: string; swatch: string }
> = {
  butter: {
    label: 'Топло жълто',
    bg: 'bg-[#FCF4D9]',
    border: 'border-[#E6D39A]',
    tape: 'bg-[#EDE0B8]/80',
    swatch: '#F6E4A7',
  },
  sage: {
    label: 'Салвия',
    bg: 'bg-[#EAF1E9]',
    border: 'border-[#C5D6C2]',
    tape: 'bg-[#D6E3D3]/80',
    swatch: '#C9DFC6',
  },
  blush: {
    label: 'Прасковено',
    bg: 'bg-[#F8EAE6]',
    border: 'border-[#E3C7BF]',
    tape: 'bg-[#ECD3CC]/80',
    swatch: '#ECCDC4',
  },
  sand: {
    label: 'Пясъчно',
    bg: 'bg-[#F3EDE3]',
    border: 'border-[#DACDBB]',
    tape: 'bg-[#E5DACB]/80',
    swatch: '#DFD2C0',
  },
};

export const REWARD_SUGGESTIONS: string[] = [
  'Айс лате',
  '1 серия без вина',
  'Разходка с музика',
  'Любим десерт',
  'Дълга топла баня',
  'Четене за кеф',
];

export function createId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export const DEFAULT_HABITS: Habit[] = [
  { id: 'water', label: 'Вода', target: 8, unit: 'чаши' },
  { id: 'walk', label: 'Разходка', target: 1, unit: 'път' },
  { id: 'stretch', label: 'Разтягане', target: 2, unit: 'пъти' },
  { id: 'noscreen', label: 'Без екран преди сън', target: 1, unit: 'вечер' },
];

export const ENERGY_OPTIONS: Array<{
  id: EnergyLevel;
  label: string;
  hint: string;
  recommendedMode: PomodoroMode;
}> = [
  { id: 'sleepy', label: 'Сънлива', hint: 'Карай го леко — къси стъпки и повече въздух', recommendedMode: '15/3' },
  { id: 'coffee', label: 'На кафе', hint: 'Още се събуждаш, започни с нещо дребно', recommendedMode: '15/3' },
  { id: 'ok', label: 'Добре съм', hint: 'Спокойно и стабилно темпо за деня', recommendedMode: '25/5' },
  { id: 'zone', label: 'Вдъхновена', hint: 'Чудесен момент за по-дълбок фокус', recommendedMode: '50/10' },
];

export const POMODORO_MODES: Record<
  PomodoroMode,
  {
    focusMin: number;
    breakMin: number;
    label: string;
    shortLabel: string;
    summary: string;
    whenToUse: string;
  }
> = {
  '15/3': {
    focusMin: 15,
    breakMin: 3,
    label: 'Бърз 15/3',
    shortLabel: '15 мин / 3 мин',
    summary: '15 мин работа, после 3 мин кратка пауза.',
    whenToUse: 'Идеален, ако ти е трудно да започнеш или си уморена.',
  },
  '25/5': {
    focusMin: 25,
    breakMin: 5,
    label: 'Класика 25/5',
    shortLabel: '25 мин / 5 мин',
    summary: '25 мин фокус, после 5 мин почивка без телефон.',
    whenToUse: 'Универсален баланс за учене, преговор и задачи.',
  },
  '50/10': {
    focusMin: 50,
    breakMin: 10,
    label: 'Дълбок 50/10',
    shortLabel: '50 мин / 10 мин',
    summary: '50 мин плътно учене, после 10 мин реална почивка.',
    whenToUse: 'За проекти, есета и теми, в които не искаш да прекъсваш.',
  },
};

export const LEVEL_TIERS = [
  { name: 'Начало', minXp: 0 },
  { name: 'В ритъм', minXp: 120 },
  { name: 'Уверена', minXp: 300 },
  { name: 'С лекота', minXp: 580 },
  { name: 'Топ форма', minXp: 950 },
];

export function getLevelInfo(xp: number) {
  let current = LEVEL_TIERS[0];
  let next: (typeof LEVEL_TIERS)[number] | null = LEVEL_TIERS[1];
  for (let i = 0; i < LEVEL_TIERS.length; i++) {
    if (xp >= LEVEL_TIERS[i].minXp) {
      current = LEVEL_TIERS[i];
      next = LEVEL_TIERS[i + 1] ?? null;
    }
  }
  const progressPct = next
    ? Math.min(100, Math.round(((xp - current.minXp) / (next.minXp - current.minXp)) * 100))
    : 100;
  return { name: current.name, nextName: next?.name ?? null, nextXp: next?.minXp ?? null, progressPct };
}

export const PRIORITY_META: Record<
  Task['priority'],
  { label: string; shortLabel: string; colorClass: string; xp: number }
> = {
  top: { label: 'Приоритет', shortLabel: 'Приоритет', colorClass: 'text-[#9E4B4B]', xp: 40 },
  important: { label: 'Важно', shortLabel: 'Важно', colorClass: 'text-[#8F6023]', xp: 25 },
  optional: { label: 'Ако остане време', shortLabel: 'По-късно', colorClass: 'text-[#6B6056]', xp: 15 },
};

export const CATEGORY_LABELS: Record<Task['category'], string> = {
  study: 'Лекции и изпити',
  project: 'Кампании и проекти',
  personal: 'Лично',
  break: 'Почивка',
};

const KEYS = {
  tasks: 'migzateb_tasks_v1',
  sparks: 'migzateb_sparks_v1',
  photos: 'migzateb_photos_v1',
  habitLogs: 'migzateb_habit_logs_v1',
  progress: 'migzateb_progress_v1',
  wraps: 'migzateb_wraps_v1',
  energy: 'migzateb_energy_v1',
  pomodoroMode: 'migzateb_pomo_mode_v1',
  wheelIdeas: 'migzateb_wheel_ideas_v1',
  classes: 'migzateb_classes_v1',
  stickies: 'migzateb_stickies_v1',
  rewards: 'migzateb_rewards_v1',
  monthlyReports: 'migzateb_monthly_reports_v1',
  userName: 'migzateb_user_name_v1',
  notebookTheme: 'migzateb_notebook_theme_v1',
};

export const NOTEBOOK_THEMES: Array<{
  id: NotebookTheme;
  label: string;
  hint: string;
  deskColor: string;
  sheetColor: string;
  lineColor: string;
}> = [
  {
    id: 'cream',
    label: 'Топъл крем',
    hint: 'Класическа хартия',
    deskColor: '#FAF7F2',
    sheetColor: '#FFFDF8',
    lineColor: '#B0625C',
  },
  {
    id: 'peach',
    label: 'Нежна праскова',
    hint: 'Мек, топъл лист',
    deskColor: '#F6EBE6',
    sheetColor: '#FFFBF9',
    lineColor: '#B6665C',
  },
  {
    id: 'sage',
    label: 'Светла салвия',
    hint: 'Спокойно и свежо',
    deskColor: '#EBF0EA',
    sheetColor: '#FBFCF9',
    lineColor: '#668A6C',
  },
];

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJSON<T>(key: string, value: T): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn('localStorage write failed:', err);
    return false;
  }
}

export function loadTasks(): Task[] {
  return readJSON<Task[]>(KEYS.tasks, []);
}

export function saveTasks(tasks: Task[]) {
  writeJSON(KEYS.tasks, tasks);
}

export function loadDailySparks(): Record<string, DailySpark> {
  return readJSON<Record<string, DailySpark>>(KEYS.sparks, {});
}

export function saveDailySparks(sparks: Record<string, DailySpark>) {
  writeJSON(KEYS.sparks, sparks);
}

export function loadPhotos(): Record<string, DayPhoto> {
  return readJSON<Record<string, DayPhoto>>(KEYS.photos, {});
}

export function savePhotos(photos: Record<string, DayPhoto>): boolean {
  return writeJSON(KEYS.photos, photos);
}

export function loadHabitLogs(): Record<string, HabitLog> {
  return readJSON<Record<string, HabitLog>>(KEYS.habitLogs, {});
}

export function saveHabitLogs(logs: Record<string, HabitLog>) {
  writeJSON(KEYS.habitLogs, logs);
}

export function loadProgress(): ProgressState {
  const today = getTodayKey();
  const base: ProgressState = {
    xp: 0,
    streak: 0,
    lastActiveDate: null,
    focusSessionsToday: 0,
    focusMinutesToday: 0,
    focusDate: today,
  };
  const saved = readJSON<ProgressState>(KEYS.progress, base);
  if (saved.focusDate !== today) {
    return {
      ...saved,
      focusSessionsToday: 0,
      focusMinutesToday: 0,
      focusDate: today,
    };
  }
  return saved;
}

export function saveProgress(progress: ProgressState) {
  writeJSON(KEYS.progress, progress);
}

export function bumpStreak(progress: ProgressState): ProgressState {
  const today = getTodayKey();
  const yesterday = getTodayKey(-1);
  if (progress.lastActiveDate === today) return progress;
  const streak = progress.lastActiveDate === yesterday ? progress.streak + 1 : 1;
  return { ...progress, streak, lastActiveDate: today };
}

export function loadWraps(): Record<string, DayWrap> {
  return readJSON<Record<string, DayWrap>>(KEYS.wraps, {});
}

export function saveWraps(wraps: Record<string, DayWrap>): boolean {
  return writeJSON(KEYS.wraps, wraps);
}

export function loadEnergy(): EnergyLevel {
  return readJSON<EnergyLevel>(KEYS.energy, 'ok');
}

export function saveEnergy(energy: EnergyLevel) {
  writeJSON(KEYS.energy, energy);
}

export function loadPomodoroMode(): PomodoroMode {
  return readJSON<PomodoroMode>(KEYS.pomodoroMode, '25/5');
}

export function savePomodoroMode(mode: PomodoroMode) {
  writeJSON(KEYS.pomodoroMode, mode);
}

export function loadWheelIdeas(): WheelIdea[] {
  return readJSON<WheelIdea[]>(KEYS.wheelIdeas, []);
}

export function saveWheelIdeas(ideas: WheelIdea[]) {
  writeJSON(KEYS.wheelIdeas, ideas);
}

export function loadRecurringClasses(): RecurringClass[] {
  return readJSON<RecurringClass[]>(KEYS.classes, []);
}

export function saveRecurringClasses(classes: RecurringClass[]) {
  writeJSON(KEYS.classes, classes);
}

export function loadStickyNotes(): StickyNote[] {
  return readJSON<StickyNote[]>(KEYS.stickies, []);
}

export function saveStickyNotes(notes: StickyNote[]) {
  writeJSON(KEYS.stickies, notes);
}

export function loadDailyRewards(): Record<string, DailyReward> {
  return readJSON<Record<string, DailyReward>>(KEYS.rewards, {});
}

export function saveDailyRewards(rewards: Record<string, DailyReward>) {
  writeJSON(KEYS.rewards, rewards);
}

export function loadMonthlyReports(): Record<string, MonthlyAchievementReport> {
  return readJSON<Record<string, MonthlyAchievementReport>>(KEYS.monthlyReports, {});
}

export function saveMonthlyReports(reports: Record<string, MonthlyAchievementReport>) {
  writeJSON(KEYS.monthlyReports, reports);
}

export function loadUserName(): string {
  try {
    return (localStorage.getItem(KEYS.userName) || '').trim();
  } catch {
    return '';
  }
}

export function saveUserName(name: string) {
  try {
    localStorage.setItem(KEYS.userName, name.trim());
  } catch (err) {
    console.warn('localStorage write failed:', err);
  }
}

export function loadNotebookTheme(): NotebookTheme {
  const raw = readJSON<string>(KEYS.notebookTheme, 'cream');
  if (raw === 'peach' || raw === 'sage' || raw === 'cream') return raw;
  return 'cream';
}

export function saveNotebookTheme(theme: NotebookTheme) {
  writeJSON(KEYS.notebookTheme, theme);
}


