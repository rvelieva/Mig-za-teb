import React, { useState } from 'react';
import {
  Plus,
  Check,
  Trash2,
  CalendarPlus,
  CalendarCheck,
  Play,
  ListTree,
  Clock,
  ArrowRight,
  Loader2,
  ChevronDown,
  ChevronRight,
  Download,
  Printer,
  BookOpen,
} from 'lucide-react';
import {
  DailyReward,
  DailySpark,
  DayPhoto,
  EnergyLevel,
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
  ENERGY_OPTIONS,
  POMODORO_MODES,
  PRIORITY_META,
  formatBulgarianDate,
  formatTimeSlot,
} from '../lib/storage';
import { downloadDayNotebookPng } from '../lib/imageUtils';
import { FortuneCard } from './FortuneCard';
import { PhotoOfDayCard } from './PhotoOfDayCard';
import { StickyNotesBar } from './StickyNotesBar';
import { DailyRewardWidget } from './DailyRewardWidget';

interface TodayViewProps {
  dateKey: string;
  energyLevel: EnergyLevel;
  onChangeEnergy: (level: EnergyLevel) => void;
  tasks: Task[];
  spark: DailySpark | null;
  sparkLoading: boolean;
  sparkError: string | null;
  onRevealSpark: () => void;
  onRefreshSpark: () => void;
  photo: DayPhoto | null;
  onSavePhoto: (photo: DayPhoto) => void;
  onDeletePhoto: () => void;
  onAddTask: (task: {
    title: string;
    priority: TaskPriority;
    category: TaskCategory;
    durationMinutes: number;
    startHour: number | null;
  }) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onMoveTaskToHour: (id: string, hour: number | null) => void;
  onBreakdownTask: (task: Task) => Promise<string | null>;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onStartFocusTask: (task: Task) => void;
  onOpenCalendarModal: (task: Task) => void;
  onOpenPlanTab: () => void;
  onOpenTimelineTab: () => void;
  todayClasses: RecurringClass[];
  stickyNotes: StickyNote[];
  onAddStickyNote: (input: {
    title: string;
    dueDate: string;
    tone: StickyTone;
    note?: string;
  }) => void;
  onDeleteStickyNote: (id: string) => void;
  onBreakdownStickyNote: (note: StickyNote) => Promise<void>;
  dailyReward: DailyReward | null;
  onSaveReward: (label: string) => void;
  onClaimReward: () => void;
  onClearReward: () => void;
  userName: string;
  onSaveUserName: (name: string) => void;
}

const HERO_IMAGE = '/src/assets/images/morning_desk_hero_1797696241525.jpg';
const HOURS = Array.from({ length: 15 }, (_, i) => i + 8); // 08:00 to 22:00

export const TodayView: React.FC<TodayViewProps> = ({
  dateKey,
  energyLevel,
  onChangeEnergy,
  tasks,
  spark,
  sparkLoading,
  sparkError,
  onRevealSpark,
  onRefreshSpark,
  photo,
  onSavePhoto,
  onDeletePhoto,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onMoveTaskToHour,
  onBreakdownTask,
  onToggleSubtask,
  onStartFocusTask,
  onOpenCalendarModal,
  onOpenPlanTab,
  onOpenTimelineTab,
  todayClasses,
  stickyNotes,
  onAddStickyNote,
  onDeleteStickyNote,
  onBreakdownStickyNote,
  dailyReward,
  onSaveReward,
  onClaimReward,
  onClearReward,
  userName,
  onSaveUserName,
}) => {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('important');
  const [category, setCategory] = useState<TaskCategory>('study');
  const [duration, setDuration] = useState(45);
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
  const [breakingId, setBreakingId] = useState<string | null>(null);
  const [breakdownTips, setBreakdownTips] = useState<Record<string, string>>({});
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [confettiTaskId, setConfettiTaskId] = useState<string | null>(null);
  const [exportingDay, setExportingDay] = useState(false);
  const [nameDraft, setNameDraft] = useState('');

  const todayTasks = tasks
    .filter((t) => priorityFilter === 'all' || t.priority === priorityFilter)
    .sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      const pOrder: Record<TaskPriority, number> = { top: 0, important: 1, optional: 2 };
      if (pOrder[a.priority] !== pOrder[b.priority]) return pOrder[a.priority] - pOrder[b.priority];
      return (a.startHour ?? 99) - (b.startHour ?? 99);
    });

  const completedCount = tasks.filter((t) => t.done).length;
  const activeEnergy = ENERGY_OPTIONS.find((e) => e.id === energyLevel) ?? ENERGY_OPTIONS[2];
  const recommendedRhythm = POMODORO_MODES[activeEnergy.recommendedMode];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddTask({
      title: title.trim(),
      priority,
      category,
      durationMinutes: duration,
      startHour: null,
    });
    setTitle('');
  };

  const handleToggleWithFeedback = (task: Task) => {
    if (!task.done && task.priority === 'top') {
      setConfettiTaskId(task.id);
      setTimeout(() => setConfettiTaskId(null), 900);
    }
    onToggleTask(task.id);
  };

  const handleBreakdown = async (task: Task) => {
    setBreakingId(task.id);
    setExpandedIds((prev) => ({ ...prev, [task.id]: true }));
    try {
      const tip = await onBreakdownTask(task);
      if (tip) {
        setBreakdownTips((prev) => ({ ...prev, [task.id]: tip }));
      }
    } finally {
      setBreakingId(null);
    }
  };

  const handleExportDayPng = async () => {
    setExportingDay(true);
    try {
      await downloadDayNotebookPng({
        dateLabel: formatBulgarianDate(dateKey),
        tasks: tasks.map((t) => ({
          title: t.title,
          done: t.done,
          time: t.startHour !== null ? formatTimeSlot(t.startHour, t.startMinute) : undefined,
          priorityLabel: PRIORITY_META[t.priority].label,
        })),
        classes: todayClasses.map((c) => ({
          title: c.title,
          time: formatTimeSlot(c.startHour, c.startMinute),
          kindLabel: CLASS_KIND_LABELS[c.kind],
        })),
        rewardLabel: dailyReward?.label ?? null,
        rewardClaimed: dailyReward?.claimed ?? false,
        quote: spark?.quote ?? null,
        quoteAuthor: spark?.quoteAuthor ?? null,
        photoDataUrl: photo?.dataUrl ?? null,
      });
    } finally {
      setExportingDay(false);
    }
  };

  return (
    <div className="space-y-6 animate-soft-in">
      {/* Editorial Morning Banner + Energy Check-in */}
      <section className="relative overflow-hidden rounded-xl border border-[#E6DDD0] bg-[#FFFDF9] print:hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-4 sm:p-6 lg:p-7 flex flex-col justify-between gap-4 sm:gap-5">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#6B6056]">
                {formatBulgarianDate(dateKey)} · {completedCount}/{tasks.length} готови
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#26201B] text-balance leading-tight">
                {userName ? `Подреди деня си, ${userName}` : 'Подреди деня си спокойно'}
              </h1>
              <p className="text-sm text-[#6B6056] max-w-xl">
                {activeEnergy.hint}. Препоръчан ритъм:{' '}
                <span className="font-mono-tabular text-[#26201B] font-medium">
                  {recommendedRhythm.focusMin} мин фокус / {recommendedRhythm.breakMin} мин почивка
                </span>
                .
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-[#6B6056]">Как си с енергията?</p>
              <div className="grid grid-cols-2 sm:inline-flex flex-wrap items-center gap-1 rounded-lg bg-[#F2ECE2] p-1 w-full sm:w-auto">
                {ENERGY_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeEnergy(opt.id)}
                    className={`min-h-[40px] sm:min-h-0 rounded-md px-3 py-2 sm:py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      energyLevel === opt.id
                        ? 'bg-[#FFFDF9] text-[#26201B] shadow-sm'
                        : 'text-[#6B6056] hover:text-[#26201B]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {!userName && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = nameDraft.trim();
                  if (!clean) return;
                  onSaveUserName(clean);
                  setNameDraft('');
                }}
                className="flex flex-wrap items-center gap-2 pt-1 max-w-sm"
              >
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  placeholder="Как да ти казвам? (по желание)"
                  maxLength={32}
                  aria-label="Твоето малко име"
                  className="flex-1 min-w-[180px] rounded-none border-b border-[#CBBCA6] bg-transparent px-0.5 py-1.5 text-sm text-[#26201B] placeholder:text-[#6B6056]/65 focus:border-[#3A5A40] focus:outline-none"
                />
                <button
                  type="submit"
                  className="min-h-[36px] sm:min-h-0 rounded-md border border-[#D5C9B8] bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold text-[#26201B] hover:bg-[#F2ECE2] transition-colors whitespace-nowrap shrink-0"
                >
                  Запази
                </button>
              </form>
            )}
          </div>

          <div className="hidden lg:block lg:col-span-5 relative min-h-[200px] bg-[#F2ECE2]">
            <img
              src={HERO_IMAGE}
              alt="Слънчево студентско бюро с отворен бележник и кафе"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>
        </div>
      </section>

      {/* Pinned countdown sticky notes */}
      <StickyNotesBar
        todayKey={dateKey}
        notes={stickyNotes}
        onAddNote={onAddStickyNote}
        onDeleteNote={onDeleteStickyNote}
        onBreakdownNote={onBreakdownStickyNote}
      />

      {/* Main 2-column workspace */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left: Tasks Notebook Sheet */}
        <div className="md:col-span-7 space-y-6">
          {/* Tasks Card — Lined Notebook Sheet */}
          <section className="notebook-sheet rounded-xl border border-[#E2D8C7] overflow-hidden">
            {/* Minimal binder holes along left margin */}
            <div className="notebook-holes" aria-hidden="true">
              {Array.from({ length: 8 }).map((_, i) => (
                <span key={i} className="notebook-hole" />
              ))}
            </div>

            <div className="pl-[34px] sm:pl-[52px] xl:pl-[68px] pr-3.5 sm:pr-6 xl:pr-7 py-5 sm:py-6 space-y-5">
              <div className="space-y-3 border-b border-[#E2D8C7] pb-4">
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-end justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-[11px] font-medium text-[#8B7D6E]">
                      Лист за днес · {formatBulgarianDate(dateKey)}
                    </p>
                    <h2 className="font-display italic text-2xl sm:text-[26px] font-semibold text-[#26201B] leading-none">
                      Какво имаш да свършиш
                    </h2>
                    <p className="text-xs text-[#6B6056]">
                      {tasks.length === 0
                        ? 'Напиши първия ред или остави AI да подреди плана ти.'
                        : `${completedCount} от ${tasks.length} отметнати`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 print:hidden">
                    <div className="inline-flex max-w-full overflow-x-auto no-scrollbar items-center gap-1 rounded-lg bg-[#F2ECE2]/90 p-1">
                      {(['all', 'top', 'important', 'optional'] as const).map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setPriorityFilter(f)}
                          className={`min-h-[34px] sm:min-h-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            priorityFilter === f
                              ? 'bg-[#FFFDF9] text-[#26201B] shadow-sm'
                              : 'text-[#6B6056] hover:text-[#26201B]'
                          }`}
                        >
                          {f === 'all' ? 'Всички' : PRIORITY_META[f].shortLabel}
                        </button>
                      ))}
                    </div>

                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={exportingDay}
                        onClick={() => void handleExportDayPng()}
                        title="Свали страницата като снимка (PNG)"
                        className="inline-flex h-9 sm:h-8 items-center gap-1 rounded-md border border-[#E2D8C7] bg-[#FFFDF9] px-2.5 text-[11px] font-semibold text-[#26201B] hover:bg-[#F2ECE2] disabled:opacity-60 whitespace-nowrap"
                      >
                        <Download className="h-3.5 w-3.5 text-[#3A5A40]" />
                        <span>PNG</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        title="Печат или запазване като PDF"
                        className="inline-flex h-9 sm:h-8 items-center gap-1 rounded-md border border-[#E2D8C7] bg-[#FFFDF9] px-2.5 text-[11px] font-semibold text-[#26201B] hover:bg-[#F2ECE2] whitespace-nowrap"
                      >
                        <Printer className="h-3.5 w-3.5 text-[#6B6056]" />
                        <span>PDF</span>
                      </button>
                    </div>
                  </div>
                </div>

                {tasks.length > 0 && (
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFE7DA]">
                    <div
                      className="h-full rounded-full bg-[#3A5A40] transition-all duration-300"
                      style={{
                        width: `${Math.round((completedCount / Math.max(1, tasks.length)) * 100)}%`,
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Today's recurring classes strip (auto-populated from weekly schedule) */}
              {todayClasses.length > 0 && (
                <div className="rounded-lg border border-[#D5C9B8]/80 bg-[#F2ECE2]/55 px-3.5 py-2.5 space-y-1.5">
                  <p className="text-[11px] font-semibold text-[#5E5245] flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5 text-[#3A5A40]" />
                    По програма днес
                  </p>
                  <ul className="space-y-1">
                    {todayClasses.map((cls) => (
                      <li key={cls.id} className="text-xs text-[#26201B] flex flex-wrap items-baseline gap-x-2">
                        <span className="font-mono-tabular font-semibold text-[#3A5A40]">
                          {formatTimeSlot(cls.startHour, cls.startMinute)}
                        </span>
                        <span className="font-medium">{cls.title}</span>
                        <span className="text-[#6B6056]">
                          · {CLASS_KIND_LABELS[cls.kind]}
                          {cls.room ? ` · ${cls.room}` : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Plain-language Quick Add Strip */}
              <form onSubmit={handleSubmit} className="space-y-3 pb-4 border-b border-dashed border-[#D5C9B8] print:hidden">
                <label htmlFor="new-task-input" className="block text-xs font-semibold text-[#26201B]">
                  Запиши нова задача
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-2">
                  <input
                    id="new-task-input"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="напр. Подготви слайдове за PR кампанията"
                    className="flex-1 min-w-0 rounded-none border-b border-[#CBBCA6] bg-transparent px-1 py-2.5 sm:py-2 text-base sm:text-sm text-[#26201B] placeholder:text-[#6B6056]/65 focus:border-[#3A5A40] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex min-h-[44px] sm:min-h-0 items-center justify-center gap-1.5 rounded-lg bg-[#3A5A40] px-4 py-2.5 sm:py-2 text-sm sm:text-xs font-semibold text-[#FFFDF9] hover:bg-[#2F4934] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                    Добави
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-1 xl:grid-cols-3 gap-2.5 pt-1">
                  <label className="space-y-1 text-[11px] font-medium text-[#6B6056]">
                    <span>Колко е спешно?</span>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as TaskPriority)}
                      className="w-full rounded-md border border-[#E2D8C7] bg-[#FAF7F2]/80 px-2.5 py-2.5 sm:py-1.5 text-sm sm:text-xs font-medium text-[#26201B] focus:border-[#3A5A40] focus:outline-none"
                    >
                      <option value="top">Приоритет</option>
                      <option value="important">Важно</option>
                      <option value="optional">Ако остане време</option>
                    </select>
                  </label>

                  <label className="space-y-1 text-[11px] font-medium text-[#6B6056]">
                    <span>Каква е задачата?</span>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as TaskCategory)}
                      className="w-full rounded-md border border-[#E2D8C7] bg-[#FAF7F2]/80 px-2.5 py-2.5 sm:py-1.5 text-sm sm:text-xs font-medium text-[#26201B] focus:border-[#3A5A40] focus:outline-none"
                    >
                      <option value="study">Лекции и изпити</option>
                      <option value="project">Кампании и проекти</option>
                      <option value="personal">Лично</option>
                      <option value="break">Почивка</option>
                    </select>
                  </label>

                  <label className="space-y-1 text-[11px] font-medium text-[#6B6056]">
                    <span>Колко време?</span>
                    <select
                      value={duration}
                      onChange={(e) => setDuration(Number(e.target.value))}
                      className="w-full rounded-md border border-[#E2D8C7] bg-[#FAF7F2]/80 px-2.5 py-2.5 sm:py-1.5 text-sm sm:text-xs font-mono-tabular text-[#26201B] focus:border-[#3A5A40] focus:outline-none"
                    >
                      <option value={15}>15 минути</option>
                      <option value={25}>25 минути</option>
                      <option value={45}>45 минути</option>
                      <option value={60}>1 час</option>
                      <option value={90}>1 ч и 30 мин</option>
                    </select>
                  </label>
                </div>
              </form>

              {/* Ruled Notebook Task Area */}
              <div className="notebook-ruled min-h-[216px]">
                {todayTasks.length === 0 ? (
                  <div className="py-12 text-center space-y-3">
                    <p className="font-display italic text-xl text-[#26201B]">
                      {tasks.length === 0 ? 'Чист лист за днес' : 'Няма задачи в тази група'}
                    </p>
                    <p className="text-sm text-[#6B6056] max-w-sm mx-auto">
                      {tasks.length === 0
                        ? 'Добави презентация, лекция или нещо лично — или дай на AI да подреди деня ти.'
                        : 'Превключи на „Всички“, за да видиш останалите си задачи.'}
                    </p>
                    {tasks.length === 0 && (
                      <button
                        type="button"
                        onClick={onOpenPlanTab}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#D5C9B8] bg-[#FFFDF9] px-4 py-2 text-xs font-semibold text-[#26201B] hover:bg-[#F2ECE2] transition-colors"
                      >
                        Подреди деня с AI
                      </button>
                    )}
                  </div>
                ) : (
                  <ul className="divide-y divide-[#E2D8C7]/85">
                    {todayTasks.map((task, idx) => {
                      const isExpanded = Boolean(expandedIds[task.id]);
                      const hasSubtasks = task.subtasks.length > 0;
                      const meta = PRIORITY_META[task.priority];

                      return (
                        <li
                          key={task.id}
                          className="relative py-4"
                        >
                          {/* Subtle confetti burst on completing a top task */}
                          {confettiTaskId === task.id && (
                            <div className="pointer-events-none absolute left-4 top-4 z-20" aria-hidden="true">
                              {[
                                { tx: '-30px', ty: '-26px', rot: '180deg', bg: '#3A5A40' },
                                { tx: '28px', ty: '-22px', rot: '-160deg', bg: '#C2883A' },
                                { tx: '4px', ty: '-36px', rot: '220deg', bg: '#9E4B4B' },
                                { tx: '-16px', ty: '24px', rot: '140deg', bg: '#C2883A' },
                                { tx: '24px', ty: '18px', rot: '-210deg', bg: '#3A5A40' },
                              ].map((p, pIdx) => (
                                <span
                                  key={pIdx}
                                  style={
                                    {
                                      '--tx': p.tx,
                                      '--ty': p.ty,
                                      '--rot': p.rot,
                                      backgroundColor: p.bg,
                                    } as React.CSSProperties
                                  }
                                  className="animate-confetti absolute h-1.5 w-1.5 rounded-sm"
                                />
                              ))}
                            </div>
                          )}

                          <div className="flex items-start gap-3">
                            <button
                              type="button"
                              onClick={() => handleToggleWithFeedback(task)}
                              aria-label={task.done ? 'Отбележи като незавършена' : 'Отбележи като готова'}
                              className={`mt-0.5 flex h-6 w-6 sm:h-5 sm:w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors ${
                                task.done
                                  ? 'border-[#3A5A40] bg-[#3A5A40] text-[#FFFDF9]'
                                  : 'border-[#9B8C7B] bg-[#FFFDF9] hover:border-[#3A5A40]'
                              }`}
                            >
                              {task.done && <Check className="h-3.5 w-3.5 sm:h-3 sm:w-3 stroke-[3]" />}
                            </button>

                            <div className="flex-1 min-w-0 space-y-1.5">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p
                                    className={`text-[15px] font-semibold leading-snug ${
                                      task.done
                                        ? 'line-through decoration-[#9E4B4B]/60 text-[#6B6056]'
                                        : 'text-[#26201B]'
                                    }`}
                                  >
                                    <span className="mr-2 font-mono-tabular text-xs font-normal text-[#8B7D6E]">
                                      {idx + 1}.
                                    </span>
                                    {task.title}
                                  </p>
                                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B6056]">
                                    <span className={`font-semibold ${meta.colorClass}`}>
                                      {meta.label}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span>{CATEGORY_LABELS[task.category]}</span>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono-tabular">{task.durationMinutes} мин</span>
                                    {task.startHour !== null && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="font-mono-tabular text-[#3A5A40] font-medium">
                                          в {formatTimeSlot(task.startHour, task.startMinute)}
                                        </span>
                                      </>
                                    )}
                                  </p>
                                </div>

                                <div className="flex items-center gap-0.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => onDeleteTask(task.id)}
                                    title="Изтрий"
                                    aria-label="Изтрий задачата"
                                    className="inline-flex h-9 w-9 sm:h-7 sm:w-7 items-center justify-center rounded-md text-[#6B6056] hover:bg-[#F6E7E7] hover:text-[#9E4B4B]"
                                  >
                                    <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                                  </button>
                                </div>
                              </div>

                              {task.note && (
                                <p className="text-xs italic text-[#6B6056] leading-relaxed">
                                  {task.note}
                                </p>
                              )}

                              {/* Expandable subtasks */}
                              {(hasSubtasks || isExpanded) && (
                                <div className="mt-2 pl-2 border-l border-dashed border-[#CBBCA6] space-y-1.5">
                                  <p className="text-[11px] font-semibold text-[#6B6056]">
                                    Стъпки
                                  </p>
                                  {breakdownTips[task.id] && (
                                    <p className="text-xs italic text-[#3A5A40]">
                                      {breakdownTips[task.id]}
                                    </p>
                                  )}
                                  {task.subtasks.map((st) => (
                                    <button
                                      key={st.id}
                                      type="button"
                                      onClick={() => onToggleSubtask(task.id, st.id)}
                                      className="flex w-full items-center gap-2 text-left text-xs text-[#26201B] hover:text-[#3A5A40] py-0.5"
                                    >
                                      <span
                                        className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${
                                          st.done
                                            ? 'border-[#3A5A40] bg-[#3A5A40] text-[#FFFDF9]'
                                            : 'border-[#9B8C7B]'
                                        }`}
                                      >
                                        {st.done && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                                      </span>
                                      <span className={st.done ? 'line-through text-[#6B6056]' : ''}>
                                        {st.title}
                                      </span>
                                    </button>
                                  ))}
                                </div>
                              )}

                                {/* Plain-language action row */}
                              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 pt-1.5 print:hidden">
                                {!task.done && (
                                  <label className="inline-flex items-center gap-1.5 text-xs text-[#6B6056]">
                                    <span>Час:</span>
                                    <select
                                      value={task.startHour ?? ''}
                                      onChange={(e) => {
                                        onMoveTaskToHour(
                                          task.id,
                                          e.target.value === '' ? null : Number(e.target.value)
                                        );
                                      }}
                                      aria-label={`Избери час за ${task.title}`}
                                      className="rounded-md border border-[#E2D8C7] bg-[#FAF7F2] px-2 py-1 text-xs font-mono-tabular text-[#26201B] focus:border-[#3A5A40] focus:outline-none"
                                    >
                                      <option value="">Без час</option>
                                      {HOURS.map((h) => (
                                        <option key={h} value={h}>
                                          {String(h).padStart(2, '0')}:00
                                        </option>
                                      ))}
                                    </select>
                                  </label>
                                )}

                                {hasSubtasks && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedIds((prev) => ({ ...prev, [task.id]: !isExpanded }))
                                    }
                                    className="inline-flex min-h-[32px] sm:min-h-0 items-center gap-1 text-xs font-medium text-[#6B6056] hover:text-[#26201B] whitespace-nowrap"
                                  >
                                    {isExpanded ? (
                                      <ChevronDown className="h-3.5 w-3.5" />
                                    ) : (
                                      <ChevronRight className="h-3.5 w-3.5" />
                                    )}
                                    {isExpanded ? 'Скрий стъпките' : `Стъпки (${task.subtasks.length})`}
                                  </button>
                                )}

                                {!task.done && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleBreakdown(task)}
                                      disabled={breakingId === task.id}
                                      className="inline-flex min-h-[32px] sm:min-h-0 items-center gap-1.5 text-xs font-medium text-[#6B6056] hover:text-[#3A5A40] disabled:opacity-50 whitespace-nowrap"
                                    >
                                      {breakingId === task.id ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                      ) : (
                                        <ListTree className="h-3.5 w-3.5" />
                                      )}
                                      {breakingId === task.id ? 'Разделям...' : 'Раздели на стъпки'}
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => onStartFocusTask(task)}
                                      className="inline-flex min-h-[32px] sm:min-h-0 items-center gap-1.5 text-xs font-medium text-[#3A5A40] hover:underline underline-offset-2 whitespace-nowrap"
                                    >
                                      <Play className="h-3.5 w-3.5" />
                                      Пусни таймер
                                    </button>
                                  </>
                                )}

                                <button
                                  type="button"
                                  onClick={() => onOpenCalendarModal(task)}
                                  className={`inline-flex min-h-[32px] sm:min-h-0 items-center gap-1.5 text-xs font-medium whitespace-nowrap ${
                                    task.calendarEventId
                                      ? 'text-[#3A5A40]'
                                      : 'text-[#6B6056] hover:text-[#26201B]'
                                  }`}
                                >
                                  {task.calendarEventId ? (
                                    <CalendarCheck className="h-3.5 w-3.5" />
                                  ) : (
                                    <CalendarPlus className="h-3.5 w-3.5" />
                                  )}
                                  {task.calendarEventId ? 'Добавено в календара' : 'В календара'}
                                </button>
                              </div>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Compact link to the dedicated daily timeline tab */}
              <div className="pt-3 border-t border-dashed border-[#D5C9B8] flex items-center justify-between gap-3 print:hidden">
                <span className="text-xs text-[#6B6056] flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[#3A5A40]" />
                  {tasks.filter((t) => t.startHour !== null).length} задачи в графика по часове
                </span>
                <button
                  type="button"
                  onClick={onOpenTimelineTab}
                  className="inline-flex min-h-[36px] sm:min-h-0 items-center gap-1.5 text-xs font-semibold text-[#3A5A40] hover:underline underline-offset-2 whitespace-nowrap shrink-0"
                >
                  Отвори графика
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Right: Quote & Fortune + Daily Reward + Photo */}
        <div className="md:col-span-5 space-y-6">
          <FortuneCard
            spark={spark}
            loading={sparkLoading}
            error={sparkError}
            onReveal={onRevealSpark}
            onRefresh={onRefreshSpark}
          />

          <DailyRewardWidget
            dateKey={dateKey}
            reward={dailyReward}
            todayTasks={tasks}
            onSaveReward={onSaveReward}
            onClaimReward={onClaimReward}
            onClearReward={onClearReward}
          />

          <PhotoOfDayCard
            dateKey={dateKey}
            photo={photo}
            onSavePhoto={onSavePhoto}
            onDeletePhoto={onDeletePhoto}
          />
        </div>
      </div>
    </div>
  );
};
