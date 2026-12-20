import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CalendarDays,
  Clock,
  CalendarRange,
  ListTodo,
  Timer,
  Compass,
  Award,
  Moon,
  MessageCircle,
  Calendar,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Palette,
  Menu,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  AIPlannedTask,
  CalendarEventItem,
  ChatAction,
  DailyReward,
  DailySpark,
  DayPhoto,
  DayWrap,
  EnergyLevel,
  MonthlyAchievementReport,
  NotebookTheme,
  PomodoroMode,
  ProgressState,
  RecurringClass,
  StickyNote,
  StickyTone,
  Task,
  TaskCategory,
  TaskPriority,
  ViewTab,
  WheelIdea,
} from './types';
import {
  ENERGY_OPTIONS,
  PRIORITY_META,
  bumpStreak,
  createId,
  daysUntilDate,
  formatBulgarianMonth,
  formatShortDate,
  getLevelInfo,
  getMonthKey,
  getTodayKey,
  getWeekdayNumber,
  isEndOfMonth,
  loadDailyRewards,
  loadDailySparks,
  loadEnergy,
  loadMonthlyReports,
  loadNotebookTheme,
  loadPhotos,
  loadPomodoroMode,
  loadProgress,
  loadRecurringClasses,
  loadStickyNotes,
  loadTasks,
  loadUserName,
  loadWheelIdeas,
  loadWraps,
  saveDailyRewards,
  saveDailySparks,
  saveEnergy,
  saveMonthlyReports,
  saveNotebookTheme,
  savePhotos,
  savePomodoroMode,
  saveProgress,
  saveRecurringClasses,
  saveStickyNotes,
  saveTasks,
  saveUserName,
  saveWheelIdeas,
  saveWraps,
  shiftDateKey,
  shiftMonthKey,
} from './lib/storage';
import {
  CalendarAuthError,
  connectGoogleCalendar,
  createCalendarEvent,
  disconnectGoogleCalendar,
  fetchTodayCalendarEvents,
  initCalendarAuth,
} from './lib/calendar';
import { TodayView } from './components/TodayView';
import { DailyTimelineView } from './components/DailyTimelineView';
import { PlanView } from './components/PlanView';
import { FocusView } from './components/FocusView';
import { IdeasView } from './components/IdeasView';
import { ChatDrawer } from './components/ChatDrawer';
import { EveningWrapModal } from './components/EveningWrapModal';
import { CalendarConfirmModal } from './components/CalendarConfirmModal';
import { ScheduleView } from './components/ScheduleView';
import { AchievementsView } from './components/AchievementsView';
import { PreferencesModal } from './components/PreferencesModal';

const NAV_ITEMS: Array<{
  id: ViewTab;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'today', label: 'Днес', mobileLabel: 'Днес', icon: CalendarDays },
  { id: 'timeline', label: 'График за деня', mobileLabel: 'График', icon: Clock },
  { id: 'schedule', label: 'Напред', mobileLabel: 'Напред', icon: CalendarRange },
  { id: 'plan', label: 'План', mobileLabel: 'План', icon: ListTodo },
  { id: 'focus', label: 'Фокус', mobileLabel: 'Фокус', icon: Timer },
  { id: 'ideas', label: 'Идеи', mobileLabel: 'Идеи', icon: Compass },
  { id: 'achievements', label: 'Постижения', mobileLabel: 'Успехи', icon: Award },
];

const VALID_TABS = new Set<ViewTab>(NAV_ITEMS.map((item) => item.id));

function getTabFromHash(): ViewTab {
  if (typeof window === 'undefined') return 'today';
  const raw = window.location.hash.replace(/^#/, '') as ViewTab;
  return VALID_TABS.has(raw) ? raw : 'today';
}

export default function App() {
  const [todayKey, setTodayKey] = useState(() => getTodayKey());
  const [activeTab, setActiveTabState] = useState<ViewTab>(() => getTabFromHash());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const setActiveTab = useCallback((tab: ViewTab) => {
    setActiveTabState(tab);
    setMobileMenuOpen(false);
    if (typeof window !== 'undefined' && window.location.hash !== `#${tab}`) {
      window.history.pushState(null, '', `#${tab}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setActiveTabState(getTabFromHash());
      setMobileMenuOpen(false);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      const current = getTodayKey();
      setTodayKey((prev) => (prev === current ? prev : current));
    }, 60000);
    return () => window.clearInterval(id);
  }, []);

  // Local-first state (no registration required)
  const [tasks, setTasks] = useState<Task[]>(() => loadTasks());
  const [sparks, setSparks] = useState<Record<string, DailySpark>>(() => loadDailySparks());
  const [photos, setPhotos] = useState<Record<string, DayPhoto>>(() => loadPhotos());
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress());
  const [wraps, setWraps] = useState<Record<string, DayWrap>>(() => loadWraps());
  const [energyLevel, setEnergyLevel] = useState<EnergyLevel>(() => loadEnergy());
  const [pomodoroMode, setPomodoroMode] = useState<PomodoroMode>(() => loadPomodoroMode());
  const [wheelIdeas, setWheelIdeas] = useState<WheelIdea[]>(() => loadWheelIdeas());
  const [recurringClasses, setRecurringClasses] = useState<RecurringClass[]>(() => loadRecurringClasses());
  const [stickyNotes, setStickyNotes] = useState<StickyNote[]>(() => loadStickyNotes());
  const [dailyRewards, setDailyRewards] = useState<Record<string, DailyReward>>(() => loadDailyRewards());
  const [monthlyReports, setMonthlyReports] = useState<Record<string, MonthlyAchievementReport>>(
    () => loadMonthlyReports()
  );
  const [userName, setUserName] = useState<string>(() => loadUserName());
  const [notebookTheme, setNotebookTheme] = useState<NotebookTheme>(() => loadNotebookTheme());

  // Transient UI state
  const [sparkLoading, setSparkLoading] = useState(false);
  const [sparkError, setSparkError] = useState<string | null>(null);
  const [analyzingMonthKey, setAnalyzingMonthKey] = useState<string | null>(null);
  const autoAnalyzedRef = useRef<Set<string>>(new Set());
  const sparkAutoAttemptedRef = useRef<Set<string>>(new Set());
  const [focusTaskId, setFocusTaskId] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [wrapOpen, setWrapOpen] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);

  // Optional Google Calendar state
  const [calUser, setCalUser] = useState<User | null>(null);
  const [calToken, setCalToken] = useState<string | null>(null);
  const [calEvents, setCalEvents] = useState<CalendarEventItem[]>([]);
  const [calLoading, setCalLoading] = useState(false);
  const [calModalTask, setCalModalTask] = useState<Task | null>(null);
  const [calSubmitting, setCalSubmitting] = useState(false);
  const [calError, setCalError] = useState<string | null>(null);

  const showToast = useCallback((text: string, kind: 'ok' | 'err' = 'ok') => {
    setToast({ text, kind });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Persist local state
  useEffect(() => saveTasks(tasks), [tasks]);
  useEffect(() => saveDailySparks(sparks), [sparks]);
  useEffect(() => saveProgress(progress), [progress]);
  useEffect(() => saveEnergy(energyLevel), [energyLevel]);
  useEffect(() => savePomodoroMode(pomodoroMode), [pomodoroMode]);
  useEffect(() => saveWheelIdeas(wheelIdeas), [wheelIdeas]);
  useEffect(() => saveRecurringClasses(recurringClasses), [recurringClasses]);
  useEffect(() => saveStickyNotes(stickyNotes), [stickyNotes]);
  useEffect(() => saveDailyRewards(dailyRewards), [dailyRewards]);
  useEffect(() => saveMonthlyReports(monthlyReports), [monthlyReports]);
  useEffect(() => saveUserName(userName), [userName]);
  useEffect(() => {
    saveNotebookTheme(notebookTheme);
    document.documentElement.dataset.notebookTheme = notebookTheme;
  }, [notebookTheme]);

  // Initialize optional Firebase Google Calendar auth listener
  useEffect(() => {
    const unsubscribe = initCalendarAuth(
      (signedInUser, token) => {
        setCalUser(signedInUser);
        setCalToken(token);
      },
      () => {
        setCalUser(null);
        setCalToken(null);
        setCalEvents([]);
      }
    );
    return unsubscribe;
  }, []);

  const loadCalendarForToday = useCallback(
    async (token: string) => {
      setCalLoading(true);
      try {
        const events = await fetchTodayCalendarEvents(token, todayKey);
        setCalEvents(events);
      } catch (err) {
        if (err instanceof CalendarAuthError) {
          setCalToken(null);
          setCalUser(null);
          showToast(err.message, 'err');
        } else {
          showToast('Не успяхме да прочетем Google Calendar.', 'err');
        }
      } finally {
        setCalLoading(false);
      }
    },
    [todayKey, showToast]
  );

  const handleConnectGoogle = async (): Promise<boolean> => {
    setCalError(null);
    try {
      const { user, accessToken } = await connectGoogleCalendar();
      setCalUser(user);
      setCalToken(accessToken);
      await loadCalendarForToday(accessToken);
      showToast('Google Calendar е свързан.');
      return true;
    } catch {
      const msg = 'Свързването беше отказано или блокирано от браузъра.';
      setCalError(msg);
      showToast(msg, 'err');
      return false;
    }
  };

  const handleDisconnectGoogle = async () => {
    await disconnectGoogleCalendar();
    setCalUser(null);
    setCalToken(null);
    setCalEvents([]);
    showToast('Google Calendar е изключен.');
  };

  // Daily spark (morning quote + fortune) fetched once per day
  const fetchDailySpark = useCallback(
    async (force = false) => {
      if (!force && sparks[todayKey]) return;
      setSparkLoading(true);
      setSparkError(null);
      try {
        const res = await fetch('/api/ai/daily-spark', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ date: todayKey, energyLevel, userName, force }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Не успяхме да заредим късметчето.');
        setSparks((prev) => ({
          ...prev,
          [todayKey]: {
            date: todayKey,
            quote: data.quote,
            quoteAuthor: data.quoteAuthor,
            fortune: data.fortune,
            miniIdea: data.miniIdea,
            revealed: force ? true : false,
          },
        }));
      } catch (err) {
        setSparkError(err instanceof Error ? err.message : 'Няма връзка с AI.');
      } finally {
        setSparkLoading(false);
      }
    },
    [todayKey, energyLevel, userName, sparks]
  );

  useEffect(() => {
    if (!sparks[todayKey] && !sparkAutoAttemptedRef.current.has(todayKey)) {
      sparkAutoAttemptedRef.current.add(todayKey);
      void fetchDailySpark(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todayKey]);

  const handleAnalyzeMonth = useCallback(
    async (monthKey: string, silentAuto = false) => {
      const monthTasks = tasks.filter((t) => getMonthKey(t.date) === monthKey);
      const completed = monthTasks.filter((t) => t.done);
      if (completed.length === 0) {
        if (!silentAuto) {
          showToast('Няма завършени задачи за този месец.', 'err');
        }
        return;
      }

      const monthLabel = formatBulgarianMonth(monthKey);
      const totalMinutes = completed.reduce((acc, t) => acc + (t.durationMinutes || 0), 0);
      const categoryCounts: Record<string, number> = {};
      completed.forEach((t) => {
        categoryCounts[t.category] = (categoryCounts[t.category] ?? 0) + 1;
      });

      setAnalyzingMonthKey(monthKey);
      try {
        const res = await fetch('/api/ai/monthly-achievements', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            monthLabel,
            completedTasks: completed.map((t) => ({
              title: t.title,
              date: t.date,
              category: t.category,
              durationMinutes: t.durationMinutes,
            })),
            unfinishedCount: monthTasks.length - completed.length,
            totalMinutes,
            categoryCounts,
            streak: progress.streak,
            userName,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Не успях да анализирам месеца.');

        const report: MonthlyAchievementReport = {
          monthKey,
          headline: data.headline,
          summary: data.summary,
          highlights: Array.isArray(data.highlights) ? data.highlights : [],
          strengths: Array.isArray(data.strengths) ? data.strengths : [],
          categoryInsight: data.categoryInsight || '',
          gentleAdvice: data.gentleAdvice || '',
          completedCount: completed.length,
          totalCount: monthTasks.length,
          totalMinutes,
          analyzedAt: Date.now(),
        };

        setMonthlyReports((prev) => ({ ...prev, [monthKey]: report }));
        showToast(
          silentAuto
            ? `Анализът за ${monthLabel} е готов в „Твоите постижения“.`
            : `Месечният анализ за ${monthLabel} е готов.`
        );
      } catch (err) {
        if (!silentAuto) {
          showToast(
            err instanceof Error ? err.message : 'Грешка при месечния анализ.',
            'err'
          );
        }
      } finally {
        setAnalyzingMonthKey((cur) => (cur === monthKey ? null : cur));
      }
    },
    [tasks, progress.streak, userName, showToast]
  );

  // Automatically analyze a finished previous month OR the current month in its last 3 days
  useEffect(() => {
    const currentMonthKey = getMonthKey(todayKey);
    const prevMonthKey = shiftMonthKey(currentMonthKey, -1);

    const hasPrevCompleted = tasks.some(
      (t) => t.done && getMonthKey(t.date) === prevMonthKey
    );
    if (
      hasPrevCompleted &&
      !monthlyReports[prevMonthKey] &&
      !autoAnalyzedRef.current.has(prevMonthKey)
    ) {
      autoAnalyzedRef.current.add(prevMonthKey);
      void handleAnalyzeMonth(prevMonthKey, true);
      return;
    }

    const hasCurrentCompleted = tasks.some(
      (t) => t.done && getMonthKey(t.date) === currentMonthKey
    );
    if (
      isEndOfMonth(todayKey) &&
      hasCurrentCompleted &&
      !monthlyReports[currentMonthKey] &&
      !autoAnalyzedRef.current.has(currentMonthKey)
    ) {
      autoAnalyzedRef.current.add(currentMonthKey);
      void handleAnalyzeMonth(currentMonthKey, true);
    }
  }, [todayKey, tasks, monthlyReports, handleAnalyzeMonth]);

  const todayTasks = tasks.filter((t) => t.date === todayKey);
  const todayClasses = recurringClasses
    .filter((c) => c.weekday === getWeekdayNumber(todayKey))
    .sort((a, b) => a.startHour * 60 + a.startMinute - (b.startHour * 60 + b.startMinute));
  const todayReward = dailyRewards[todayKey] ?? null;
  const todayPhoto = photos[todayKey] ?? null;
  const levelInfo = getLevelInfo(progress.xp);

  const handleChangeEnergy = (level: EnergyLevel) => {
    setEnergyLevel(level);
    const rec = ENERGY_OPTIONS.find((e) => e.id === level)?.recommendedMode;
    if (rec) setPomodoroMode(rec);
  };

  const handleAddTask = (input: {
    title: string;
    priority: TaskPriority;
    category: TaskCategory;
    durationMinutes: number;
    startHour: number | null;
    date?: string;
    note?: string;
    pomodoroCount?: number;
  }) => {
    const targetDate = input.date || todayKey;
    const newTask: Task = {
      id: createId('task'),
      title: input.title,
      date: targetDate,
      category: input.category,
      priority: input.priority,
      durationMinutes: input.durationMinutes,
      pomodoroCount:
        input.pomodoroCount ??
        (input.category === 'study' ? Math.max(1, Math.round(input.durationMinutes / 25)) : 0),
      startHour: input.startHour,
      startMinute: 0,
      note: input.note,
      done: false,
      subtasks: [],
      createdAt: Date.now(),
    };
    setTasks((prev) => [...prev, newTask]);
    if (targetDate !== todayKey) {
      showToast(`Записано за ${formatShortDate(targetDate)} — ще се появи в „Днес“ тогава.`);
    }
  };

  const handleMoveTaskDate = (id: string, nextDate: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, date: nextDate } : t))
    );
    showToast(`Преместено за ${formatShortDate(nextDate)}.`);
  };

  const handleAddClass = (input: Omit<RecurringClass, 'id'>) => {
    const item: RecurringClass = { ...input, id: createId('cls') };
    setRecurringClasses((prev) => [...prev, item]);
    showToast('Часът е добавен в седмичната програма.');
  };

  const handleDeleteClass = (id: string) => {
    setRecurringClasses((prev) => prev.filter((c) => c.id !== id));
  };

  const handleAddStickyNote = (input: {
    title: string;
    dueDate: string;
    tone: StickyTone;
    note?: string;
  }) => {
    const item: StickyNote = {
      id: createId('note'),
      title: input.title,
      dueDate: input.dueDate,
      tone: input.tone,
      note: input.note,
      createdAt: Date.now(),
    };
    setStickyNotes((prev) => [...prev, item]);
    showToast('Срокът е залепен.');
  };

  const handleDeleteStickyNote = (id: string) => {
    setStickyNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const handleBreakdownStickyNote = async (note: StickyNote) => {
    const daysLeft = Math.max(0, daysUntilDate(note.dueDate, todayKey));
    try {
      const res = await fetch('/api/ai/breakdown-deadline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: note.title,
          dueDate: note.dueDate,
          daysLeft,
          note: note.note || '',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Не успях да разбия срока.');
      const steps = Array.isArray(data.steps) ? data.steps : [];
      if (steps.length === 0) throw new Error('Няма върнати стъпки.');

      const newTasks: Task[] = steps.map(
        (st: {
          dayOffset?: number;
          title: string;
          durationMinutes?: number;
          priority?: TaskPriority;
          category?: TaskCategory;
        }) => {
          const offset = Math.max(0, Math.min(daysLeft, Number(st.dayOffset) || 0));
          const targetDate = shiftDateKey(todayKey, offset);
          const mins = Math.max(15, Math.min(180, Number(st.durationMinutes) || 45));
          return {
            id: createId('task'),
            title: st.title,
            date: targetDate,
            category: st.category === 'project' ? 'project' : 'study',
            priority:
              st.priority === 'top' || st.priority === 'optional' ? st.priority : 'important',
            durationMinutes: mins,
            pomodoroCount: Math.max(1, Math.round(mins / 25)),
            startHour: null,
            startMinute: 0,
            note: `Подготовка за: ${note.title}`,
            done: false,
            subtasks: [],
            createdAt: Date.now(),
          };
        }
      );

      setTasks((prev) => [...prev, ...newTasks]);
      setStickyNotes((prev) =>
        prev.map((n) => (n.id === note.id ? { ...n, brokenDownAt: Date.now() } : n))
      );
      showToast(
        data.tip
          ? `Добавих ${newTasks.length} стъпки по дни. ${data.tip}`
          : `Добавих ${newTasks.length} стъпки в графика ти.`
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Не успях да разбия срока по дни.',
        'err'
      );
    }
  };

  const handleSaveReward = (label: string) => {
    setDailyRewards((prev) => ({
      ...prev,
      [todayKey]: {
        date: todayKey,
        label,
        claimed: prev[todayKey]?.label === label ? prev[todayKey].claimed : false,
      },
    }));
    showToast('Малката награда за днес е запазена.');
  };

  const handleClaimReward = () => {
    setDailyRewards((prev) => {
      const cur = prev[todayKey];
      if (!cur) return prev;
      return {
        ...prev,
        [todayKey]: { ...cur, claimed: true, claimedAt: Date.now() },
      };
    });
    setProgress((p) => ({ ...bumpStreak(p), xp: p.xp + 25 }));
    showToast('Заслужи си го! Наслади се на наградата си (+25 точки).');
  };

  const handleClearReward = () => {
    setDailyRewards((prev) => {
      const next = { ...prev };
      delete next[todayKey];
      return next;
    });
  };

  const handleToggleTask = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const nextDone = !t.done;
        if (nextDone) {
          const xpGain = PRIORITY_META[t.priority].xp;
          setProgress((p) => ({
            ...bumpStreak(p),
            xp: p.xp + xpGain,
          }));
        } else {
          const xpLoss = PRIORITY_META[t.priority].xp;
          setProgress((p) => ({ ...p, xp: Math.max(0, p.xp - xpLoss) }));
        }
        return { ...t, done: nextDone };
      })
    );
  };

  const handleDeleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const handleMoveTaskToHour = (id: string, hour: number | null) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, startHour: hour, startMinute: 0 } : t))
    );
    showToast(
      hour === null
        ? 'Задачата е махната от графика.'
        : `Преместено за ${String(hour).padStart(2, '0')}:00`
    );
  };

  const handleBreakdownTask = async (task: Task): Promise<string | null> => {
    try {
      const res = await fetch('/api/ai/breakdown-task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: task.title,
          category: task.category,
          durationMinutes: task.durationMinutes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Грешка при разбиване.');
      const items = Array.isArray(data.subtasks) ? data.subtasks : [];
      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id
            ? {
                ...t,
                subtasks: items.map((title: string) => ({
                  id: createId('sub'),
                  title,
                  done: false,
                })),
              }
            : t
        )
      );
      return data.tip || null;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Не успях да разбия задачата.', 'err');
      return null;
    }
  };

  const handleToggleSubtask = (taskId: string, subtaskId: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: t.subtasks.map((st) =>
                st.id === subtaskId ? { ...st, done: !st.done } : st
              ),
            }
          : t
      )
    );
  };

  const handleApplyPlan = (planned: AIPlannedTask[]) => {
    const newTasks: Task[] = planned.map((p) => ({
      id: createId('task'),
      title: p.title,
      date: todayKey,
      category: p.category,
      priority: p.priority,
      durationMinutes: p.durationMinutes,
      pomodoroCount: p.pomodoroCount,
      startHour: p.startHour,
      startMinute: p.startMinute === 30 ? 30 : 0,
      note: p.note,
      done: false,
      subtasks: [],
      createdAt: Date.now(),
    }));
    setTasks((prev) => [...prev, ...newTasks]);
    setActiveTab('today');
    showToast(`Добавени са ${newTasks.length} задачи в Днес.`);
  };

  const handleSavePhoto = (photo: DayPhoto) => {
    const next = { ...photos, [photo.date]: photo };
    const ok = savePhotos(next);
    if (!ok) {
      showToast('Няма достатъчно място в браузъра за още снимки.', 'err');
      return;
    }
    setPhotos(next);
    showToast('Снимката е запазена при теб.');
  };

  const handleDeletePhoto = () => {
    const next = { ...photos };
    delete next[todayKey];
    savePhotos(next);
    setPhotos(next);
    showToast('Снимката е премахната.');
  };

  const handleCompleteFocus = (minutes: number) => {
    setProgress((p) => ({
      ...bumpStreak(p),
      xp: p.xp + Math.max(15, minutes),
      focusSessionsToday: p.focusSessionsToday + 1,
      focusMinutesToday: p.focusMinutesToday + minutes,
      focusDate: todayKey,
    }));
    showToast(`Браво, завърши сесия за фокус (+${Math.max(15, minutes)} точки).`);
  };

  const handleAddIdeaToToday = (idea: WheelIdea) => {
    const nextHour = Math.min(22, Math.max(9, new Date().getHours() + 1));
    handleAddTask({
      title: idea.title,
      priority: 'optional',
      category: 'personal',
      durationMinutes: idea.durationMinutes,
      startHour: nextHour,
      note: idea.description,
      pomodoroCount: 0,
    });
    showToast('Идеята е добавена в Днес.');
  };

  const handleSaveWrap = (wrap: DayWrap) => {
    const next = { ...wraps, [wrap.date]: wrap };
    if (!saveWraps(next)) {
      // Save without embedded photo if storage quota is tight
      const lighter = { ...wrap, photoDataUrl: undefined };
      const fallbackNext = { ...wraps, [wrap.date]: lighter };
      saveWraps(fallbackNext);
      setWraps(fallbackNext);
    } else {
      setWraps(next);
    }
    showToast('Денят е запазен в Спомени.');
  };

  const handleMoveUnfinishedToTomorrow = () => {
    const tomorrowKey = getTodayKey(1);
    setTasks((prev) =>
      prev.map((t) =>
        t.date === todayKey && !t.done ? { ...t, date: tomorrowKey, startHour: null } : t
      )
    );
    showToast('Недовършените задачи са пренесени за утре.');
  };

  const handleConfirmCalendar = async (startHour: number, startMinute: number) => {
    if (!calModalTask || !calToken) return;
    setCalSubmitting(true);
    setCalError(null);
    try {
      const created = await createCalendarEvent(calToken, calModalTask, startHour, startMinute);
      setTasks((prev) =>
        prev.map((t) =>
          t.id === calModalTask.id
            ? {
                ...t,
                startHour,
                startMinute,
                calendarEventId: created.id,
                calendarHtmlLink: created.htmlLink,
              }
            : t
        )
      );
      await loadCalendarForToday(calToken);
      setCalModalTask(null);
      showToast('Задачата е добавена в Google Calendar.');
    } catch (err) {
      if (err instanceof CalendarAuthError) {
        setCalToken(null);
        setCalUser(null);
      }
      setCalError(err instanceof Error ? err.message : 'Грешка при запис.');
    } finally {
      setCalSubmitting(false);
    }
  };

  const handleChatAction = (action: ChatAction) => {
    if (action.type === 'start_focus') {
      if (action.durationMinutes && action.durationMinutes <= 18) {
        setPomodoroMode('15/3');
      } else if (action.durationMinutes && action.durationMinutes >= 45) {
        setPomodoroMode('50/10');
      }
      setActiveTab('focus');
      setChatOpen(false);
    } else if (action.type === 'add_break') {
      handleAddTask({
        title: action.payloadTitle || 'Кратка почивка без телефон',
        priority: 'optional',
        category: 'break',
        durationMinutes: action.durationMinutes || 10,
        startHour: Math.min(22, Math.max(8, new Date().getHours())),
        pomodoroCount: 0,
      });
      showToast('Почивката е добавена в Днес.');
    } else if (action.type === 'add_task') {
      handleAddTask({
        title: action.payloadTitle || 'Нова задача',
        priority: 'important',
        category: 'study',
        durationMinutes: action.durationMinutes || 25,
        startHour: null,
      });
      showToast('Задачата е добавена в Днес.');
    } else if (action.type === 'open_ideas') {
      setActiveTab('ideas');
      setChatOpen(false);
    }
  };

  const completedToday = todayTasks.filter((t) => t.done).length;
  const unfinishedToday = todayTasks.filter((t) => !t.done).length;

  return (
    <div className="min-h-screen notebook-desk text-[#26201B] flex flex-col">
      {/* Top Website Navigation Bar (3-zone header) */}
      <header className="sticky top-0 z-30 border-b border-[#E6DDD0] bg-[#FFFDF9]/95 backdrop-blur-sm pt-[env(safe-area-inset-top)] print:hidden">
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark */}
          <a
            href="#today"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('today');
            }}
            className="font-display text-2xl font-semibold tracking-tight text-[#26201B] whitespace-nowrap shrink-0"
          >
            Миг за теб
          </a>

          {/* Zone 2: Horizontal website links */}
          <nav aria-label="Основна навигация" className="hidden lg:flex items-center gap-6">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    setActiveTab(item.id);
                  }}
                  className={`relative py-1 text-sm whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'font-semibold text-[#26201B]'
                      : 'font-medium text-[#6B6056] hover:text-[#26201B]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-[19px] h-[2px] bg-[#3A5A40]"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action + mobile menu button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setChatOpen(true)}
              className="inline-flex h-10 sm:h-9 items-center justify-center gap-2 rounded-lg bg-[#3A5A40] px-4 text-xs font-semibold text-[#FFFDF9] hover:bg-[#2F4934] transition-colors whitespace-nowrap shrink-0"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>Чат</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Затвори менюто' : 'Отвори менюто'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E6DDD0] bg-[#FAF7F2] text-[#26201B] hover:bg-[#F2ECE2] transition-colors shrink-0"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Website Menu */}
        {mobileMenuOpen && (
          <nav
            aria-label="Мобилно меню"
            className="lg:hidden border-t border-[#E6DDD0] bg-[#FFFDF9] px-4 py-4 space-y-4 animate-soft-in"
          >
            <div className="flex flex-col divide-y divide-[#EFE7DA]">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveTab(item.id);
                    }}
                    className={`flex min-h-[44px] items-center gap-3 py-2 text-sm transition-colors ${
                      active ? 'font-semibold text-[#3A5A40]' : 'font-medium text-[#26201B]'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#3A5A40]' : 'text-[#6B6056]'}`} />
                    <span>{item.label}</span>
                  </a>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[#E6DDD0] flex flex-col gap-1">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setWrapOpen(true);
                }}
                className="flex min-h-[44px] items-center gap-3 rounded-lg px-2 text-sm font-medium text-[#6B6056] hover:bg-[#FAF7F2] hover:text-[#26201B] text-left"
              >
                <Moon className="h-4 w-4 shrink-0" />
                <span>Край на деня</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setPrefsOpen(true);
                }}
                className="flex min-h-[44px] items-center gap-3 rounded-lg px-2 text-sm font-medium text-[#6B6056] hover:bg-[#FAF7F2] hover:text-[#26201B] text-left"
              >
                <Palette className="h-4 w-4 shrink-0" />
                <span>{userName ? `Тетрадка (${userName})` : 'Тетрадка'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (calToken) {
                    void handleDisconnectGoogle();
                  } else {
                    void handleConnectGoogle();
                  }
                }}
                className="flex min-h-[44px] items-center gap-3 rounded-lg px-2 text-sm font-medium text-[#6B6056] hover:bg-[#FAF7F2] hover:text-[#26201B] text-left"
              >
                <Calendar className={`h-4 w-4 shrink-0 ${calToken ? 'text-[#3A5A40]' : ''}`} />
                <span>{calToken ? 'Изключи Google Calendar' : 'Свържи Google Calendar'}</span>
              </button>
            </div>
          </nav>
        )}
      </header>

      {/* Main Website Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 lg:py-8 space-y-6">
        {/* Quiet inline utility row (desktop & tablet) */}
        <div className="hidden sm:flex items-center justify-between gap-4 pb-3 border-b border-[#E6DDD0]/80 text-xs text-[#6B6056] print:hidden">
          <div className="flex flex-wrap items-center gap-2">
            <span>{formatShortDate(todayKey)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              {completedToday}/{todayTasks.length} задачи
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{progress.focusMinutesToday} мин фокус</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setWrapOpen(true)}
              className="inline-flex items-center gap-1.5 font-medium text-[#6B6056] hover:text-[#26201B] transition-colors whitespace-nowrap"
            >
              <Moon className="h-3.5 w-3.5" />
              Край на деня
            </button>
            <button
              type="button"
              onClick={() => setPrefsOpen(true)}
              className="inline-flex items-center gap-1.5 font-medium text-[#6B6056] hover:text-[#26201B] transition-colors whitespace-nowrap"
            >
              <Palette className="h-3.5 w-3.5" />
              {userName ? `Тетрадка (${userName})` : 'Тетрадка'}
            </button>
            {calToken && calUser ? (
              <button
                type="button"
                onClick={handleDisconnectGoogle}
                title={`Свързан: ${calUser.email}`}
                className="inline-flex items-center gap-1.5 font-medium text-[#3A5A40] hover:text-[#9E4B4B] transition-colors whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" />
                {calLoading ? 'Синхронизирам...' : 'Google Calendar ✓'}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleConnectGoogle}
                className="inline-flex items-center gap-1.5 font-medium text-[#6B6056] hover:text-[#3A5A40] transition-colors whitespace-nowrap"
              >
                <Calendar className="h-3.5 w-3.5" />
                Google Calendar
              </button>
            )}
          </div>
        </div>
          {activeTab === 'today' && (
            <TodayView
              dateKey={todayKey}
              energyLevel={energyLevel}
              onChangeEnergy={handleChangeEnergy}
              tasks={todayTasks}
              spark={sparks[todayKey] ?? null}
              sparkLoading={sparkLoading}
              sparkError={sparkError}
              onRevealSpark={() =>
                setSparks((prev) => {
                  const cur = prev[todayKey];
                  if (!cur) return prev;
                  return { ...prev, [todayKey]: { ...cur, revealed: true } };
                })
              }
              onRefreshSpark={() => void fetchDailySpark(true)}
              photo={todayPhoto}
              onSavePhoto={handleSavePhoto}
              onDeletePhoto={handleDeletePhoto}
              onAddTask={handleAddTask}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
              onMoveTaskToHour={handleMoveTaskToHour}
              onBreakdownTask={handleBreakdownTask}
              onToggleSubtask={handleToggleSubtask}
              onStartFocusTask={(t) => {
                setFocusTaskId(t.id);
                setActiveTab('focus');
              }}
              onOpenCalendarModal={(t) => {
                setCalError(null);
                setCalModalTask(t);
              }}
              onOpenPlanTab={() => setActiveTab('plan')}
              onOpenTimelineTab={() => setActiveTab('timeline')}
              todayClasses={todayClasses}
              stickyNotes={stickyNotes}
              onAddStickyNote={handleAddStickyNote}
              onDeleteStickyNote={handleDeleteStickyNote}
              onBreakdownStickyNote={handleBreakdownStickyNote}
              dailyReward={todayReward}
              onSaveReward={handleSaveReward}
              onClaimReward={handleClaimReward}
              onClearReward={handleClearReward}
              userName={userName}
              onSaveUserName={(name) => {
                setUserName(name);
                showToast(`Радвам се да се запознаем, ${name}.`);
              }}
            />
          )}

          {activeTab === 'timeline' && (
            <DailyTimelineView
              dateKey={todayKey}
              tasks={todayTasks}
              todayClasses={todayClasses}
              calendarEvents={calEvents}
              calendarConnected={Boolean(calToken)}
              onAddTask={handleAddTask}
              onToggleTask={handleToggleTask}
              onMoveTaskToHour={handleMoveTaskToHour}
              onStartFocusTask={(t) => {
                setFocusTaskId(t.id);
                setActiveTab('focus');
              }}
              onOpenCalendarModal={(t) => {
                setCalError(null);
                setCalModalTask(t);
              }}
              onOpenTodayTab={() => setActiveTab('today')}
              onOpenPlanTab={() => setActiveTab('plan')}
            />
          )}

          {activeTab === 'schedule' && (
            <ScheduleView
              todayKey={todayKey}
              tasks={tasks}
              classes={recurringClasses}
              onAddClass={handleAddClass}
              onDeleteClass={handleDeleteClass}
              stickyNotes={stickyNotes}
              onAddStickyNote={handleAddStickyNote}
              onDeleteStickyNote={handleDeleteStickyNote}
              onBreakdownStickyNote={handleBreakdownStickyNote}
              photos={photos}
              wraps={wraps}
              sparks={sparks}
              onAddTaskForDate={handleAddTask}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
              onMoveTaskDate={handleMoveTaskDate}
              onJumpToToday={() => setActiveTab('today')}
            />
          )}

          {activeTab === 'plan' && (
            <PlanView
              energyLevel={energyLevel}
              pomodoroMode={pomodoroMode}
              onChangePomodoroMode={setPomodoroMode}
              calendarEvents={calEvents}
              onApplyPlan={handleApplyPlan}
            />
          )}

          {activeTab === 'focus' && (
            <FocusView
              tasks={todayTasks}
              selectedTaskId={focusTaskId}
              onSelectTask={setFocusTaskId}
              pomodoroMode={pomodoroMode}
              onChangeMode={setPomodoroMode}
              energyLevel={energyLevel}
              progress={progress}
              onCompleteFocusSession={handleCompleteFocus}
            />
          )}

          {activeTab === 'ideas' && (
            <IdeasView
              ideas={wheelIdeas}
              onSaveIdeas={setWheelIdeas}
              onAddIdeaToToday={handleAddIdeaToToday}
            />
          )}

          {activeTab === 'achievements' && (
            <AchievementsView
              todayKey={todayKey}
              tasks={tasks}
              reports={monthlyReports}
              streak={progress.streak}
              analyzingMonthKey={analyzingMonthKey}
              onAnalyzeMonth={(mk) => handleAnalyzeMonth(mk, false)}
            />
          )}
      </main>

      {/* Editorial Website Footer */}
      <footer className="border-t border-[#E6DDD0] bg-[#FFFDF9]/80 print:hidden">
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5 space-y-2.5">
            <a
              href="#today"
              onClick={(e) => {
                e.preventDefault();
                setActiveTab('today');
              }}
              className="font-display text-xl font-semibold text-[#26201B] inline-block"
            >
              Миг за теб
            </a>
            <p className="text-xs leading-relaxed text-[#6B6056] max-w-xs">
              Спокоен студентски сайт за задачи, график, фокус и малки победи — всичко се пази само при теб в браузъра.
            </p>
            <p className="text-xs font-mono-tabular text-[#6B6056] pt-1">
              {levelInfo.name} · {progress.streak} д. поредни · {progress.xp} точки
            </p>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <p className="text-xs font-semibold text-[#26201B]">Страници</p>
            <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    setActiveTab(item.id);
                  }}
                  className={`hover:text-[#26201B] hover:underline underline-offset-2 transition-colors ${
                    activeTab === item.id ? 'font-semibold text-[#3A5A40]' : 'text-[#6B6056]'
                  }`}
                >
                  {item.label}
                </a>
              ))}
            </div>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <p className="text-xs font-semibold text-[#26201B]">Бързи действия</p>
            <div className="flex flex-col items-start gap-2 text-xs text-[#6B6056]">
              <button
                type="button"
                onClick={() => setWrapOpen(true)}
                className="hover:text-[#26201B] hover:underline underline-offset-2 transition-colors"
              >
                Край на деня
              </button>
              <button
                type="button"
                onClick={() => setPrefsOpen(true)}
                className="hover:text-[#26201B] hover:underline underline-offset-2 transition-colors"
              >
                Име и цвят на тетрадката
              </button>
              <button
                type="button"
                onClick={() => setChatOpen(true)}
                className="hover:text-[#26201B] hover:underline underline-offset-2 transition-colors"
              >
                Отвори чата
              </button>
              <button
                type="button"
                onClick={calToken ? handleDisconnectGoogle : handleConnectGoogle}
                className="hover:text-[#26201B] hover:underline underline-offset-2 transition-colors"
              >
                {calToken ? 'Изключи Google Calendar' : 'Свържи Google Calendar'}
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Drawers & Modals */}
      <ChatDrawer
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        tasks={todayTasks}
        energyLevel={energyLevel}
        todayFocusMinutes={progress.focusMinutesToday}
        userName={userName}
        onExecuteAction={handleChatAction}
      />

      <EveningWrapModal
        open={wrapOpen}
        dateKey={todayKey}
        completedCount={completedToday}
        totalCount={todayTasks.length}
        unfinishedCount={unfinishedToday}
        focusMinutes={progress.focusMinutesToday}
        todayPhoto={todayPhoto}
        savedWraps={wraps}
        userName={userName}
        onClose={() => setWrapOpen(false)}
        onSaveWrap={handleSaveWrap}
        onMoveUnfinishedToTomorrow={handleMoveUnfinishedToTomorrow}
      />

      <PreferencesModal
        open={prefsOpen}
        userName={userName}
        notebookTheme={notebookTheme}
        onClose={() => setPrefsOpen(false)}
        onSaveUserName={(name) => {
          setUserName(name);
          showToast(name ? `Запазено, ${name}.` : 'Името е изчистено.');
        }}
        onChangeTheme={(theme) => setNotebookTheme(theme)}
      />

      <CalendarConfirmModal
        task={calModalTask}
        isConnected={Boolean(calToken)}
        isSubmitting={calSubmitting}
        error={calError}
        onClose={() => setCalModalTask(null)}
        onConnectGoogle={handleConnectGoogle}
        onConfirm={handleConfirmCalendar}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-4 sm:bottom-6 left-3 right-3 sm:left-auto sm:right-6 z-50 flex items-center gap-2 rounded-lg border px-4 py-3 text-xs font-semibold shadow-md animate-soft-in ${
            toast.kind === 'err'
              ? 'border-[#9E4B4B]/30 bg-[#F6E7E7] text-[#7A3535]'
              : 'border-[#3A5A40]/25 bg-[#FFFDF9] text-[#26201B]'
          }`}
        >
          {toast.kind === 'err' ? (
            <AlertCircle className="h-4 w-4 text-[#9E4B4B] shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-[#3A5A40] shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}
