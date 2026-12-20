import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Check,
  Trash2,
  CalendarDays,
  Download,
  Printer,
  BookOpen,
} from 'lucide-react';
import {
  DailySpark,
  DayPhoto,
  DayWrap,
  RecurringClass,
  StickyNote,
  StickyTone,
  Task,
  TaskCategory,
  TaskPriority,
} from '../types';
import {
  CATEGORY_LABELS,
  CLASS_KIND_LABELS,
  PRIORITY_META,
  formatBulgarianDate,
  formatTimeSlot,
  getWeekdayNumber,
} from '../lib/storage';
import { downloadMonthNotebookPng } from '../lib/imageUtils';
import { RecurringClassesView } from './RecurringClassesView';
import { MemoryCollageView } from './MemoryCollageView';
import { StickyNotesBar } from './StickyNotesBar';

interface ScheduleViewProps {
  todayKey: string;
  tasks: Task[];
  classes: RecurringClass[];
  onAddClass: (input: Omit<RecurringClass, 'id'>) => void;
  onDeleteClass: (id: string) => void;
  stickyNotes: StickyNote[];
  onAddStickyNote: (input: {
    title: string;
    dueDate: string;
    tone: StickyTone;
    note?: string;
  }) => void;
  onDeleteStickyNote: (id: string) => void;
  onBreakdownStickyNote: (note: StickyNote) => Promise<void>;
  photos: Record<string, DayPhoto>;
  wraps: Record<string, DayWrap>;
  sparks: Record<string, DailySpark>;
  onAddTaskForDate: (input: {
    title: string;
    date: string;
    priority: TaskPriority;
    category: TaskCategory;
    durationMinutes: number;
    startHour: number | null;
  }) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onMoveTaskDate: (id: string, nextDate: string) => void;
  onJumpToToday: () => void;
}

const WEEKDAY_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function getMonday(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = copy.getDay(); // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  return copy;
}

function getWeekDays(anchor: Date): string[] {
  const monday = getMonday(anchor);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    return toDateKey(d);
  });
}

function getMonthGrid(anchor: Date): Array<{ dateKey: string; inMonth: boolean; dayNum: number }> {
  const year = anchor.getFullYear();
  const month = anchor.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const start = getMonday(firstOfMonth);
  const cells: Array<{ dateKey: string; inMonth: boolean; dayNum: number }> = [];

  for (let i = 0; i < 42; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    cells.push({
      dateKey: toDateKey(d),
      inMonth: d.getMonth() === month,
      dayNum: d.getDate(),
    });
  }

  // Drop trailing row if completely outside current month
  const lastRow = cells.slice(35);
  if (lastRow.every((c) => !c.inMonth)) {
    return cells.slice(0, 35);
  }
  return cells;
}

export const ScheduleView: React.FC<ScheduleViewProps> = ({
  todayKey,
  tasks,
  classes,
  onAddClass,
  onDeleteClass,
  stickyNotes,
  onAddStickyNote,
  onDeleteStickyNote,
  onBreakdownStickyNote,
  photos,
  wraps,
  sparks,
  onAddTaskForDate,
  onToggleTask,
  onDeleteTask,
  onMoveTaskDate,
  onJumpToToday,
}) => {
  const [mode, setMode] = useState<'week' | 'month' | 'classes' | 'memories'>('week');
  const [memoryPeriod, setMemoryPeriod] = useState<'month' | 'week'>('month');
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [exportingMonth, setExportingMonth] = useState(false);

  // Quick-add state for Week cards
  const [weekDrafts, setWeekDrafts] = useState<Record<string, string>>({});

  // Rich add state for Month selected day sheet
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('important');
  const [category, setCategory] = useState<TaskCategory>('study');
  const [duration, setDuration] = useState(45);
  const [startHour, setStartHour] = useState<string>('');

  const tasksByDate = useMemo(() => {
    const map: Record<string, Task[]> = {};
    tasks.forEach((t) => {
      if (!map[t.date]) map[t.date] = [];
      map[t.date].push(t);
    });
    Object.values(map).forEach((list) => {
      list.sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        const pOrder: Record<TaskPriority, number> = { top: 0, important: 1, optional: 2 };
        if (pOrder[a.priority] !== pOrder[b.priority]) return pOrder[a.priority] - pOrder[b.priority];
        return (a.startHour ?? 99) - (b.startHour ?? 99);
      });
    });
    return map;
  }, [tasks]);

  const weekKeys = useMemo(() => getWeekDays(anchorDate), [anchorDate]);
  const monthCells = useMemo(() => getMonthGrid(anchorDate), [anchorDate]);
  const monthDateKeys = useMemo(
    () => monthCells.filter((c) => c.inMonth).map((c) => c.dateKey),
    [monthCells]
  );

  const classesByWeekday = useMemo(() => {
    const map: Record<number, RecurringClass[]> = {};
    classes.forEach((c) => {
      if (!map[c.weekday]) map[c.weekday] = [];
      map[c.weekday].push(c);
    });
    Object.values(map).forEach((list) =>
      list.sort((a, b) => a.startHour * 60 + a.startMinute - (b.startHour * 60 + b.startMinute))
    );
    return map;
  }, [classes]);

  const upcomingCount = useMemo(
    () => tasks.filter((t) => t.date > todayKey && !t.done).length,
    [tasks, todayKey]
  );

  const effectivePeriod = mode === 'memories' ? memoryPeriod : mode === 'week' ? 'week' : 'month';

  const shiftPeriod = (dir: -1 | 1) => {
    setAnchorDate((prev) => {
      const next = new Date(prev.getFullYear(), prev.getMonth(), prev.getDate());
      if (effectivePeriod === 'week') {
        next.setDate(next.getDate() + dir * 7);
      } else {
        next.setMonth(next.getMonth() + dir);
      }
      return next;
    });
  };

  const resetToToday = () => {
    const now = new Date();
    setAnchorDate(now);
    setSelectedDateKey(toDateKey(now));
  };

  const headerLabel = useMemo(() => {
    if (effectivePeriod === 'week') {
      const first = parseDateKey(weekKeys[0]);
      const last = parseDateKey(weekKeys[6]);
      const fStr = first.toLocaleDateString('bg-BG', { day: 'numeric', month: 'short' });
      const lStr = last.toLocaleDateString('bg-BG', { day: 'numeric', month: 'short', year: 'numeric' });
      return `${fStr} – ${lStr}`;
    }
    return anchorDate.toLocaleDateString('bg-BG', { month: 'long', year: 'numeric' });
  }, [effectivePeriod, weekKeys, anchorDate]);

  const handleExportMonthPng = async () => {
    setExportingMonth(true);
    try {
      const keySet = new Set(monthDateKeys);
      const monthTasks = tasks.filter((t) => keySet.has(t.date));
      const photoItems: Array<{ date: string; dataUrl: string; caption: string }> = [];
      monthDateKeys.forEach((dk) => {
        const p = photos[dk];
        const w = wraps[dk];
        if (p?.dataUrl) photoItems.push({ date: dk, dataUrl: p.dataUrl, caption: p.caption || '' });
        else if (w?.photoDataUrl) photoItems.push({ date: dk, dataUrl: w.photoDataUrl, caption: w.photoCaption || '' });
      });
      const lastSpark = [...monthDateKeys]
        .reverse()
        .map((dk) => sparks[dk])
        .find((s) => s?.quote);
      await downloadMonthNotebookPng({
        periodLabel: headerLabel,
        completedCount: monthTasks.filter((t) => t.done).length,
        totalCount: monthTasks.length,
        photoItems: photoItems.slice(0, 6),
        topQuote: lastSpark ? { quote: lastSpark.quote, author: lastSpark.quoteAuthor } : null,
      });
    } finally {
      setExportingMonth(false);
    }
  };

  const handleQuickWeekAdd = (dateKey: string, e: React.FormEvent) => {
    e.preventDefault();
    const val = (weekDrafts[dateKey] || '').trim();
    if (!val) return;
    onAddTaskForDate({
      title: val,
      date: dateKey,
      priority: 'important',
      category: 'study',
      durationMinutes: 45,
      startHour: null,
    });
    setWeekDrafts((prev) => ({ ...prev, [dateKey]: '' }));
  };

  const handleMonthAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddTaskForDate({
      title: title.trim(),
      date: selectedDateKey,
      priority,
      category,
      durationMinutes: duration,
      startHour: startHour === '' ? null : Number(startHour),
    });
    setTitle('');
    setStartHour('');
  };

  const selectedTasks = tasksByDate[selectedDateKey] ?? [];

  return (
    <div className="space-y-6 animate-soft-in max-w-6xl">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#6B6056]">
            {mode === 'classes'
              ? 'Повтарящите се часове се появяват сами всяка седмица'
              : mode === 'memories'
              ? 'Снимки, моменти и цитати, събрани на едно място'
              : `Автоматично се появяват в „Днес“ щом дойде датата${upcomingCount > 0 ? ` · ${upcomingCount} предстоящи` : ''}`}
          </p>
          <h1 className="font-display italic text-2xl sm:text-3xl font-semibold text-[#26201B]">
            Седмица, месец и спомени
          </h1>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3 w-full lg:w-auto">
          <div className="grid grid-cols-4 w-full sm:w-auto sm:inline-flex items-center gap-1 rounded-lg bg-[#F2ECE2] p-1">
            {(
              [
                { id: 'week', label: 'Седмица' },
                { id: 'month', label: 'Месец' },
                { id: 'classes', label: 'Програма' },
                { id: 'memories', label: 'Спомени' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`min-h-[40px] sm:min-h-0 rounded-md px-1.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap text-center ${
                  mode === tab.id
                    ? 'bg-[#FFFDF9] text-[#26201B] shadow-sm'
                    : 'text-[#6B6056] hover:text-[#26201B]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {mode !== 'classes' && (
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="flex flex-1 sm:flex-initial items-center justify-between gap-1 rounded-lg border border-[#E2D8C7] bg-[#FFFDF9] px-1 py-1">
                <button
                  type="button"
                  onClick={() => shiftPeriod(-1)}
                  aria-label="Предишен период"
                  className="inline-flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-md text-[#6B6056] hover:bg-[#F2ECE2] hover:text-[#26201B]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="px-1.5 text-xs font-semibold text-[#26201B] capitalize whitespace-nowrap sm:min-w-[125px] text-center">
                  {headerLabel}
                </span>
                <button
                  type="button"
                  onClick={() => shiftPeriod(1)}
                  aria-label="Следващ период"
                  className="inline-flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-md text-[#6B6056] hover:bg-[#F2ECE2] hover:text-[#26201B]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={resetToToday}
                className="min-h-[48px] sm:min-h-0 rounded-lg border border-[#D5C9B8] bg-[#FFFDF9] px-3 py-2 text-xs font-semibold text-[#26201B] hover:bg-[#F2ECE2] transition-colors whitespace-nowrap shrink-0"
              >
                Към днес
              </button>
            </div>
          )}
        </div>
      </div>

      {(mode === 'week' || mode === 'month') && (
        <StickyNotesBar
          todayKey={todayKey}
          notes={stickyNotes}
          onAddNote={onAddStickyNote}
          onDeleteNote={onDeleteStickyNote}
          onBreakdownNote={onBreakdownStickyNote}
        />
      )}

      {/* WEEKLY VIEW — Matching Notebook Spread */}
      {mode === 'week' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {weekKeys.map((dateKey) => {
            const dt = parseDateKey(dateKey);
            const dayTasks = tasksByDate[dateKey] ?? [];
            const dayClasses = classesByWeekday[getWeekdayNumber(dateKey)] ?? [];
            const isToday = dateKey === todayKey;
            const isPast = dateKey < todayKey;
            const dayName = dt.toLocaleDateString('bg-BG', { weekday: 'long' });
            const dayDate = dt.toLocaleDateString('bg-BG', { day: 'numeric', month: 'long' });

            return (
              <section
                key={dateKey}
                className={`notebook-sheet rounded-xl border overflow-hidden ${
                  isToday ? 'border-[#3A5A40]/55' : 'border-[#E2D8C7]'
                } ${isPast ? 'opacity-85' : ''}`}
              >
                <div className="notebook-holes" aria-hidden="true">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <span key={i} className="notebook-hole" />
                  ))}
                </div>

                <div className="pl-[34px] sm:pl-[66px] pr-3.5 sm:pr-5 py-4 sm:py-5 space-y-3.5">
                  <div className="flex items-baseline justify-between gap-2 border-b border-[#E2D8C7] pb-2.5">
                    <div>
                      <h2 className="font-display italic text-lg font-semibold text-[#26201B] capitalize">
                        {dayName}
                      </h2>
                      <p className="text-xs text-[#6B6056]">
                        {dayDate}
                        {isToday ? ' · днес' : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-tabular text-xs text-[#6B6056]">
                        {dayTasks.filter((t) => t.done).length}/{dayTasks.length}
                      </span>
                      {isToday && (
                        <button
                          type="button"
                          onClick={onJumpToToday}
                          className="text-xs font-semibold text-[#3A5A40] hover:underline underline-offset-2 whitespace-nowrap"
                        >
                          Отвори листа
                        </button>
                      )}
                    </div>
                  </div>

                  {dayClasses.length > 0 && (
                    <ul className="space-y-1 rounded-md bg-[#F2ECE2]/60 border border-[#E2D8C7] px-2.5 py-2">
                      {dayClasses.map((cls) => (
                        <li key={cls.id} className="text-[11px] text-[#26201B] flex items-baseline justify-between gap-2">
                          <span className="truncate font-medium">
                            <span className="font-mono-tabular text-[#3A5A40] mr-1.5">
                              {formatTimeSlot(cls.startHour, cls.startMinute)}
                            </span>
                            {cls.title}
                          </span>
                          <span className="text-[#6B6056] shrink-0">
                            {CLASS_KIND_LABELS[cls.kind]}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {dayTasks.length === 0 ? (
                    <p className="text-xs text-[#6B6056]/80 py-2">
                      Свободен ден — напиши задача отдолу, ако имаш план.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#E2D8C7]/75">
                      {dayTasks.map((task) => {
                        const meta = PRIORITY_META[task.priority];
                        return (
                          <li key={task.id} className="flex items-start gap-2.5 py-2">
                            <button
                              type="button"
                              onClick={() => onToggleTask(task.id)}
                              aria-label={task.done ? 'Отбележи като незавършена' : 'Отбележи като готова'}
                              className={`mt-0.5 flex h-5 w-5 sm:h-4 sm:w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                                task.done
                                  ? 'border-[#3A5A40] bg-[#3A5A40] text-[#FFFDF9]'
                                  : 'border-[#9B8C7B] hover:border-[#3A5A40]'
                              }`}
                            >
                              {task.done && <Check className="h-3 w-3 sm:h-2.5 sm:w-2.5 stroke-[3]" />}
                            </button>

                            <div className="flex-1 min-w-0">
                              <p
                                className={`text-sm leading-snug ${
                                  task.done
                                    ? 'line-through decoration-[#9E4B4B]/60 text-[#6B6056]'
                                    : 'text-[#26201B] font-medium'
                                }`}
                              >
                                {task.title}
                              </p>
                              <p className="text-[11px] text-[#6B6056]">
                                <span className={`font-semibold ${meta.colorClass}`}>
                                  {meta.shortLabel}
                                </span>
                                <span aria-hidden="true"> · </span>
                                {CATEGORY_LABELS[task.category]}
                                {task.startHour !== null && (
                                  <>
                                    <span aria-hidden="true"> · </span>
                                    <span className="font-mono-tabular">
                                      {formatTimeSlot(task.startHour, task.startMinute)}
                                    </span>
                                  </>
                                )}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => onDeleteTask(task.id)}
                              title="Изтрий"
                              className="inline-flex h-9 w-9 sm:h-6 sm:w-6 items-center justify-center rounded text-[#6B6056] hover:bg-[#F6E7E7] hover:text-[#9E4B4B] shrink-0"
                            >
                              <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  <form
                    onSubmit={(e) => handleQuickWeekAdd(dateKey, e)}
                    className="flex items-center gap-2 pt-2 border-t border-dashed border-[#D5C9B8]"
                  >
                    <input
                      type="text"
                      value={weekDrafts[dateKey] || ''}
                      onChange={(e) =>
                        setWeekDrafts((prev) => ({ ...prev, [dateKey]: e.target.value }))
                      }
                      placeholder="Добави за този ден..."
                      className="flex-1 min-w-0 bg-transparent border-b border-transparent focus:border-[#3A5A40] py-1.5 sm:py-1 text-base sm:text-xs text-[#26201B] placeholder:text-[#6B6056]/65 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="inline-flex h-9 w-9 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-md bg-[#E8EFE8] text-[#3A5A40] hover:bg-[#3A5A40] hover:text-[#FFFDF9] transition-colors"
                      aria-label={`Добави задача за ${dayDate}`}
                    >
                      <Plus className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                    </button>
                  </form>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* MONTHLY VIEW — Desk Calendar Grid + Selected Day Notebook Sheet */}
      {mode === 'month' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Calendar Grid */}
          <section className="lg:col-span-7 rounded-xl border border-[#E2D8C7] bg-[#FFFDF8] p-3 sm:p-6 space-y-3 sm:space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E6DDD0] print:hidden">
              <p className="text-xs font-medium text-[#6B6056]">
                Избери дата, за да видиш или добавиш задачи
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={exportingMonth}
                  onClick={() => void handleExportMonthPng()}
                  className="inline-flex h-9 sm:h-8 items-center gap-1 rounded-md border border-[#E2D8C7] bg-[#FFFDF9] px-2.5 text-[11px] font-semibold text-[#26201B] hover:bg-[#F2ECE2] disabled:opacity-60 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5 text-[#3A5A40]" />
                  {exportingMonth ? 'Подготвям...' : 'PNG'}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex h-9 sm:h-8 items-center gap-1 rounded-md border border-[#E2D8C7] bg-[#FFFDF9] px-2.5 text-[11px] font-semibold text-[#26201B] hover:bg-[#F2ECE2] whitespace-nowrap"
                >
                  <Printer className="h-3.5 w-3.5 text-[#6B6056]" />
                  PDF
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[#6B6056]">
              {WEEKDAY_SHORT.map((wd) => (
                <div key={wd} className="py-1">
                  {wd}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {monthCells.map((cell) => {
                const cellTasks = tasksByDate[cell.dateKey] ?? [];
                const cellClasses = classesByWeekday[getWeekdayNumber(cell.dateKey)] ?? [];
                const isToday = cell.dateKey === todayKey;
                const isSelected = cell.dateKey === selectedDateKey;
                const hasTop = cellTasks.some((t) => t.priority === 'top' && !t.done);
                const pendingCount = cellTasks.filter((t) => !t.done).length;

                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    onClick={() => setSelectedDateKey(cell.dateKey)}
                    className={`min-h-[48px] sm:min-h-[78px] rounded-lg border p-1.5 sm:p-2 text-left flex flex-col justify-between transition-colors ${
                      isSelected
                        ? 'border-[#3A5A40] bg-[#E8EFE8]/70'
                        : isToday
                        ? 'border-[#C2883A] bg-[#F6ECDB]/55'
                        : cell.inMonth
                        ? 'border-[#E6DDD0] bg-[#FAF7F2]/60 hover:bg-[#F2ECE2]/70'
                        : 'border-transparent bg-transparent text-[#6B6056]/45 hover:bg-[#FAF7F2]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-0.5">
                      <span
                        className={`font-mono-tabular text-xs font-semibold ${
                          isToday
                            ? 'text-[#8F6023]'
                            : cell.inMonth
                            ? 'text-[#26201B]'
                            : 'text-[#6B6056]/50'
                        }`}
                      >
                        {cell.dayNum}
                      </span>
                      {pendingCount > 0 && (
                        <span
                          className={`font-mono-tabular text-[10px] font-semibold ${
                            hasTop ? 'text-[#9E4B4B]' : 'text-[#3A5A40]'
                          }`}
                        >
                          {pendingCount}
                        </span>
                      )}
                    </div>

                    {(cellTasks.length > 0 || cellClasses.length > 0) && (
                      <>
                        <span
                          className={`sm:hidden h-1 w-1 rounded-full ${
                            hasTop ? 'bg-[#9E4B4B]' : cellTasks.length > 0 ? 'bg-[#3A5A40]' : 'bg-[#C2883A]'
                          }`}
                          aria-hidden="true"
                        />
                        <p className="hidden sm:block text-[10px] leading-tight text-[#6B6056] line-clamp-2">
                          {cellTasks[0]?.title || `${cellClasses[0].title}`}
                        </p>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Selected Day Notebook Sheet */}
          <section className="lg:col-span-5 notebook-sheet rounded-xl border border-[#E2D8C7] overflow-hidden">
            <div className="notebook-holes" aria-hidden="true">
              {Array.from({ length: 6 }).map((_, i) => (
                <span key={i} className="notebook-hole" />
              ))}
            </div>

            <div className="pl-[34px] sm:pl-[66px] pr-3.5 sm:pr-5 py-5 sm:py-6 space-y-5">
              <div className="space-y-1 border-b border-[#E2D8C7] pb-3">
                <p className="text-[11px] font-medium text-[#8B7D6E] flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5" />
                  {selectedDateKey === todayKey
                    ? 'Днешният лист'
                    : selectedDateKey > todayKey
                    ? 'Ще се появи в „Днес“ на тази дата'
                    : 'Минал ден'}
                </p>
                <h2 className="font-display italic text-xl font-semibold text-[#26201B] capitalize">
                  {formatBulgarianDate(selectedDateKey)}
                </h2>
              </div>

              {(classesByWeekday[getWeekdayNumber(selectedDateKey)] ?? []).length > 0 && (
                <div className="rounded-md bg-[#F2ECE2]/65 border border-[#E2D8C7] px-3 py-2 space-y-1">
                  <p className="text-[11px] font-semibold text-[#5E5245] flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5 text-[#3A5A40]" />
                    По програма
                  </p>
                  <ul className="space-y-0.5">
                    {(classesByWeekday[getWeekdayNumber(selectedDateKey)] ?? []).map((cls) => (
                      <li key={cls.id} className="text-xs text-[#26201B]">
                        <span className="font-mono-tabular text-[#3A5A40] mr-1.5">
                          {formatTimeSlot(cls.startHour, cls.startMinute)}
                        </span>
                        {cls.title} · <span className="text-[#6B6056]">{CLASS_KIND_LABELS[cls.kind]}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <form onSubmit={handleMonthAdd} className="space-y-3 pb-4 border-b border-dashed border-[#D5C9B8]">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="напр. Изпит по медийна етика"
                  className="w-full rounded-none border-b border-[#CBBCA6] bg-transparent px-1 py-2.5 sm:py-2 text-base sm:text-sm text-[#26201B] placeholder:text-[#6B6056]/65 focus:border-[#3A5A40] focus:outline-none"
                />

                <div className="grid grid-cols-2 gap-2.5 text-[11px] text-[#6B6056]">
                  <label className="space-y-1">
                    <span>Колко е спешно?</span>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as TaskPriority)}
                      className="w-full rounded-md border border-[#E2D8C7] bg-[#FAF7F2]/80 px-2 py-2.5 sm:py-1.5 text-sm sm:text-xs text-[#26201B]"
                    >
                      <option value="top">Приоритет</option>
                      <option value="important">Важно</option>
                      <option value="optional">Ако остане време</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span>Каква е задачата?</span>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as TaskCategory)}
                      className="w-full rounded-md border border-[#E2D8C7] bg-[#FAF7F2]/80 px-2 py-2.5 sm:py-1.5 text-sm sm:text-xs text-[#26201B]"
                    >
                      <option value="study">Лекции и изпити</option>
                      <option value="project">Кампании и проекти</option>
                      <option value="personal">Лично</option>
                      <option value="break">Почивка</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span>Колко време?</span>
                    <select
                      value={duration}
                      onChange={(e) => setDuration(Number(e.target.value))}
                      className="w-full rounded-md border border-[#E2D8C7] bg-[#FAF7F2]/80 px-2 py-2.5 sm:py-1.5 text-sm sm:text-xs font-mono-tabular text-[#26201B]"
                    >
                      <option value={15}>15 минути</option>
                      <option value={25}>25 минути</option>
                      <option value={45}>45 минути</option>
                      <option value={60}>1 час</option>
                      <option value={90}>1 ч и 30 мин</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span>Час (по желание)</span>
                    <select
                      value={startHour}
                      onChange={(e) => setStartHour(e.target.value)}
                      className="w-full rounded-md border border-[#E2D8C7] bg-[#FAF7F2]/80 px-2 py-2.5 sm:py-1.5 text-sm sm:text-xs font-mono-tabular text-[#26201B]"
                    >
                      <option value="">Без час</option>
                      {Array.from({ length: 15 }, (_, i) => i + 8).map((h) => (
                        <option key={h} value={h}>
                          {String(h).padStart(2, '0')}:00
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#3A5A40] px-4 py-2.5 sm:py-2 text-sm sm:text-xs font-semibold text-[#FFFDF9] hover:bg-[#2F4934] transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  Добави за тази дата
                </button>
              </form>

              <div className="space-y-2">
                {selectedTasks.length === 0 ? (
                  <p className="text-xs text-[#6B6056] py-4 text-center">
                    Няма планирани задачи за този ден.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#E2D8C7]/80">
                    {selectedTasks.map((task) => {
                      const meta = PRIORITY_META[task.priority];
                      return (
                        <li key={task.id} className="py-2.5 space-y-1.5">
                          <div className="flex items-start gap-2.5">
                            <button
                              type="button"
                              onClick={() => onToggleTask(task.id)}
                              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                task.done
                                  ? 'border-[#3A5A40] bg-[#3A5A40] text-[#FFFDF9]'
                                  : 'border-[#9B8C7B]'
                              }`}
                            >
                              {task.done && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                            </button>
                            <div className="flex-1 min-w-0">
                              <p
                                className={`text-sm font-medium leading-snug ${
                                  task.done ? 'line-through text-[#6B6056]' : 'text-[#26201B]'
                                }`}
                              >
                                {task.title}
                              </p>
                              <p className="text-[11px] text-[#6B6056]">
                                <span className={`font-semibold ${meta.colorClass}`}>
                                  {meta.label}
                                </span>
                                <span aria-hidden="true"> · </span>
                                {CATEGORY_LABELS[task.category]}
                                <span aria-hidden="true"> · </span>
                                <span className="font-mono-tabular">{task.durationMinutes} мин</span>
                                {task.startHour !== null && (
                                  <>
                                    <span aria-hidden="true"> · </span>
                                    <span className="font-mono-tabular text-[#3A5A40]">
                                      в {formatTimeSlot(task.startHour, task.startMinute)}
                                    </span>
                                  </>
                                )}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onDeleteTask(task.id)}
                              className="inline-flex h-9 w-9 sm:h-7 sm:w-7 items-center justify-center rounded text-[#6B6056] hover:bg-[#F6E7E7] hover:text-[#9E4B4B]"
                            >
                              <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                            </button>
                          </div>

                          <div className="pl-6 flex items-center gap-2 text-[11px] text-[#6B6056]">
                            <span>Премести:</span>
                            <input
                              type="date"
                              value={task.date}
                              onChange={(e) => {
                                if (e.target.value) onMoveTaskDate(task.id, e.target.value);
                              }}
                              className="rounded border border-[#E2D8C7] bg-[#FAF7F2] px-1.5 py-0.5 text-[11px] font-mono-tabular text-[#26201B]"
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* RECURRING CLASSES VIEW */}
      {mode === 'classes' && (
        <RecurringClassesView
          classes={classes}
          onAddClass={onAddClass}
          onDeleteClass={onDeleteClass}
        />
      )}

      {/* MONTHLY / WEEKLY MEMORY COLLAGE */}
      {mode === 'memories' && (
        <MemoryCollageView
          periodMode={memoryPeriod}
          onChangePeriodMode={setMemoryPeriod}
          periodLabel={headerLabel}
          dateKeys={memoryPeriod === 'week' ? weekKeys : monthDateKeys}
          tasks={tasks}
          photos={photos}
          wraps={wraps}
          sparks={sparks}
        />
      )}
    </div>
  );
};
