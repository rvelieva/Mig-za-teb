import React, { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Plus,
  Play,
  CalendarPlus,
  CalendarCheck,
  X,
  GripVertical,
  ArrowRight,
  BookOpen,
} from 'lucide-react';
import {
  CalendarEventItem,
  RecurringClass,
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
} from '../lib/storage';

interface DailyTimelineViewProps {
  dateKey: string;
  tasks: Task[];
  todayClasses: RecurringClass[];
  calendarEvents: CalendarEventItem[];
  calendarConnected: boolean;
  onAddTask: (task: {
    title: string;
    priority: TaskPriority;
    category: TaskCategory;
    durationMinutes: number;
    startHour: number | null;
  }) => void;
  onToggleTask: (id: string) => void;
  onMoveTaskToHour: (id: string, hour: number | null) => void;
  onStartFocusTask: (task: Task) => void;
  onOpenCalendarModal: (task: Task) => void;
  onOpenTodayTab: () => void;
  onOpenPlanTab: () => void;
}

const HOURS = Array.from({ length: 15 }, (_, i) => i + 8); // 08:00 to 22:00

export const DailyTimelineView: React.FC<DailyTimelineViewProps> = ({
  dateKey,
  tasks,
  todayClasses,
  calendarEvents,
  calendarConnected,
  onAddTask,
  onToggleTask,
  onMoveTaskToHour,
  onStartFocusTask,
  onOpenCalendarModal,
  onOpenTodayTab,
  onOpenPlanTab,
}) => {
  const [currentHour, setCurrentHour] = useState(() => new Date().getHours());
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [dragOverHour, setDragOverHour] = useState<number | null>(null);

  const [quickTitle, setQuickTitle] = useState('');
  const [quickHour, setQuickHour] = useState<number>(() => {
    const h = new Date().getHours();
    return Math.min(22, Math.max(8, h));
  });
  const [quickDuration, setQuickDuration] = useState(45);

  useEffect(() => {
    const id = window.setInterval(() => setCurrentHour(new Date().getHours()), 60000);
    return () => window.clearInterval(id);
  }, []);

  const scheduledTasks = tasks.filter((t) => t.startHour !== null);
  const unscheduledTasks = tasks
    .filter((t) => t.startHour === null && !t.done)
    .sort((a, b) => {
      const pOrder: Record<TaskPriority, number> = { top: 0, important: 1, optional: 2 };
      return pOrder[a.priority] - pOrder[b.priority];
    });

  const timedEventsCount = calendarEvents.filter((ev) => !ev.isAllDay).length;

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    onAddTask({
      title: quickTitle.trim(),
      priority: 'important',
      category: 'study',
      durationMinutes: quickDuration,
      startHour: quickHour,
    });
    setQuickTitle('');
  };

  return (
    <div className="space-y-5 sm:space-y-6 animate-soft-in max-w-6xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#6B6056]">
            {formatBulgarianDate(dateKey)} · {scheduledTasks.length} в графика
            {todayClasses.length > 0 ? ` · ${todayClasses.length} по програма` : ''}
            {calendarConnected && timedEventsCount > 0 ? ` · ${timedEventsCount} от календара` : ''}
          </p>
          <h1 className="font-display italic text-2xl sm:text-3xl font-semibold text-[#26201B]">
            График за деня
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenTodayTab}
            className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 rounded-lg border border-[#D5C9B8] bg-[#FFFDF9] px-3.5 py-2 text-xs font-semibold text-[#26201B] hover:bg-[#F2ECE2] transition-colors whitespace-nowrap"
          >
            Към листа за днес
          </button>
          <button
            type="button"
            onClick={onOpenPlanTab}
            className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 rounded-lg bg-[#3A5A40] px-3.5 py-2 text-xs font-semibold text-[#FFFDF9] hover:bg-[#2F4934] transition-colors whitespace-nowrap"
          >
            Подреди с AI
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Main layout: Hourly timeline sheet + Unscheduled tasks drawer/column */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* Right/Top on mobile: Unscheduled tasks tray */}
        <aside className="lg:col-span-4 lg:order-2 space-y-5">
          {/* Quick add to hour */}
          <form
            onSubmit={handleQuickAdd}
            className="rounded-xl border border-[#E2D8C7] bg-[#FFFDF8] p-4 space-y-3"
          >
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#3A5A40]" />
              <h2 className="font-display italic text-base font-semibold text-[#26201B]">
                Добави директно в час
              </h2>
            </div>

            <input
              type="text"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="напр. Среща с екипа за PR"
              className="w-full rounded-none border-b border-[#CBBCA6] bg-transparent px-1 py-2 text-base sm:text-sm text-[#26201B] placeholder:text-[#6B6056]/65 focus:border-[#3A5A40] focus:outline-none"
            />

            <div className="grid grid-cols-2 gap-2.5 text-[11px] font-medium text-[#6B6056]">
              <label className="space-y-1">
                <span>Час</span>
                <select
                  value={quickHour}
                  onChange={(e) => setQuickHour(Number(e.target.value))}
                  className="w-full rounded-md border border-[#E2D8C7] bg-[#FAF7F2] px-2.5 py-2.5 sm:py-1.5 text-sm sm:text-xs font-mono-tabular text-[#26201B] focus:border-[#3A5A40] focus:outline-none"
                >
                  {HOURS.map((h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, '0')}:00
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span>Продължителност</span>
                <select
                  value={quickDuration}
                  onChange={(e) => setQuickDuration(Number(e.target.value))}
                  className="w-full rounded-md border border-[#E2D8C7] bg-[#FAF7F2] px-2.5 py-2.5 sm:py-1.5 text-sm sm:text-xs font-mono-tabular text-[#26201B] focus:border-[#3A5A40] focus:outline-none"
                >
                  <option value={15}>15 мин</option>
                  <option value={30}>30 мин</option>
                  <option value={45}>45 мин</option>
                  <option value={60}>1 час</option>
                  <option value={90}>1 ч 30 мин</option>
                </select>
              </label>
            </div>

            <button
              type="submit"
              className="w-full min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#3A5A40] px-4 py-2 text-sm sm:text-xs font-semibold text-[#FFFDF9] hover:bg-[#2F4934] transition-colors"
            >
              <Plus className="h-4 w-4" />
              Сложи в {String(quickHour).padStart(2, '0')}:00
            </button>
          </form>

          {/* Unscheduled tasks waiting to be placed */}
          <section className="rounded-xl border border-[#E2D8C7] bg-[#FFFDF8] p-4 space-y-3">
            <div className="flex items-baseline justify-between gap-2 border-b border-[#E2D8C7] pb-2">
              <div>
                <h2 className="font-display italic text-base font-semibold text-[#26201B]">
                  Чакат свой час
                </h2>
                <p className="text-[11px] text-[#6B6056]">
                  <span className="hidden lg:inline">Провлачи върху час или избери от списъка</span>
                  <span className="lg:hidden">Избери час, за да я добавиш долу</span>
                </p>
              </div>
              <span className="font-mono-tabular text-xs text-[#6B6056]">
                {unscheduledTasks.length}
              </span>
            </div>

            {unscheduledTasks.length === 0 ? (
              <p className="text-xs text-[#6B6056] py-2">
                {tasks.length === 0
                  ? 'Още нямаш задачи за днес — добави отгоре или в таб „Днес“.'
                  : 'Всички активни задачи за днес вече имат час.'}
              </p>
            ) : (
              <ul className="divide-y divide-[#E2D8C7]/75">
                {unscheduledTasks.map((task) => {
                  const meta = PRIORITY_META[task.priority];
                  return (
                    <li
                      key={task.id}
                      draggable
                      onDragStart={(e) => {
                        setDragTaskId(task.id);
                        e.dataTransfer.setData('text/plain', task.id);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onDragEnd={() => {
                        setDragTaskId(null);
                        setDragOverHour(null);
                      }}
                      className={`py-2.5 space-y-2 transition-opacity ${
                        dragTaskId === task.id ? 'opacity-45' : ''
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <span className="hidden lg:inline-flex mt-0.5 cursor-grab text-[#BFB19D] hover:text-[#6B6056]">
                          <GripVertical className="h-4 w-4" />
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-[#26201B] leading-snug">
                            {task.title}
                          </p>
                          <p className="text-[11px] text-[#6B6056]">
                            <span className={`font-semibold ${meta.colorClass}`}>
                              {meta.shortLabel}
                            </span>
                            <span aria-hidden="true"> · </span>
                            {CATEGORY_LABELS[task.category]}
                            <span aria-hidden="true"> · </span>
                            <span className="font-mono-tabular">{task.durationMinutes} мин</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 lg:pl-6">
                        <select
                          defaultValue=""
                          onChange={(e) => {
                            if (e.target.value !== '') {
                              onMoveTaskToHour(task.id, Number(e.target.value));
                              e.target.value = '';
                            }
                          }}
                          aria-label={`Насрочи ${task.title}`}
                          className="flex-1 min-w-0 rounded-md border border-[#E2D8C7] bg-[#FAF7F2] px-2.5 py-2 sm:py-1.5 text-sm sm:text-xs font-mono-tabular text-[#26201B] focus:border-[#3A5A40] focus:outline-none"
                        >
                          <option value="">Сложи в час...</option>
                          {HOURS.map((h) => (
                            <option key={h} value={h}>
                              {String(h).padStart(2, '0')}:00
                            </option>
                          ))}
                        </select>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Recurring classes summary chip */}
          {todayClasses.length > 0 && (
            <section className="hidden lg:block rounded-xl border border-[#E2D8C7] bg-[#F2ECE2]/60 p-4 space-y-2">
              <p className="text-xs font-semibold text-[#5E5245] flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5 text-[#3A5A40]" />
                По програма днес
              </p>
              <ul className="space-y-1.5">
                {todayClasses.map((cls) => (
                  <li key={cls.id} className="text-xs text-[#26201B] flex items-baseline justify-between gap-2">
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
            </section>
          )}
        </aside>

        {/* Left/Main: Hourly Lined Notebook Sheet */}
        <section className="lg:col-span-8 lg:order-1 notebook-sheet rounded-xl border border-[#E2D8C7] overflow-hidden">
          <div className="notebook-holes" aria-hidden="true">
            {Array.from({ length: 12 }).map((_, i) => (
              <span key={i} className="notebook-hole" />
            ))}
          </div>

          <div className="pl-[34px] sm:pl-[68px] pr-3.5 sm:pr-7 py-5 sm:py-6 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-[#E2D8C7]">
              <div>
                <h2 className="font-display italic text-xl font-semibold text-[#26201B]">
                  По часове
                </h2>
                <p className="text-xs text-[#6B6056]">
                  <span className="hidden lg:inline">Провлачи задачите отдясно върху избран час или ги мести директно</span>
                  <span className="lg:hidden">Натисни върху часа, за да го промениш, или добави нова задача отгоре</span>
                </p>
              </div>
              {calendarConnected && (
                <span className="text-xs font-medium text-[#3A5A40]">
                  Google Calendar · {calendarEvents.length} събития
                </span>
              )}
            </div>

            <div className="divide-y divide-[#E2D8C7]">
              {HOURS.map((hour) => {
                const slotTasks = tasks.filter((t) => t.startHour === hour);
                const slotEvents = calendarEvents.filter(
                  (ev) => !ev.isAllDay && ev.startHour === hour
                );
                const slotClasses = todayClasses.filter((cls) => cls.startHour === hour);
                const isDropTarget = dragOverHour === hour;
                const isNow = hour === currentHour;
                const isEmpty =
                  slotTasks.length === 0 && slotEvents.length === 0 && slotClasses.length === 0;

                return (
                  <div
                    key={hour}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverHour(hour);
                    }}
                    onDragLeave={() => {
                      if (dragOverHour === hour) setDragOverHour(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const droppedId = e.dataTransfer.getData('text/plain') || dragTaskId;
                      if (droppedId) onMoveTaskToHour(droppedId, hour);
                      setDragOverHour(null);
                      setDragTaskId(null);
                    }}
                    className={`flex gap-2.5 sm:gap-4 py-3 px-1.5 sm:px-2.5 min-h-[54px] transition-colors rounded-md ${
                      isDropTarget
                        ? 'bg-[#E8EFE8]'
                        : isNow
                        ? 'bg-[#FCF4D9]/55'
                        : 'hover:bg-[#FAF7F2]/80'
                    }`}
                  >
                    <div className="w-12 sm:w-14 shrink-0 pt-0.5 flex flex-col">
                      <span
                        className={`font-mono-tabular text-xs font-medium ${
                          isNow ? 'text-[#8F6023] font-semibold' : 'text-[#6B6056]'
                        }`}
                      >
                        {String(hour).padStart(2, '0')}:00
                      </span>
                      {isNow && (
                        <span className="text-[10px] font-semibold text-[#8F6023] leading-tight">
                          сега
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 space-y-2">
                      {slotClasses.map((cls) => (
                        <div
                          key={cls.id}
                          className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 rounded-lg border border-[#CBBCA6] bg-[#EFE7DA]/90 px-3 py-2 text-xs"
                        >
                          <span className="font-semibold text-[#26201B]">
                            {cls.title}
                            {cls.room ? ` · ${cls.room}` : ''}
                          </span>
                          <span className="font-mono-tabular text-[#5E5245] shrink-0">
                            {CLASS_KIND_LABELS[cls.kind]} · {cls.durationMinutes} мин
                          </span>
                        </div>
                      ))}

                      {slotEvents.map((ev) => (
                        <div
                          key={ev.id}
                          className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 rounded-lg border border-[#D5C9B8] bg-[#F2ECE2] px-3 py-2 text-xs"
                        >
                          <span className="font-medium text-[#26201B]">{ev.title}</span>
                          <span className="font-mono-tabular text-[#6B6056] shrink-0">
                            Календар · {ev.durationMinutes} мин
                          </span>
                        </div>
                      ))}

                      {slotTasks.map((t) => (
                        <div
                          key={t.id}
                          draggable
                          onDragStart={(e) => {
                            setDragTaskId(t.id);
                            e.dataTransfer.setData('text/plain', t.id);
                          }}
                          className={`rounded-lg border px-3 py-2 text-xs space-y-2 transition-colors ${
                            t.done
                              ? 'border-[#E6DDD0] bg-[#FAF7F2] text-[#6B6056]'
                              : t.category === 'break'
                              ? 'border-[#E6DDD0] bg-[#F6ECDB]/80 text-[#5A421D]'
                              : 'border-[#3A5A40]/25 bg-[#E8EFE8]/80 text-[#26201B]'
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <button
                              type="button"
                              onClick={() => onToggleTask(t.id)}
                              aria-label={t.done ? 'Отбележи като незавършена' : 'Отбележи като готова'}
                              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors ${
                                t.done
                                  ? 'border-[#3A5A40] bg-[#3A5A40] text-[#FFFDF9]'
                                  : 'border-[#7E8F7F] bg-[#FFFDF9] hover:border-[#3A5A40]'
                              }`}
                            >
                              {t.done && <Check className="h-3 w-3 stroke-[3]" />}
                            </button>

                            <div className="flex-1 min-w-0">
                              <p
                                className={`text-sm font-semibold leading-snug ${
                                  t.done ? 'line-through decoration-[#9E4B4B]/60 text-[#6B6056]' : ''
                                }`}
                              >
                                {t.title}
                              </p>
                              <p className="text-[11px] text-[#6B6056]">
                                {CATEGORY_LABELS[t.category]} ·{' '}
                                <span className="font-mono-tabular">{t.durationMinutes} мин</span>
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => onMoveTaskToHour(t.id, null)}
                              title="Махни от графика"
                              aria-label={`Махни ${t.title} от графика`}
                              className="inline-flex h-8 w-8 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-md text-[#6B6056] hover:bg-[#26201B]/10 hover:text-[#9E4B4B]"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pl-7">
                            <select
                              value={t.startHour ?? hour}
                              onChange={(e) => onMoveTaskToHour(t.id, Number(e.target.value))}
                              aria-label={`Промени часа за ${t.title}`}
                              className="rounded border border-[#D5C9B8] bg-[#FFFDF9] px-1.5 py-1 text-[11px] font-mono-tabular text-[#26201B] focus:border-[#3A5A40] focus:outline-none"
                            >
                              {HOURS.map((h) => (
                                <option key={h} value={h}>
                                  {String(h).padStart(2, '0')}:00
                                </option>
                              ))}
                            </select>

                            {!t.done && (
                              <button
                                type="button"
                                onClick={() => onStartFocusTask(t)}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3A5A40] hover:underline underline-offset-2 whitespace-nowrap"
                              >
                                <Play className="h-3 w-3" />
                                Таймер
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => onOpenCalendarModal(t)}
                              className={`inline-flex items-center gap-1 text-[11px] font-medium whitespace-nowrap ${
                                t.calendarEventId
                                  ? 'text-[#3A5A40]'
                                  : 'text-[#6B6056] hover:text-[#26201B]'
                              }`}
                            >
                              {t.calendarEventId ? (
                                <CalendarCheck className="h-3 w-3" />
                              ) : (
                                <CalendarPlus className="h-3 w-3" />
                              )}
                              {t.calendarEventId ? 'В календара' : 'Календар'}
                            </button>
                          </div>
                        </div>
                      ))}

                      {isEmpty && isDropTarget && (
                        <span className="text-xs text-[#3A5A40] font-medium">
                          Пусни тук за {String(hour).padStart(2, '0')}:00
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
